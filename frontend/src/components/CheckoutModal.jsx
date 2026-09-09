import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Clock,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Ticket as TicketIcon,
  Tag,
  Loader2,
  Sparkles,
} from 'lucide-react';

export default function CheckoutModal({ event, isOpen, onClose, onSuccess }) {
  const { user } = useAuth();

  const [selectedTier, setSelectedTier] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoError, setPromoError] = useState('');
  const [validatingPromo, setValidatingPromo] = useState(false);

  // Flow steps: 'SELECT' | 'PENDING_PAYMENT' | 'PROCESSING' | 'CONFIRMED'
  const [step, setStep] = useState('SELECT');
  const [createdOrder, setCreatedOrder] = useState(null);
  const [paymentTxn, setPaymentTxn] = useState(null);
  const [issuedTickets, setIssuedTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [timeLeft, setTimeLeft] = useState(900); // 15 mins TTL

  useEffect(() => {
    if (event?.tiers?.length > 0) {
      setSelectedTier(event.tiers[0]);
    }
  }, [event]);

  // Countdown timer for 15-min TTL
  useEffect(() => {
    let timer;
    if (step === 'PENDING_PAYMENT' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step, timeLeft]);

  if (!isOpen || !event) return null;

  const formatCurrency = (val) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const subtotal = (selectedTier?.price || 0) * quantity;
  const total = Math.max(0, subtotal - promoDiscount);

  const handleValidatePromo = async () => {
    if (!promoCode.trim()) return;
    setValidatingPromo(true);
    setPromoError('');
    try {
      const res = await api.events.validatePromotion(event.id, promoCode.trim());
      // Calculate 10% or promo percentage
      const discount = (subtotal * (res.discountPercent || 10)) / 100;
      setPromoDiscount(discount);
    } catch (err) {
      setPromoError(err.message || 'Cupón inválido o expirado');
      setPromoDiscount(0);
    } finally {
      setValidatingPromo(false);
    }
  };

  // Step 1: Create Order (atomic reservation in event-service)
  const handleCreateOrder = async () => {
    if (!selectedTier) return;
    setLoading(true);
    setErrorMessage('');

    const buyerId = user?.id || 4;
    const buyerEmail = user?.email || 'cliente@gmail.com';
    const buyerName = user?.fullName || 'Juan Comprador';

    const payload = {
      buyerId,
      buyerEmail,
      buyerName,
      eventId: event.id,
      eventName: event.title,
      promotionCode: promoDiscount > 0 ? promoCode : null,
      items: [
        {
          ticketTierId: selectedTier.id,
          tierName: selectedTier.name,
          quantity: parseInt(quantity, 10),
          unitPrice: selectedTier.price,
        },
      ],
    };

    try {
      const order = await api.orders.create(payload);
      setCreatedOrder(order);
      setStep('PENDING_PAYMENT');
      setTimeLeft(900); // 15 min
    } catch (err) {
      setErrorMessage(err.message || 'Error al procesar reserva de cupo.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2 & 3: Create Payment Intent and Trigger Mock Gateway
  const handleSimulatePayment = async (action = 'APPROVED') => {
    if (!createdOrder) return;
    setLoading(true);
    setErrorMessage('');

    const idempotencyKey = `IDEMP-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const intentPayload = {
      orderId: createdOrder.id,
      amount: createdOrder.totalAmount,
      buyerEmail: createdOrder.buyerEmail,
      paymentMethod: 'PSE',
      idempotencyKey,
    };

    try {
      // 1. Create Payment Intent
      const txn = await api.payments.createIntent(intentPayload);
      setPaymentTxn(txn);

      // 2. Trigger Mock Gateway Callback
      await api.payments.simulateGateway(txn.transactionId, action);

      if (action === 'APPROVED') {
        setStep('CONFIRMED');
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch (e) {}

        // Poll for tickets generated via RabbitMQ event
        setTimeout(async () => {
          try {
            const tickets = await api.tickets.getByOrder(createdOrder.id);
            setIssuedTickets(tickets || []);
          } catch (tErr) {
            console.warn('Esperando emisión de boletas...', tErr);
          }
        }, 1500);
      } else {
        setErrorMessage('El pago fue rechazado por la pasarela simulada.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Error durante la transacción de pago');
    } finally {
      setLoading(false);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="relative w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {/* STEP 1: SELECT TIER AND QUANTITY */}
        {step === 'SELECT' && (
          <div>
            <div className="mb-4">
              <span className="rounded bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-400 border border-indigo-500/20">
                Paso 1 de 2: Selección de Boletas
              </span>
              <h2 className="mt-1 text-xl font-bold text-white">{event.title}</h2>
              <p className="text-xs text-slate-400">{event.venue} • {event.city}</p>
            </div>

            {errorMessage && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <p>{errorMessage}</p>
              </div>
            )}

            <div className="space-y-4">
              {/* Tier Selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Selecciona la Localidad
                </label>
                <div className="mt-2 space-y-2">
                  {event.tiers?.map((tier) => {
                    const isSoldOut = tier.availableCapacity <= 0;
                    const isSelected = selectedTier?.id === tier.id;

                    return (
                      <div
                        key={tier.id}
                        onClick={() => !isSoldOut && setSelectedTier(tier)}
                        className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer transition ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-500/10'
                            : isSoldOut
                            ? 'border-slate-800 bg-slate-950/40 opacity-50 cursor-not-allowed'
                            : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-200">{tier.name}</span>
                            {isSoldOut && (
                              <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-400">
                                AGOTADO
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">
                            Cupos disponibles: {tier.availableCapacity} / {tier.totalCapacity}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-sm font-bold text-indigo-400">
                            {formatCurrency(tier.price)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Cantidad de Boletas
                </label>
                <div className="mt-2 flex items-center gap-3">
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuantity(num)}
                      className={`h-10 w-10 rounded-xl font-mono text-sm font-bold transition ${
                        quantity === num
                          ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                          : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coupon Code */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Cupón de Descuento (Opcional)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      placeholder="Ej. ROCK10"
                      className="w-full rounded-lg border border-slate-800 bg-slate-950 py-2 pl-9 pr-3 text-xs uppercase text-slate-100 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleValidatePromo}
                    disabled={validatingPromo || !promoCode.trim()}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
                  >
                    {validatingPromo ? 'Validando...' : 'Aplicar'}
                  </button>
                </div>
                {promoDiscount > 0 && (
                  <p className="mt-1 text-xs text-emerald-400 font-medium">
                    ✓ Cupón aplicado: Descuento de {formatCurrency(promoDiscount)}
                  </p>
                )}
                {promoError && <p className="mt-1 text-xs text-rose-400">{promoError}</p>}
              </div>

              {/* Order Summary Box */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal ({quantity} boleta/s)</span>
                  <span className="font-mono">{formatCurrency(subtotal)}</span>
                </div>
                {promoDiscount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Descuento Promocional</span>
                    <span className="font-mono">-{formatCurrency(promoDiscount)}</span>
                  </div>
                )}
                <div className="border-t border-slate-800 pt-2 flex justify-between font-bold text-white text-sm">
                  <span>Total a Pagar</span>
                  <span className="font-mono text-indigo-400">{formatCurrency(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreateOrder}
                disabled={loading || !selectedTier || selectedTier.availableCapacity <= 0}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Bloqueando Cupos Atómicamente...</span>
                  </>
                ) : (
                  <>
                    <span>Reservar y Proceder al Pago</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: PENDING PAYMENT & MOCK GATEWAY SIMULATION */}
        {step === 'PENDING_PAYMENT' && createdOrder && (
          <div>
            {/* Countdown Badge */}
            <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              <div className="flex items-center gap-2 text-amber-400 text-xs">
                <Clock className="h-4 w-4 shrink-0 animate-pulse" />
                <span>Tiempo para completar el pago (TTL):</span>
              </div>
              <span className="font-mono font-bold text-amber-300 text-sm">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
            </div>

            <div className="mb-4">
              <span className="text-[11px] font-mono text-slate-400">Orden #{createdOrder.id}</span>
              <h3 className="text-lg font-bold text-white">Pasarela de Pagos VivaEventos</h3>
              <p className="text-xs text-slate-400">
                Idempotencia garantizada por hash y notificación vía RabbitMQ
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                {errorMessage}
              </div>
            )}

            <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Evento</span>
                <span className="font-medium text-slate-200">{createdOrder.eventName}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Comprador</span>
                <span className="font-medium text-slate-200">{createdOrder.buyerEmail}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Método Simulado</span>
                <span className="font-medium text-indigo-400 flex items-center gap-1">
                  <CreditCard className="h-3 w-3" /> PSE / Sandbox Pasarela
                </span>
              </div>
              <div className="border-t border-slate-800 pt-2 flex justify-between font-bold text-sm">
                <span className="text-slate-300">Valor Total</span>
                <span className="font-mono text-indigo-400">
                  {formatCurrency(createdOrder.totalAmount)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={() => handleSimulatePayment('APPROVED')}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-xl shadow-emerald-600/20 hover:bg-emerald-500 disabled:opacity-50 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Disparando Webhook de Pasarela...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Aprobar Pago (Simular Callback Éxito)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSimulatePayment('DECLINED')}
                disabled={loading}
                className="w-full rounded-xl border border-slate-800 bg-slate-950 py-2.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition"
              >
                Simular Rechazo de Pago
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: ORDER CONFIRMED & TICKET VIEW */}
        {step === 'CONFIRMED' && (
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-white">¡Compra Confirmada con Éxito!</h3>
            <p className="mt-1 text-xs text-slate-400">
              RabbitMQ procesó la emisión individual con firma digital JWT y notificación por correo.
            </p>

            <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-3">
              {issuedTickets.length > 0 ? (
                issuedTickets.map((tkt) => (
                  <div
                    key={tkt.id}
                    className="flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/80 p-3 text-left"
                  >
                    <div className="bg-white p-1 rounded">
                      <QRCodeSVG value={tkt.qrCodeToken || 'sample'} size={54} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-indigo-400 truncate">
                          {tkt.ticketCode}
                        </span>
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400">
                          {tkt.status}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-200 truncate">{tkt.eventName}</p>
                      <p className="text-[10px] text-slate-400">Localidad: {tkt.tierName}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                  <span>Generando boletas y enviando a Mailpit...</span>
                </div>
              )}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onSuccess) onSuccess('tickets');
                }}
                className="flex-1 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
              >
                Ver en "Mis Boletas"
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (onSuccess) onSuccess('access-control');
                }}
                className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 transition"
              >
                Probar en Puerta (Escáner)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
