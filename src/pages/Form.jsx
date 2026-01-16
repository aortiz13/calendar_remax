import React, { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft } from 'lucide-react';
import ReCAPTCHA from "react-google-recaptcha";
import { supabase } from '../lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

const API_URL = 'https://wdyfeolbuogoyngrvxkc.supabase.co/functions/v1/calendar-api';

const COUNTRY_CODES = [
    { code: '+56', label: '🇨🇱 Chile (+56)' },
    { code: '+54', label: '🇦🇷 Argentina (+54)' },
    { code: '+51', label: '🇵🇪 Perú (+51)' },
    { code: '+57', label: '🇨🇴 Colombia (+57)' },
    { code: '+58', label: '🇻🇪 Venezuela (+58)' },
    { code: '+1', label: '🇺🇸 USA (+1)' },
    { code: '+34', label: '🇪🇸 España (+34)' },
];

export default function Form() {
    const { state } = useLocation();
    const navigate = useNavigate();
    const slot = state?.slot;

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        prefix: '+56',
        phone: '',
        comuna: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const captchaRef = useRef(null);

    if (!slot) {
        React.useEffect(() => { navigate('/calendar'); }, [navigate]);
        return null;
    }

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        const token = captchaRef.current.getValue();
        if (!token) {
            setError("Por favor confirma que no eres un robot.");
            setIsSubmitting(false);
            return;
        }

        try {
            const { error: dbError } = await supabase
                .from('agendamientos_remax')
                .insert([{
                    user_email: formData.email,
                    nombre: formData.name,
                    telefono: `${formData.prefix} ${formData.phone}`,
                    comuna: formData.comuna,
                    fecha_reunion: slot.start,
                    event_id_google: slot.id,
                    status: 'confirmado'
                }]);

            if (dbError) throw new Error("Error guardando en base de datos: " + dbError.message);

            const res = await fetch(`${API_URL}/book`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventId: slot.id,
                    email: formData.email,
                    name: formData.name
                })
            });

            const bookResult = await res.json();
            if (!res.ok) throw new Error(bookResult.error || 'Error al agendar en Google Calendar');

            navigate('/success', { state: { slot, formData } });

        } catch (err) {
            console.error(err);
            setError(err.message || "Ocurrió un error al procesar tu solicitud.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-xl mx-auto py-8 px-4">
            <button
                onClick={() => navigate('/calendar')}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 transition-colors"
            >
                <ChevronLeft size={16} /> <span className="text-sm font-medium">Cambiar horario</span>
            </button>

            <Card>
                <CardHeader>
                    <CardTitle>Ingresar Datos</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="bg-blue-50 p-4 rounded-lg mb-6 border-l-4 border-remax-red">
                        <p className="font-semibold text-slate-800">Cita Presencial</p>
                        <p className="text-sm text-slate-600">
                            {format(parseISO(slot.start), 'EEEE d \de MMMM, yyyy', { locale: es })} <br />
                            {format(parseISO(slot.start), 'HH:mm')} hrs
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Nombre y Apellido</label>
                            <input
                                name="name"
                                required
                                className="w-full p-3 rounded-md border border-slate-200 focus:outline-none focus:ring-2 focus:ring-remax-blue/50"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Ej: Juan Pérez"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">WhatsApp</label>
                            <div className="flex gap-2">
                                <select
                                    name="prefix"
                                    className="p-3 rounded-md border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-remax-blue/50"
                                    value={formData.prefix}
                                    onChange={handleChange}
                                >
                                    {COUNTRY_CODES.map(c => <option key={c.code} value={c.code}>{c.label}</option>)}
                                </select>
                                <input
                                    name="phone"
                                    required
                                    type="tel"
                                    className="flex-1 p-3 rounded-md border border-slate-200 focus:outline-none focus:ring-2 focus:ring-remax-blue/50"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="912345678"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Correo Electrónico</label>
                            <input
                                name="email"
                                required
                                type="email"
                                className="w-full p-3 rounded-md border border-slate-200 focus:outline-none focus:ring-2 focus:ring-remax-blue/50"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="juan@ejemplo.com"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Comuna de Residencia</label>
                            <input
                                name="comuna"
                                required
                                className="w-full p-3 rounded-md border border-slate-200 focus:outline-none focus:ring-2 focus:ring-remax-blue/50"
                                value={formData.comuna}
                                onChange={handleChange}
                                placeholder="Ej: Providencia"
                            />
                        </div>

                        <div className="pt-2">
                            <ReCAPTCHA
                                ref={captchaRef}
                                sitekey="6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"
                            />
                            <p className="text-xs text-slate-400 mt-1">* Captcha de prueba para desarrollo</p>
                        </div>

                        {error && <p className="text-red-500 text-sm">{error}</p>}

                        <button
                            type="submit"
                            className="w-full bg-remax-blue text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Confirmando...' : 'Reservar Cita'}
                        </button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
