import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  ShieldCheck,
  ShieldAlert,
  QrCode,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  DoorClosed,
  User,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default function AccessControlView({ initialToken }) {
  const { user } = useAuth();

  const [qrToken, setQrToken] = useState(initialToken || '');
  const [gateLocation, setGateLocation] = useState('Puerta VIP Norte');
  const [staffId, setStaffId] = useState(user?.email || 'logistica@vivaeventos.com');
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState(null);
  const [history, setHistory] = useState([]);

  // Common doors
  const gates = [
    'Puerta VIP Norte',
    'Puerta General Sur',
    'Puerta Occidental Alta',
    'Puerta Oriental Baja',
  ];

  const handleValidate = async (e) => {
    if (e) e.preventDefault();
    if (!qrToken.trim()) return;

    setLoading(true);
    setLastResult(null);

    const timestamp = new Date().toLocaleTimeString('es-CO');

    try {
      const response = await api.tickets.validateAccess(qrToken.trim(), gateLocation, staffId);
      // Expected response: ValidateTicketResponse { valid, message, ticketCode, buyerName, eventName, tierName, validatedAt }
      const resData = {
        success: response.valid,
        status: response.valid ? 200 : 409,
        data: response,
        message: response.message || 'Acceso concedido',
        timestamp,
      };

      setLastResult(resData);
      setHistory((prev) => [resData, ...prev]);
    } catch (err) {
      const isConflict = err.status === 409;
      const resData = {
        success: false,
        status: err.status || 400,
        message: err.message || (isConflict ? 'Boleta ya utilizada o inválida' : 'Error en validación'),
        data: err.data?.data || null,
        timestamp,
      };

      setLastResult(resData);
      setHistory((prev) => [resData, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Módulo de Control de Acceso & Detección de Fraude</span>
        </div>
        <h1 className="mt-2 text-2xl sm:text-3xl font-black text-white">
          Validación de Boletas en Puerta
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-400">
          Verifica en milisegundos la firma JWT criptográfica del código QR y bloquea intentos de doble ingreso o reventa.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Scanner Input Column */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <QrCode className="h-5 w-5 text-indigo-400" />
              <span>Escanear o Pegar Código QR</span>
            </h2>

            <form onSubmit={handleValidate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Token Criptográfico QR (JWT)
                </label>
                <textarea
                  rows={4}
                  required
                  value={qrToken}
                  onChange={(e) => setQrToken(e.target.value)}
                  placeholder="Pega aquí el token JWT contenido en el código QR o haz clic en 'Probar Escaneo' desde la pestaña Mis Boletas..."
                  className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Puerta de Ingreso
                  </label>
                  <select
                    value={gateLocation}
                    onChange={(e) => setGateLocation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {gates.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Operador / Staff
                  </label>
                  <input
                    type="text"
                    value={staffId}
                    onChange={(e) => setStaffId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !qrToken.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50 transition"
              >
                {loading ? (
                  <span>Verificando Firma Criptográfica...</span>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Validar Acceso a Puerta</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Live Result & Status Column */}
        <div className="lg:col-span-6 space-y-6">
          {/* Real-time Large Visual Badge */}
          {lastResult ? (
            <div
              className={`rounded-3xl border p-6 text-center transition-all animate-in zoom-in-95 ${
                lastResult.success
                  ? 'border-emerald-500/40 bg-emerald-950/40 shadow-2xl shadow-emerald-500/20'
                  : 'border-rose-500/40 bg-rose-950/40 shadow-2xl shadow-rose-500/20'
              }`}
            >
              <div
                className={`mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-3xl ${
                  lastResult.success
                    ? 'bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500'
                    : 'bg-rose-500/20 text-rose-400 border-2 border-rose-500 animate-pulse'
                }`}
              >
                {lastResult.success ? (
                  <CheckCircle2 className="h-12 w-12" />
                ) : (
                  <ShieldAlert className="h-12 w-12" />
                )}
              </div>

              <span
                className={`rounded-full px-3 py-1 font-mono text-xs font-black uppercase tracking-wider ${
                  lastResult.success
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {lastResult.success ? 'HTTP 200 - ACCESO PERMITIDO' : 'HTTP 409 - ALERTA DE FRAUDE'}
              </span>

              <h3 className="mt-3 text-2xl font-black text-white">
                {lastResult.success ? '¡Bienvenido al Evento!' : 'Ingreso Rechazado'}
              </h3>
              <p
                className={`mt-1 text-sm font-semibold ${
                  lastResult.success ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {lastResult.message}
              </p>

              {lastResult.data && (
                <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-left text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Código Boleta:</span>
                    <span className="font-mono font-bold text-white">
                      {lastResult.data.ticketCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Asistente:</span>
                    <span className="font-semibold text-slate-200">
                      {lastResult.data.buyerName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Localidad:</span>
                    <span className="font-semibold text-indigo-400">
                      {lastResult.data.tierName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Evento:</span>
                    <span className="font-semibold text-slate-300">
                      {lastResult.data.eventName}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center text-slate-500">
              <ShieldCheck className="mx-auto h-12 w-12 text-slate-700" />
              <p className="mt-2 text-xs">
                Esperando lectura de código QR para mostrar el resultado de acceso en tiempo real.
              </p>
            </div>
          )}

          {/* History of Scans */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <History className="h-4 w-4 text-slate-400" />
                <span>Historial de Escaneos de la Sesión</span>
              </h3>
              <span className="text-[11px] text-slate-500">{history.length} lecturas</span>
            </div>

            {history.length > 0 ? (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {history.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950 p-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {item.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-200">
                          {item.data?.ticketCode || 'Token QR'}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate max-w-xs">
                          {item.message}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">{item.timestamp}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-600 text-center py-4">Sin lecturas recientes</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
