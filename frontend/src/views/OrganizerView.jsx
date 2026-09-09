import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  LayoutDashboard,
  PlusCircle,
  Sliders,
  History,
  Tag,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Calendar,
  MapPin,
  TrendingUp,
  ShieldAlert,
} from 'lucide-react';

export default function OrganizerView() {
  const { user } = useAuth();

  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('create-event'); // 'create-event' | 'modify-quota' | 'promotions' | 'audit'

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  // 1. Form state: Create Event
  const [eventForm, setEventForm] = useState({
    title: 'Concierto Viva Rock 2026',
    description: 'El festival de música más grande de Colombia con los mejores artistas.',
    city: 'Bogotá',
    venue: 'Movistar Arena',
    eventDate: '2026-11-20T20:00',
    tiers: [
      { name: 'General', price: 80000, capacity: 50 },
      { name: 'VIP', price: 180000, capacity: 15 },
    ],
  });

  // 2. Form state: Quota adjustment with audit
  const [selectedTierId, setSelectedTierId] = useState('');
  const [quotaDelta, setQuotaDelta] = useState(5);
  const [quotaReason, setQuotaReason] = useState('Ampliación de cupo autorizada por el comité de seguridad y logística');

  // 3. Form state: Promotion
  const [promoCode, setPromoCode] = useState('VIVA10');
  const [promoPercent, setPromoPercent] = useState(10);
  const [promoMaxUses, setPromoMaxUses] = useState(50);

  const fetchEvents = async () => {
    try {
      const data = await api.events.getAll();
      setEvents(data || []);
      if (data?.length > 0 && !selectedEventId) {
        setSelectedEventId(String(data[0].id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAuditLogs = async (eventId) => {
    if (!eventId) return;
    try {
      const logs = await api.events.getAuditLogs(eventId);
      setAuditLogs(logs || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEventId) {
      fetchAuditLogs(selectedEventId);
      const selectedEvt = events.find((e) => String(e.id) === String(selectedEventId));
      if (selectedEvt?.tiers?.length > 0) {
        setSelectedTierId(String(selectedEvt.tiers[0].id));
      }
    }
  }, [selectedEventId, events]);

  // Handle tier adding in create event
  const addTier = () => {
    setEventForm({
      ...eventForm,
      tiers: [...eventForm.tiers, { name: '', price: 50000, capacity: 20 }],
    });
  };

  const removeTier = (index) => {
    setEventForm({
      ...eventForm,
      tiers: eventForm.tiers.filter((_, i) => i !== index),
    });
  };

  // Submit: Create Event
  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg({ type: '', text: '' });

    try {
      const payload = {
        title: eventForm.title,
        description: eventForm.description,
        city: eventForm.city,
        venue: eventForm.venue,
        eventDate: eventForm.eventDate + ':00',
        organizerId: user?.id || 2,
        tiers: eventForm.tiers.map((t) => ({
          name: t.name,
          price: parseFloat(t.price),
          capacity: parseInt(t.capacity, 10),
        })),
      };

      const created = await api.events.create(payload);
      setStatusMsg({ type: 'success', text: `¡Evento "${created.title}" creado exitosamente!` });
      await fetchEvents();
      setSelectedEventId(String(created.id));
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Error al crear evento' });
    } finally {
      setLoading(false);
    }
  };

  // Submit: Update Quota (Audit Logged)
  const handleUpdateQuota = async (e) => {
    e.preventDefault();
    if (!selectedEventId || !selectedTierId) return;

    setLoading(true);
    setStatusMsg({ type: '', text: '' });

    try {
      const modifiedBy = user?.email || 'organizador@vivaeventos.com';
      await api.events.updateTier(
        selectedEventId,
        selectedTierId,
        parseInt(quotaDelta, 10),
        quotaReason,
        modifiedBy
      );

      setStatusMsg({
        type: 'success',
        text: 'Aforo actualizado correctamente y registrado en el log de auditoría inmutable.',
      });
      await fetchEvents();
      await fetchAuditLogs(selectedEventId);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Error al actualizar aforo' });
    } finally {
      setLoading(false);
    }
  };

  // Submit: Create Promo
  const handleCreatePromo = async (e) => {
    e.preventDefault();
    if (!selectedEventId) return;

    setLoading(true);
    setStatusMsg({ type: '', text: '' });

    try {
      const payload = {
        code: promoCode.toUpperCase(),
        discountPercent: parseInt(promoPercent, 10),
        maxUses: parseInt(promoMaxUses, 10),
        active: true,
      };

      await api.events.createPromotion(selectedEventId, payload);
      setStatusMsg({
        type: 'success',
        text: `Cupón ${promoCode.toUpperCase()} activado para este evento.`,
      });
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message || 'Error al crear cupón' });
    } finally {
      setLoading(false);
    }
  };

  const currentEvent = events.find((e) => String(e.id) === String(selectedEventId));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Title */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-400">
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>Panel de Producción & Auditoría</span>
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-black text-white">
            Gestión y Control de Eventos
          </h1>
        </div>

        {/* Global Event Selector */}
        {events.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Evento Activo:</span>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-white focus:border-indigo-500 focus:outline-none"
            >
              {events.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  {evt.title} ({evt.city})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Sub Tabs */}
      <div className="mb-6 flex border-b border-slate-800 gap-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('create-event')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'create-event'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          Nuevo Evento
        </button>

        <button
          onClick={() => setActiveTab('modify-quota')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'modify-quota'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="h-4 w-4" />
          Ajuste de Aforo (Cupos)
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'audit'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="h-4 w-4" />
          Registro de Auditoría ({auditLogs.length})
        </button>

        <button
          onClick={() => setActiveTab('promotions')}
          className={`pb-3 flex items-center gap-2 border-b-2 transition ${
            activeTab === 'promotions'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Tag className="h-4 w-4" />
          Cupones Promocionales
        </button>
      </div>

      {/* Status Notifications */}
      {statusMsg.text && (
        <div
          className={`mb-6 flex items-center gap-2 rounded-xl p-4 text-xs ${
            statusMsg.type === 'success'
              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <p>{statusMsg.text}</p>
        </div>
      )}

      {/* TAB 1: CREATE EVENT */}
      {activeTab === 'create-event' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
          <h2 className="text-lg font-bold text-white mb-4">Crear Nuevo Espectáculo o Evento</h2>
          <form onSubmit={handleCreateEvent} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Título del Evento</label>
                <input
                  type="text"
                  required
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Fecha y Hora</label>
                <input
                  type="datetime-local"
                  required
                  value={eventForm.eventDate}
                  onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Ciudad</label>
                <input
                  type="text"
                  required
                  value={eventForm.city}
                  onChange={(e) => setEventForm({ ...eventForm, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Recinto / Lugar</label>
                <input
                  type="text"
                  required
                  value={eventForm.venue}
                  onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">Descripción</label>
              <textarea
                rows={2}
                value={eventForm.description}
                onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            {/* Tiers list */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Localidades y Precios (Tiers)
                </label>
                <button
                  type="button"
                  onClick={addTier}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold"
                >
                  + Agregar otra localidad
                </button>
              </div>

              <div className="space-y-2">
                {eventForm.tiers.map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
                  >
                    <input
                      type="text"
                      placeholder="Nombre (ej. VIP, General)"
                      required
                      value={t.name}
                      onChange={(e) => {
                        const newTiers = [...eventForm.tiers];
                        newTiers[idx].name = e.target.value;
                        setEventForm({ ...eventForm, tiers: newTiers });
                      }}
                      className="flex-1 rounded-lg border border-slate-800 bg-slate-900 p-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />

                    <input
                      type="number"
                      placeholder="Precio (COP)"
                      required
                      value={t.price}
                      onChange={(e) => {
                        const newTiers = [...eventForm.tiers];
                        newTiers[idx].price = e.target.value;
                        setEventForm({ ...eventForm, tiers: newTiers });
                      }}
                      className="w-32 rounded-lg border border-slate-800 bg-slate-900 p-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />

                    <input
                      type="number"
                      placeholder="Aforo"
                      required
                      value={t.capacity}
                      onChange={(e) => {
                        const newTiers = [...eventForm.tiers];
                        newTiers[idx].capacity = e.target.value;
                        setEventForm({ ...eventForm, tiers: newTiers });
                      }}
                      className="w-24 rounded-lg border border-slate-800 bg-slate-900 p-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    />

                    {eventForm.tiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTier(idx)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition disabled:opacity-50"
            >
              {loading ? 'Creando evento...' : 'Publicar Evento'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: MODIFY QUOTA WITH AUDIT */}
      {activeTab === 'modify-quota' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-white">Modificar Aforo con Justificación Legal</h2>
            <p className="text-xs text-slate-400">
              Cada incremento o decremento de cupos genera un registro inmutable en la tabla de auditoría.
            </p>
          </div>

          {currentEvent ? (
            <form onSubmit={handleUpdateQuota} className="space-y-4 max-w-xl">
              <div>
                <label className="block text-xs font-semibold text-slate-300">Selecciona Localidad</label>
                <select
                  value={selectedTierId}
                  onChange={(e) => setSelectedTierId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {currentEvent.tiers?.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} (Disponibles: {t.availableCapacity} / Total: {t.totalCapacity})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Variación de Cupos (Delta positivo o negativo)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    required
                    value={quotaDelta}
                    onChange={(e) => setQuotaDelta(e.target.value)}
                    className="w-32 rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white font-mono focus:border-indigo-500 focus:outline-none"
                  />
                  <span className="text-xs text-slate-400">
                    {quotaDelta > 0 ? `Se sumarán ${quotaDelta} cupos` : `Se restarán ${Math.abs(quotaDelta)} cupos`}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Motivo o Justificación Obligatoria
                </label>
                <textarea
                  rows={3}
                  required
                  value={quotaReason}
                  onChange={(e) => setQuotaReason(e.target.value)}
                  placeholder="Especifica el motivo técnico o legal (ej. Ampliación autorizada por PMU)"
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition disabled:opacity-50"
              >
                {loading ? 'Aplicando cambio...' : 'Aplicar Modificación de Cupos'}
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500">Selecciona o crea un evento primero.</p>
          )}
        </div>
      )}

      {/* TAB 3: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Bitácora de Auditoría</h2>
              <p className="text-xs text-slate-400">Historial de cambios para {currentEvent?.title || 'este evento'}</p>
            </div>
            <button
              onClick={() => fetchAuditLogs(selectedEventId)}
              className="text-xs text-indigo-400 hover:underline font-semibold"
            >
              Actualizar bitácora
            </button>
          </div>

          {auditLogs.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-3">Acción</th>
                    <th className="p-3">Modificado Por</th>
                    <th className="p-3">Motivo / Justificación</th>
                    <th className="p-3">Valor Previo</th>
                    <th className="p-3">Nuevo Valor</th>
                    <th className="p-3">Fecha y Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/30">
                      <td className="p-3 font-semibold text-indigo-400">{log.actionType}</td>
                      <td className="p-3 font-mono text-[11px]">{log.modifiedBy}</td>
                      <td className="p-3 text-slate-200">{log.reason}</td>
                      <td className="p-3 font-mono text-[10px] text-rose-400">{log.oldValue}</td>
                      <td className="p-3 font-mono text-[10px] text-emerald-400">{log.newValue}</td>
                      <td className="p-3 text-slate-500">
                        {log.timestamp ? new Date(log.timestamp).toLocaleString('es-CO') : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              No se registran cambios de aforo o cancelaciones para este evento.
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PROMOTIONS */}
      {activeTab === 'promotions' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
          <h2 className="text-lg font-bold text-white mb-2">Crear Cupón de Descuento</h2>
          <p className="text-xs text-slate-400 mb-4">
            Aplica descuentos automáticos para {currentEvent?.title || 'este evento'}.
          </p>

          <form onSubmit={handleCreatePromo} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-slate-300">Código del Cupón</label>
              <input
                type="text"
                required
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white uppercase font-mono focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300">% Descuento</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={promoPercent}
                  onChange={(e) => setPromoPercent(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">Usos Máximos</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={promoMaxUses}
                  onChange={(e) => setPromoMaxUses(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition disabled:opacity-50"
            >
              {loading ? 'Creando...' : 'Crear y Habilitar Cupón'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
