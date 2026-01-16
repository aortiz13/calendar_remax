import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { CheckCircle } from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';

export default function Success() {
    const { state } = useLocation();
    const navigate = useNavigate();
    const slot = state?.slot;
    const formData = state?.formData;

    if (!slot) return null;

    return (
        <div className="flex items-center justify-center min-h-[80vh] px-4">
            <Card className="max-w-md w-full text-center border-green-100 shadow-lg">
                <CardContent className="p-8">
                    <div className="flex justify-center mb-6">
                        <div className="bg-green-100 p-4 rounded-full">
                            <CheckCircle size={48} className="text-green-600" />
                        </div>
                    </div>

                    <h1 className="text-2xl font-bold text-green-700 mb-2">Reserva Exitosa</h1>
                    <p className="text-slate-500 mb-8">Tu cita ha sido confirmada correctamente.</p>

                    <div className="bg-slate-50 p-6 rounded-xl text-left mb-8">
                        <p className="font-medium text-slate-900 mb-2">Hola {formData?.name},</p>
                        <p className="text-sm text-slate-600 mb-4 leading-relaxed">
                            Te esperamos para una reunión presencial en nuestra oficina: <span className="font-semibold text-slate-800">Dr. Carlos Charlin 1539, Providencia</span>.
                        </p>

                        <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                            <p className="text-remax-blue font-semibold uppercase text-xs tracking-wider mb-1">
                                {format(parseISO(slot.start), 'EEEE d \de MMMM', { locale: es })}
                            </p>
                            <p className="text-2xl font-bold text-slate-900">
                                {format(parseISO(slot.start), 'HH:mm')} hrs
                            </p>
                        </div>

                        <div className="mt-4 text-xs text-slate-500">
                            <p>Hemos enviado un respaldo a <span className="font-medium text-slate-700">{formData?.email}</span>.</p>
                            <p className="mt-2">
                                Recuerda ver el video antes de asistir: <br />
                                <a href="https://youtube.com/shorts/_ZlM8D0FJp4" target="_blank" rel="noopener noreferrer" className="text-remax-blue hover:underline">
                                    https://youtube.com/shorts/_ZlM8D0FJp4
                                </a>
                            </p>
                        </div>
                    </div>

                    <button
                        className="w-full bg-remax-blue text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity"
                        onClick={() => navigate('/')}
                    >
                        Volver al inicio
                    </button>
                </CardContent>
            </Card>
        </div>
    );
}
