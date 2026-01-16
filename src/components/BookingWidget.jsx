import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    format,
    addMonths,
    subMonths,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    parseISO
} from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, ArrowLeft, Settings } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Turnstile } from '@marsidev/react-turnstile';

const API_URL = 'https://wdyfeolbuogoyngrvxkc.supabase.co/functions/v1/calendar-api';

const COUNTRY_CODES = [
    { code: '+56', name: 'Chile', flag: '🇨🇱' },
    { code: '+54', name: 'Argentina', flag: '🇦🇷' },
    { code: '+51', name: 'Perú', flag: '🇵🇪' },
    { code: '+57', name: 'Colombia', flag: '🇨🇴' },
    { code: '+58', name: 'Venezuela', flag: '🇻🇪' },
    { code: '+1', name: 'Estados Unidos', flag: '🇺🇸' },
    { code: '+34', name: 'España', flag: '🇪🇸' },
    { code: '+598', name: 'Uruguay', flag: '🇺🇾' },
    { code: '+595', name: 'Paraguay', flag: '🇵🇾' },
    { code: '+55', name: 'Brasil', flag: '🇧🇷' },
    { code: '+52', name: 'México', flag: '🇲🇽' },
];

export default function BookingWidget({ onCancel }) {
    // Steps: 'calendar' | 'time' | 'form' | 'success' | 'config_error'
    const [step, setStep] = useState('calendar');
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [slots, setSlots] = useState([]);
    const [loading, setLoading] = useState(true);

    // Form State
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        prefix: '+56',
        phone: '',
        comuna: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState(null);
    const [isCountryOpen, setIsCountryOpen] = useState(false); // Dropdown state
    const captchaRef = useRef(null);
    const countryDropdownRef = useRef(null); // Ref for click outside
    const [turnstileToken, setTurnstileToken] = useState(null);

    // Click Outside listener
    useEffect(() => {
        function handleClickOutside(event) {
            if (countryDropdownRef.current && !countryDropdownRef.current.contains(event.target)) {
                setIsCountryOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Fetch Slots
    useEffect(() => {
        fetch(`${API_URL}/slots`)
            .then(async res => {
                if (res.status === 503) {
                    const data = await res.json();
                    if (data.error === 'CONFIG_REQUIRED') {
                        setStep('config_error');
                        setLoading(false);
                        return null;
                    }
                }
                if (!res.ok) throw new Error('Failed to fetch');
                return res.json();
            })
            .then(data => {
                if (data) {
                    if (Array.isArray(data)) {
                        setSlots(data.sort((a, b) => new Date(a.start) - new Date(b.start)));
                    }
                    setLoading(false);
                }
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    }, []);

    // Calendar Helpers
    const slotsByDay = useMemo(() => {
        return slots.reduce((acc, slot) => {
            const dateKey = format(parseISO(slot.start), 'yyyy-MM-dd');
            if (!acc[dateKey]) acc[dateKey] = [];
            acc[dateKey].push(slot);
            return acc;
        }, {});
    }, [slots]);

    const days = useMemo(() => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart, { weekStartsOn: 1 }); // Start on Monday
        const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });
        return eachDayOfInterval({ start: startDate, end: endDate });
    }, [currentMonth]);

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    const handleDayClick = (day) => {
        const dateKey = format(day, 'yyyy-MM-dd');
        if (slotsByDay[dateKey]) {
            setSelectedDate(day);
            setStep('time');
        }
    };

    const handleSlotClick = (slot) => {
        setSelectedSlot(slot);
        setStep('form');
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        if (!turnstileToken) {
            setError("Por favor completa la verificación de seguridad.");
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
                    fecha_reunion: selectedSlot.start,
                    event_id_google: selectedSlot.id,
                    status: 'confirmado'
                }]);

            if (dbError) throw new Error(dbError.message);

            const res = await fetch(`${API_URL}/book`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    eventId: selectedSlot.id,
                    email: formData.email,
                    name: formData.name
                })
            });

            if (!res.ok) throw new Error('Error al agendar en Google Calendar');

            setStep('success');

        } catch (err) {
            console.error(err);
            setError("Ocurrió un error. Inténtalo de nuevo.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedCountry = COUNTRY_CODES.find(c => c.code === formData.prefix) || COUNTRY_CODES[0];

    // --- RENDERERS ---

    if (loading) return <div className="p-10 text-center text-slate-500">Cargando disponibilidad...</div>;

    // View: Config Error
    if (step === 'config_error') {
        return (
            <div className="text-center py-8">
                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Settings className="text-amber-600" size={32} />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Configuración Pendiente</h2>
                <p className="text-slate-500 mb-6 max-w-sm mx-auto">
                    El sistema de agendamiento requiere conectar una cuenta de Google Calendar para funcionar.
                </p>
                <div className="flex justify-center gap-4">
                    <button
                        onClick={onCancel}
                        className="text-slate-500 hover:text-slate-800 font-medium py-2 px-4 transition-colors"
                    >
                        Cancelar
                    </button>
                    <a
                        href="/admin/setup"
                        className="bg-remax-blue text-white font-semibold py-2 px-6 rounded-full hover:opacity-90 transition-opacity flex items-center gap-2"
                    >
                        Conectar Calendar
                    </a>
                </div>
            </div>
        )
    }

    // View: Calendar
    if (step === 'calendar') {
        return (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Header with Back button */}
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={onCancel}
                        className="p-2 hover:bg-slate-100 rounded-full transition-colors border border-slate-200"
                    >
                        <ArrowLeft size={20} className="text-slate-600" />
                    </button>
                    <h2 className="text-lg font-bold text-slate-900">Selecciona un día</h2>
                </div>

                {/* Month Navigation */}
                <div className="flex items-center justify-between mb-6 px-2">
                    <h3 className="text-xl font-bold text-slate-900 capitalize">
                        {format(currentMonth, 'MMMM, yyyy', { locale: es })}
                    </h3>
                    <div className="flex gap-2">
                        <button onClick={prevMonth} className="p-2 border border-slate-100 rounded-lg hover:bg-slate-50">
                            <ChevronLeft size={20} className="text-slate-400" />
                        </button>
                        <button onClick={nextMonth} className="p-2 border border-slate-100 rounded-lg hover:bg-slate-50">
                            <ChevronRight size={20} className="text-slate-400" />
                        </button>
                    </div>
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                    {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map(d => (
                        <div key={d} className="text-center text-xs font-semibold text-slate-400 py-2 tracking-wider">
                            {d}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7 gap-y-4 gap-x-2">
                    {days.map((day, idx) => {
                        const dateKey = format(day, 'yyyy-MM-dd');
                        const hasSlots = !!slotsByDay[dateKey];
                        const isCurrentMonth = isSameMonth(day, currentMonth);

                        return (
                            <div key={idx} className="flex justify-center">
                                <button
                                    disabled={!hasSlots}
                                    onClick={() => handleDayClick(day)}
                                    className={`
                                w-10 h-10 flex items-center justify-center rounded-full text-sm transition-all
                                ${!isCurrentMonth ? 'text-slate-200' : ''}
                                ${hasSlots
                                            ? 'bg-blue-100 text-remax-blue font-bold hover:bg-remax-blue hover:text-white'
                                            : 'text-slate-400 cursor-default'}
                            `}
                                >
                                    {format(day, 'd')}
                                </button>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    // View: Time Selection
    if (step === 'time') {
        const dateKey = format(selectedDate, 'yyyy-MM-dd');
        const daySlots = slotsByDay[dateKey] || [];

        // Helper to capitalize month
        const formattedDate = format(selectedDate, 'd MMMM, yyyy', { locale: es });
        const dateTitle = formattedDate.replace(/(\s[a-z])/, (match) => match.toUpperCase());

        return (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex items-center gap-4 mb-2">
                    <button
                        onClick={() => setStep('calendar')}
                        className="w-10 h-10 flex items-center justify-center border border-slate-200 rounded-md hover:bg-slate-50 transition-colors text-slate-600 flex-shrink-0"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-tight">
                        Horarios disponibles - {dateTitle}
                    </h2>
                </div>

                <div className="flex justify-end mb-6">
                    <p className="text-slate-500 text-sm">*Hora de Santiago de Chile</p>
                </div>

                <div className="flex flex-col gap-3">
                    {daySlots.map(slot => (
                        <button
                            key={slot.id}
                            onClick={() => handleSlotClick(slot)}
                            className="w-full py-4 bg-white border border-slate-200 rounded-lg text-xl text-slate-800 font-medium hover:border-remax-blue hover:text-remax-blue hover:shadow-sm transition-all"
                        >
                            {format(parseISO(slot.start), 'HH:mm')}
                        </button>
                    ))}
                    {daySlots.length === 0 && (
                        <div className="text-center py-12 text-slate-400">
                            No hay horarios disponibles.
                        </div>
                    )}
                </div>
            </div>
        )
    }

    // View: Form
    if (step === 'form') {
        const formattedDate = format(parseISO(selectedSlot.start), "eee., MMM d, yyyy h:mm a", { locale: es });

        return (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => setStep('time')}
                        className="w-10 h-10 flex items-center justify-center border border-slate-200 rounded-md hover:bg-slate-50 transition-colors text-slate-600 flex-shrink-0"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <h2 className="text-xl font-bold text-slate-900">Finaliza tu reserva</h2>
                </div>

                {/* Summary Box */}
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-100 mb-8 space-y-3">
                    <div className="flex items-start gap-3">
                        <div className="mt-1 text-slate-400">
                            <ChevronRight size={18} className="bg-slate-300 text-white rounded-full p-0.5" />
                        </div>
                        <p className="text-slate-600 font-medium text-sm">
                            ¿QUIERES SER AGENTE? APÚNTATE A 60 MINUTOS CON RE/MAX
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="text-slate-400">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2" /><line x1="16" x2="16" y1="2" y2="6" /><line x1="8" x2="8" y1="2" y2="6" /><line x1="3" x2="21" y1="10" y2="10" /></svg>
                        </div>
                        <p className="text-slate-600 text-sm capitalize">
                            {formattedDate}
                        </p>
                    </div>
                </div>

                <form onSubmit={handleFormSubmit} className="space-y-6">

                    {/* Name */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">
                            ¿Cuál es tu nombre?
                        </label>
                        <input
                            required
                            className="w-full p-3 bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none text-slate-800"
                            value={formData.name}
                            onChange={e => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>

                    {/* WhatsApp */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">
                            ¿Cuál es tu WhatsApp?
                        </label>
                        <div className="flex gap-2">
                            {/* Custom Country Selector */}
                            <div className="relative" ref={countryDropdownRef}>
                                <button
                                    type="button"
                                    onClick={() => setIsCountryOpen(!isCountryOpen)}
                                    className="flex items-center justify-between gap-2 p-3 bg-white border border-slate-200 rounded-lg outline-none h-12 min-w-[80px] hover:bg-slate-50"
                                >
                                    <span className="text-xl">{selectedCountry.flag}</span>
                                    <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg" className={`transition-transform text-slate-400 ${isCountryOpen ? 'rotate-180' : ''}`}>
                                        <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </button>

                                {isCountryOpen && (
                                    <div className="absolute top-full left-0 mt-2 w-64 max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-xl z-50 py-1">
                                        {COUNTRY_CODES.map(c => (
                                            <button
                                                key={c.code}
                                                type="button"
                                                onClick={() => {
                                                    setFormData({ ...formData, prefix: c.code });
                                                    setIsCountryOpen(false);
                                                }}
                                                className="w-full flex items-center gap-3 px-4 py-2 hover:bg-slate-50 text-left transition-colors"
                                            >
                                                <span className="text-xl">{c.flag}</span>
                                                <span className="text-sm text-slate-700 font-medium">{c.name}</span>
                                                {c.code === formData.prefix && (
                                                    <span className="ml-auto text-blue-600 font-bold">✓</span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <input
                                required
                                type="tel"
                                placeholder="Escribe tu número de WhatsApp"
                                className="flex-1 p-3 bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none text-slate-800 h-12"
                                value={formData.phone}
                                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">
                            ¿Cuál es tu email?
                        </label>
                        <input
                            required
                            type="email"
                            className="w-full p-3 bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none text-slate-800"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>

                    {/* Comuna */}
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">
                            Comuna de residencia
                        </label>
                        <input
                            required
                            className="w-full p-3 bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none text-slate-800"
                            value={formData.comuna}
                            onChange={e => setFormData({ ...formData, comuna: e.target.value })}
                        />
                    </div>

                    {/* Captcha */}
                    <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 flex items-center justify-center min-h-[80px]">
                        <Turnstile
                            siteKey="0x4AAAAAACM4TqAwAE8sCjTA"
                            onSuccess={setTurnstileToken}
                            options={{
                                size: 'flexible',
                                theme: 'light'
                            }}
                        />
                    </div>

                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}

                    <div className="flex justify-center pt-4">
                        <button
                            disabled={isSubmitting || !turnstileToken}
                            className="min-w-[160px] bg-[#4f46e5] text-white font-medium py-3 px-8 rounded-lg shadow-sm hover:opacity-90 transition-all disabled:opacity-50 text-base"
                        >
                            {isSubmitting ? 'Reservando...' : 'Reservar'}
                        </button>
                    </div>
                </form>
            </div>
        )
    }

    // View: Success
    if (step === 'success') {
        return (
            <div className="text-center py-8 animate-in zoom-in duration-300">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <div className="text-green-600 text-3xl">✓</div>
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">¡Reserva Exitosa!</h2>
                <p className="text-slate-500 mb-8 max-w-sm mx-auto">
                    Hemos enviado la confirmación a <strong>{formData.email}</strong>
                </p>
                <button
                    onClick={onCancel} // Reset to start
                    className="bg-slate-900 text-white font-semibold py-2 px-6 rounded-full hover:bg-slate-800 transition-colors"
                >
                    Volver al inicio
                </button>
            </div>
        )
    }
}
