import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  Calendar,
  MapPin,
  Ticket,
  Search,
  RefreshCw,
  Sparkles,
  TrendingUp,
  AlertCircle,
  PlusCircle,
} from 'lucide-react';
import CheckoutModal from '../components/CheckoutModal';

export default function CatalogView({ onNavigateTab }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [selectedEventForCheckout, setSelectedEventForCheckout] = useState(null);
  const [error, setError] = useState(null);

  const fetchEvents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.events.getAll();
      setEvents(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const cities = ['ALL', ...new Set(events.map((e) => e.city).filter(Boolean))];

  const filteredEvents = events.filter((e) => {
    const matchSearch =
      e.title?.toLowerCase().includes(search.toLowerCase()) ||
      e.venue?.toLowerCase().includes(search.toLowerCase()) ||
      e.city?.toLowerCase().includes(search.toLowerCase());
    const matchCity = selectedCity === 'ALL' || e.city === selectedCity;
    return matchSearch && matchCity;
  });

  const formatCurrency = (val) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val || 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <div className="relative mb-10 overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950/80 via-slate-900 to-purple-950/60 p-8 sm:p-12 shadow-2xl">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Sistema Anti-Sobreventa con Concurrencia Optimista</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Vive la emoción de tus eventos favoritos
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-300">
            Reserva tus entradas en tiempo real con firma digital criptográfica QR y procesamiento asíncrono en microservicios.
          </p>
        </div>

        {/* Decorative Gradients */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 right-40 h-80 w-80 rounded-full bg-purple-600/20 blur-3xl" />
      </div>

      {/* Filter and Search Bar */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, recinto o ciudad..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cities.map((city) => (
            <button
              key={city}
              onClick={() => setSelectedCity(city)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedCity === city
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'border border-slate-800 bg-slate-900/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {city === 'ALL' ? 'Todas las Ciudades' : city}
            </button>
          ))}

          <button
            onClick={fetchEvents}
            title="Refrescar catálogo"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 hover:text-white hover:border-slate-700 transition"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-300">
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold text-amber-200">No se pudo cargar el catálogo de eventos</p>
            <p className="mt-1 text-slate-300">{error}</p>
            <p className="mt-2 text-slate-400">
              Verifica que el Gateway esté en ejecución en <code className="font-mono bg-slate-900 px-1 py-0.5 rounded">http://localhost:8080</code>.
            </p>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && events.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/40 p-5"
            />
          ))}
        </div>
      ) : filteredEvents.length > 0 ? (
        /* Event Cards Grid */
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEvents.map((evt) => {
            const minPrice = evt.tiers?.length
              ? Math.min(...evt.tiers.map((t) => t.price))
              : null;
            const totalAvailable =
              evt.tiers?.reduce((acc, t) => acc + (t.availableCapacity || 0), 0) || 0;

            return (
              <div
                key={evt.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-xl transition-all duration-300 hover:-translate-y-1 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/10"
              >
                {/* Status and City Pill */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-400 border border-indigo-500/20">
                      <MapPin className="h-3 w-3" />
                      {evt.city || 'Colombia'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        evt.status === 'PUBLISHED'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {evt.status}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-white group-hover:text-indigo-300 transition">
                    {evt.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                    {evt.description || 'Disfruta de una experiencia única e inolvidable.'}
                  </p>

                  {/* Venue & Date */}
                  <div className="mt-4 space-y-1.5 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-xs">
                    <div className="flex items-center gap-2 text-slate-300">
                      <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                      <span>{evt.eventDate ? new Date(evt.eventDate).toLocaleDateString('es-CO', { dateStyle: 'full' }) : 'Fecha por confirmar'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-slate-500" />
                      <span>{evt.venue || 'Recinto Principal'}</span>
                    </div>
                  </div>

                  {/* Localidades & Disponibilidad */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                      <span>Localidades</span>
                      <span className="font-mono text-[11px] text-slate-300 font-semibold">
                        {totalAvailable} cupos disponibles
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {evt.tiers?.map((t) => (
                        <span
                          key={t.id}
                          className="rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
                        >
                          {t.name}:{' '}
                          <span className="font-mono font-bold text-indigo-400">
                            {formatCurrency(t.price)}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer / CTA */}
                <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                  <div>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold">Desde</span>
                    <span className="font-mono text-base font-bold text-white">
                      {minPrice ? formatCurrency(minPrice) : 'Consultar'}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedEventForCheckout(evt)}
                    disabled={totalAvailable <= 0 || evt.status === 'CANCELLED'}
                    className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-40 transition"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    <span>{totalAvailable <= 0 ? 'Agotado' : 'Comprar Boletas'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
          <Ticket className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="mt-4 text-base font-bold text-white">No hay eventos disponibles actualmente</h3>
          <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
            Puedes crear un evento desde la pestaña de Organizador o ejecutar el flujo de prueba automatizado.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => onNavigateTab('organizer')}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Crear Evento en Organizador</span>
            </button>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {selectedEventForCheckout && (
        <CheckoutModal
          event={selectedEventForCheckout}
          isOpen={!!selectedEventForCheckout}
          onClose={() => setSelectedEventForCheckout(null)}
          onSuccess={(targetTab) => {
            setSelectedEventForCheckout(null);
            fetchEvents();
            if (targetTab && onNavigateTab) {
              onNavigateTab(targetTab);
            }
          }}
        />
      )}
    </div>
  );
}
