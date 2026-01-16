import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Card } from '../components/ui/card';
import BookingWidget from '../components/BookingWidget';

export default function Welcome() {
    const [showBooking, setShowBooking] = useState(false);

    return (
        <div className="w-full max-w-4xl mx-auto pt-2 sm:pt-6 px-4">
            {/* Main Unified Card container */}
            <Card className="rounded-[2rem] shadow-sm border border-slate-100 bg-white overflow-hidden">

                {/* Top Section: Info */}
                <div className="p-5 sm:p-6 pb-4">
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                        {/* Logo Column */}
                        <div className="flex-shrink-0">
                            <div className="w-[80px] h-[80px] rounded-full border border-slate-100 flex items-center justify-center bg-white shadow-sm overflow-hidden p-2">
                                <img
                                    src="https://res.cloudinary.com/dhzmkxbek/image/upload/v1765974550/ChatGPT_Image_11_dic_2025_03_45_43_p.m._oajwry.png"
                                    alt="RE/MAX Logo"
                                    className="w-full h-auto object-contain"
                                />
                            </div>
                        </div>

                        {/* Text Content Column */}
                        <div className="flex-1 space-y-3">
                            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
                                {import.meta.env.VITE_WELCOME_TITLE || "Cita para reunión presencial: RE/MAX EXCLUSIVE CHILE"}
                            </h1>

                            <div className="space-y-4 text-slate-600 text-sm leading-relaxed text-justify whitespace-pre-wrap">
                                {(import.meta.env.VITE_WELCOME_TEXT || `Hola, este mensaje es para confirmar tu cita para una reunión presencial de aproximadamente 60 minutos en nuestra oficina: Dr. Carlos Charlin 1539, Providencia (Estación del metro Manuel Montt), donde nuestro Broker José Miguel Raidi detallará la oportunidad que ofrecemos para que puedas desempeñarte como Agente Inmobiliario en RE/MAX.

Observación: Esta no es una oferta de empleo tradicional con un sueldo fijo. Los ingresos que se obtienen son en base a comisiones por ventas o arriendos que realice cada agente (No existe sueldo base) y al tratarse de un emprendimiento debes contemplar costos iniciales y de operación: https://remax-exclusive.cl/emprende-con-nosotros/

Nuestro horario es flexible, sin embargo, buscamos personas con disponibilidad full time.

Te invitamos a ver el siguiente video: https://youtube.com/shorts/_ZlM8D0FJp4`).split('\\n').map((line, i) => (
                                    <p key={i} className="mb-2">
                                        {line.split(/(https?:\/\/[^\s]+)/g).map((part, j) =>
                                            part.match(/^https?:\/\//) ? (
                                                <a key={j} href={part} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-remax-blue underline">
                                                    {part}
                                                </a>
                                            ) : (
                                                part
                                            )
                                        )}
                                    </p>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div className="h-px w-full bg-slate-100" />

                {/* Bottom Section: Dynamic Content */}
                <div className="p-5 sm:p-6 bg-white">
                    {!showBooking ? (
                        <>
                            <h2 className="text-lg font-bold text-slate-900 mb-4">
                                Reserva una cita con nosotros:
                            </h2>

                            <div
                                className="group border border-slate-200 rounded-2xl p-4 sm:p-5 cursor-pointer hover:border-remax-blue/30 transition-all bg-white shadow-sm hover:shadow-md"
                                onClick={() => setShowBooking(true)}
                            >
                                <div className="flex items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <h3 className="font-bold text-base sm:text-lg text-slate-900 uppercase tracking-tight">
                                            ¿QUIERES SER AGENTE? APÚNTATE A 60 MINUTOS CON RE/MAX
                                        </h3>
                                        <p className="text-sm text-slate-500 font-normal leading-relaxed">
                                            En la actualidad solo estamos haciendo encuentros presenciales con nuestros candidatos.<br className="hidden sm:block" />
                                            (No realizamos reuniones de reclutamiento online).
                                        </p>
                                    </div>
                                    <ChevronRight className="text-slate-300 group-hover:text-remax-blue transition-colors flex-shrink-0" size={24} />
                                </div>
                            </div>
                        </>
                    ) : (
                        <BookingWidget onCancel={() => setShowBooking(false)} />
                    )}
                </div>

            </Card>

            {/* Footer text space if needed */}
            <div className="h-4"></div>
        </div>
    );
}
