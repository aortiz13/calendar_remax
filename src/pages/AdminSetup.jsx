import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';

export default function AdminSetup() {
    const handleSetup = () => {
        window.location.href = 'https://wdyfeolbuogoyngrvxkc.supabase.co/functions/v1/calendar-api/auth';
    };

    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <Card className="max-w-md w-full">
                <CardHeader>
                    <CardTitle>Configuración de Administrador</CardTitle>
                    <CardDescription>
                        Conecta la cuenta de Google Calendar de RE/MAX para permitir el agendamiento.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <button
                        className="w-full bg-remax-blue text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity"
                        onClick={handleSetup}
                    >
                        Conectar Google Calendar
                    </button>
                </CardContent>
            </Card>
        </div>
    );
}
