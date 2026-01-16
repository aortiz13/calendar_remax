import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';

const API_URL = 'https://wdyfeolbuogoyngrvxkc.supabase.co/functions/v1/calendar-api';

export default function CalendarSelection() {
    const navigate = useNavigate();
    const [slots, setSlots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedDate, setSelectedDate] = useState(null);

    useEffect(() => {
        fetch(`${API_URL}/slots`)
            .then(res => {
                if (!res.ok) throw new Error('Error al cargar horarios');
                return res.json();
            })
            .then(data => {
                // Validate array
                if (!Array.isArray(data)) throw new Error('Formato inválido');
                // Sort by date
                const sorted = data.sort((a, b) => new Date(a.start) - new Date(b.start));
                setSlots(sorted);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setError('No se pudieron cargar los horarios disponibles. Asegúrate que la configuración de Admin esté completa (OAuth).');
                setLoading(false);
            });
    }, []);

    const slotsByDay = slots.reduce((acc, slot) => {
        const dateKey = format(parseISO(slot.start), 'yyyy-MM-dd');
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(slot);
        return acc;
    }, {});

    const dates = Object.keys(slotsByDay);

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen">
            <div className="text-remax-blue font-semibold animate-pulse">Cargando disponibilidad...</div>
        </div>
    );

    if (error) return (
        <div className="container mx-auto p-4 max-w-lg">
            <Card className="border-red-200">
                <CardContent className="p-6">
                    <p className="text-red-500 mb-4 text-center">{error}</p>
                    <button onClick={() => window.location.reload()} className="w-full bg-remax-blue text-white py-2 rounded-lg font-semibold hover:opacity-90">
                        Reintentar
                    </button>
                </CardContent>
            </Card>
        </div>
    );

    // Step 1: Select Day
    if (!selectedDate) {
        return (
            <div className="max-w-xl mx-auto py-8 px-4">
                <button
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 transition-colors"
                >
                    <ChevronLeft size={16} /> <span className="text-sm font-medium">Volver</span>
                </button>

                <h1 className="text-2xl font-bold text-slate-900 mb-2">Selecciona un día</h1>
                <p className="text-slate-500 mb-6">Fechas con reuniones disponibles:</p>

                <div className="space-y-3">
                    {dates.length === 0 ? (
                        <p className="text-slate-500 italic">No se encontraron reuniones disponibles próximamente.</p>
                    ) : (
                        dates.map(dateStr => {
                            const dateObj = parseISO(dateStr);
                            return (
                                <Card
                                    key={dateStr}
                                    className="cursor-pointer hover:border-remax-blue hover:shadow-md transition-all group"
                                    onClick={() => setSelectedDate(dateStr)}
                                >
                                    <CardContent className="flex justify-between items-center p-4">
                                        <div>
                                            <span className="block font-semibold text-slate-900 capitalize text-lg">
                                                {format(dateObj, 'EEEE d \de MMMM', { locale: es })}
                                            </span>
                                            <span className="text-sm text-slate-500">
                                                {slotsByDay[dateStr].length} horarios disponibles
                                            </span>
                                        </div>
                                        <ChevronRight className="text-slate-300 group-hover:text-remax-blue transition-colors" size={24} />
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </div>
            </div>
        );
    }

    // Step 2: Select Time
    const daySlots = slotsByDay[selectedDate];

    return (
        <div className="max-w-xl mx-auto py-8 px-4">
            <button
                onClick={() => setSelectedDate(null)}
                className="flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-6 transition-colors"
            >
                <ChevronLeft size={16} /> <span className="text-sm font-medium">Volver a días</span>
            </button>

            <h1 className="text-2xl font-bold text-slate-900 mb-2 capitalize">
                {format(parseISO(selectedDate), 'EEEE d \de MMMM', { locale: es })}
            </h1>
            <p className="text-slate-500 mb-6">Selecciona un horario para tu entrevista:</p>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {daySlots.map(slot => (
                    <button
                        key={slot.id}
                        className="py-3 px-2 rounded-lg border border-remax-blue text-remax-blue font-semibold hover:bg-remax-blue hover:text-white transition-all focus:ring-2 focus:ring-remax-blue focus:ring-offset-2"
                        onClick={() => navigate('/form', { state: { slot } })}
                    >
                        {format(parseISO(slot.start), 'HH:mm')}
                    </button>
                ))}
            </div>

            <p className="mt-8 text-xs text-center text-slate-400">
                * Hora de Santiago de Chile (GMT-3)
            </p>
        </div>
    );
}
