// Calendar API Edge Function
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const PROJECT_ID = "wdyfeolbuogoyngrvxkc";
const FUNCTION_URL = `https://${PROJECT_ID}.supabase.co/functions/v1/calendar-api`;
const REDIRECT_URI = `${FUNCTION_URL}/callback`;

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    const url = new URL(req.url);
    const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Helper to get settings
    const getSetting = async (key: string) => {
        const { data } = await supabaseClient.from('app_settings').select('value').eq('key', key).single();
        return data?.value || null;
    }

    // Load Credentials dynamically
    const GOOGLE_CLIENT_ID = await getSetting('google_client_id') || Deno.env.get('GOOGLE_CLIENT_ID') || "";
    const GOOGLE_CLIENT_SECRET = await getSetting('google_client_secret') || Deno.env.get('GOOGLE_CLIENT_SECRET') || "";

    // Helper to get Access Token
    const getAccessToken = async () => {
        try {
            const { data, error } = await supabaseClient
                .from('app_settings')
                .select('value')
                .eq('key', 'google_refresh_token')
                .single();

            if (error || !data?.value) return null;

            const refreshToken = data.value;
            const response = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: GOOGLE_CLIENT_ID,
                    client_secret: GOOGLE_CLIENT_SECRET,
                    refresh_token: refreshToken,
                    grant_type: 'refresh_token',
                }),
            });

            const tokenData = await response.json();
            return tokenData.access_token;
        } catch (e) {
            console.error('Error fetching access token:', e);
            return null;
        }
    };

    // 1. AUTH FLOW (Admin only)
    if (url.pathname.endsWith('/auth')) {
        const scopes = ['https://www.googleapis.com/auth/calendar.events'];
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=${encodeURIComponent(scopes.join(' '))}&access_type=offline&prompt=consent`;
        return Response.redirect(authUrl, 302);
    }

    // 2. CALLBACK FLOW
    if (url.pathname.endsWith('/callback')) {
        const code = url.searchParams.get('code');
        if (!code) return new Response('No code provided', { status: 400, headers: corsHeaders });

        try {
            const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    client_id: GOOGLE_CLIENT_ID,
                    client_secret: GOOGLE_CLIENT_SECRET,
                    code: code,
                    redirect_uri: REDIRECT_URI,
                    grant_type: 'authorization_code',
                }),
            });

            const tokenData = await tokenResponse.json();

            if (tokenData.refresh_token) {
                await supabaseClient
                    .from('app_settings')
                    .upsert({ key: 'google_refresh_token', value: tokenData.refresh_token });
            }

            // Redirect back to admin setup page
            return Response.redirect(`https://remax-recordatorios.vercel.app/admin/setup?connected=true`, 302);

        } catch (err) {
            return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
        }
    }

    // 3. GET SLOTS (Available Events)
    if (url.pathname.endsWith('/slots') && req.method === 'GET') {
        try {
            const token = await getAccessToken();
            if (!token) {
                return new Response(JSON.stringify({ error: 'CONFIG_REQUIRED' }), { status: 503, headers: corsHeaders });
            }

            const now = new Date();
            const timeMin = now.toISOString();

            const future = new Date(now);
            future.setMonth(future.getMonth() + 3);
            const timeMax = future.toISOString();

            const eventsRes = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?singleEvents=true&orderBy=startTime&timeMin=${timeMin}&timeMax=${timeMax}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const eventsData = await eventsRes.json();

            if (eventsData.error) {
                throw new Error(eventsData.error.message);
            }

            const events = (eventsData.items || [])
                .filter((e: any) => {
                    const summary = (e.summary || '').toLowerCase().trim();
                    return summary.includes('reunión agente inmobiliario') || summary.includes('reunion agente inmobiliario');
                })
                .map((e: any) => ({
                    id: e.id,
                    start: e.start.dateTime || e.start.date,
                    end: e.end.dateTime || e.end.date,
                    title: e.summary
                }));

            return new Response(JSON.stringify(events), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

        } catch (err) {
            console.error(err);
            return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
        }
    }

    // 4. BOOK EVENT (Add Attendee)
    // FIXED: Added sendUpdates=all
    if (url.pathname.endsWith('/book') && req.method === 'POST') {
        try {
            const body = await req.json();
            const { eventId, email, name } = body;

            if (!eventId || !email || !name) {
                return new Response(JSON.stringify({ error: 'Missing fields' }), { status: 400, headers: corsHeaders });
            }

            const token = await getAccessToken();
            if (!token) throw new Error('System not configured (Token missing)');

            // Get current event to check existing attendees
            const getEventRes = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const event = await getEventRes.json();

            if (!event || event.error) throw new Error('Event not found');

            const attendees = event.attendees || [];
            if (attendees.some((a: any) => a.email === email)) {
                return new Response(JSON.stringify({ error: 'Already registered for this event' }), { status: 400, headers: corsHeaders });
            }

            attendees.push({ email, displayName: name });

            // Update event with sendUpdates=all to notify guests
            const patchRes = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}?sendUpdates=all`, {
                method: 'PATCH',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ attendees })
            });

            const result = await patchRes.json();

            if (result.error) {
                throw new Error(result.error.message);
            }

            return new Response(JSON.stringify(result), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

        } catch (err) {
            return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: corsHeaders });
        }
    }



    return new Response("Not Found", { status: 404, headers: corsHeaders });
});
