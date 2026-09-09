import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import TicketCard from '../components/TicketCard';
import { Ticket, Mail, RefreshCw, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';

export default function TicketsView({ onSelectForScan, onNavigateTab }) {
  const { user } = useAuth();
  const [emailInput, setEmailInput] = useState(user?.email || 'cliente@gmail.com');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTickets = async (emailToQuery) => {
    const targetEmail = emailToQuery || emailInput;
    if (!targetEmail) return;

    setLoading(true);
    setError('');
    try {
      const data = await api.tickets.getMyTickets(targetEmail);
      setTickets(data || []);
    } catch (err) {
      setError(err.message || 'Error al consultar boletas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.email) {
      setEmailInput(user.email);
      fetchTickets(user.email);
    } else {
      fetchTickets('cliente@gmail.com');
    }
  }, [user]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            Billetera de Boletas Digitales
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            Tus entradas con código QR criptográfico firmado listas para ingresar al evento
          </p>
        </div>

        {/* Email query bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchTickets(emailInput);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative">
            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="Correo del comprador..."
              className="rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Buscar</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-300">
          <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/40 p-5"
            />
          ))}
        </div>
      ) : tickets.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tickets.map((tkt) => (
            <TicketCard
              key={tkt.id}
              ticket={tkt}
              onSelectForScan={(token) => {
                if (onSelectForScan) onSelectForScan(token);
                if (onNavigateTab) onNavigateTab('access-control');
              }}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
          <Ticket className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="mt-4 text-base font-bold text-white">No se encontraron boletas para este correo</h3>
          <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
            Realiza una compra en la cartelera de eventos para ver tus entradas y códigos QR aquí.
          </p>
          <div className="mt-5">
            <button
              onClick={() => onNavigateTab('catalog')}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition"
            >
              <span>Explorar Cartelera</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
