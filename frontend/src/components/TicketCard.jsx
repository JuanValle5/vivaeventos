import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, MapPin, Copy, Check, ShieldCheck, Ticket as TicketIcon } from 'lucide-react';

export default function TicketCard({ ticket, onSelectForScan }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!ticket.qrCodeToken) return;
    navigator.clipboard.writeText(ticket.qrCodeToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isUsed = ticket.status === 'USED';
  const isCancelled = ticket.status === 'CANCELLED';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 shadow-xl transition hover:border-slate-700">
      {/* Top Banner Accent */}
      <div className="h-2 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-xs font-bold text-indigo-400">
              {ticket.ticketCode || `TKT-${ticket.id}`}
            </span>
            <h3 className="mt-1 text-base font-bold text-white leading-snug">
              {ticket.eventName}
            </h3>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase border ${
              isUsed
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                : isCancelled
                ? 'bg-slate-500/10 text-slate-400 border-slate-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
            }`}
          >
            {ticket.status}
          </span>
        </div>

        {/* Location & Tier Badge */}
        <div className="mt-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/20">
            <TicketIcon className="h-3 w-3" />
            Localidad: {ticket.tierName}
          </span>
          <span className="text-xs text-slate-400 font-mono">
            {ticket.seatNumber ? `Silla: ${ticket.seatNumber}` : 'General'}
          </span>
        </div>

        {/* Perforated Line Visual Divider */}
        <div className="relative my-4">
          <div className="border-t-2 border-dashed border-slate-800" />
          <div className="absolute -left-7 -top-2.5 h-5 w-5 rounded-full bg-slate-950 border-r border-slate-800" />
          <div className="absolute -right-7 -top-2.5 h-5 w-5 rounded-full bg-slate-950 border-l border-slate-800" />
        </div>

        {/* QR Code and Attendee Info */}
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-white p-2 shadow-inner shrink-0">
            <QRCodeSVG value={ticket.qrCodeToken || 'TOKEN'} size={88} />
          </div>

          <div className="flex-1 min-w-0 text-xs space-y-1">
            <p className="text-slate-400">Titular:</p>
            <p className="font-semibold text-slate-200 truncate">{ticket.buyerName || 'Cliente'}</p>
            <p className="font-mono text-[10px] text-slate-500 truncate">{ticket.buyerEmail}</p>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-1 text-[10px] text-slate-300 hover:text-white hover:bg-slate-700 transition"
                title="Copiar token JWT del QR"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copiado' : 'Copiar Token'}</span>
              </button>

              {onSelectForScan && !isUsed && (
                <button
                  onClick={() => onSelectForScan(ticket.qrCodeToken)}
                  className="flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-300 hover:bg-amber-500/20 transition"
                  title="Cargar este token en el escáner de puerta para probar validación"
                >
                  <ShieldCheck className="h-3 w-3" />
                  <span>Probar Escaneo</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Validated timestamp if used */}
        {ticket.validatedAt && (
          <div className="mt-3 rounded-lg bg-rose-500/10 p-2 text-[10px] text-rose-300 border border-rose-500/20">
            Escaneada en puerta: {new Date(ticket.validatedAt).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
}
