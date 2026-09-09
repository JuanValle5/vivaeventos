import React, { useState, useEffect } from 'react';
import { useAuth, PRESET_USERS } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Ticket,
  Calendar,
  ShieldCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  User,
  Activity,
  ChevronDown,
  Sparkles,
} from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, onOpenAuth }) {
  const { user, logout, login, isOrganizer, isLogistics } = useAuth();
  const [gatewayOnline, setGatewayOnline] = useState(null);
  const [showPresets, setShowPresets] = useState(false);

  useEffect(() => {
    const checkHealth = async () => {
      const ok = await api.health.check();
      setGatewayOnline(ok);
    };
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleQuickLogin = async (preset) => {
    try {
      await login(preset.email, preset.password);
      setShowPresets(false);
    } catch (err) {
      alert(`Error al iniciar sesión: ${err.message}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Brand */}
        <div
          onClick={() => setActiveTab('catalog')}
          className="flex cursor-pointer items-center gap-3 transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 shadow-lg shadow-indigo-500/25">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black tracking-tight text-white">
                Viva<span className="text-indigo-400">Eventos</span>
              </span>
              <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-indigo-400 border border-indigo-500/20">
                PRO
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Boletería Digital y Microservicios</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/60 p-1">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === 'catalog'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Calendar className="h-4 w-4" />
            Cartelera
          </button>

          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === 'tickets'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Ticket className="h-4 w-4" />
            Mis Boletas
          </button>

          <button
            onClick={() => setActiveTab('organizer')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === 'organizer'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Organizador
            {isOrganizer && <span className="h-1.5 w-1.5 rounded-full bg-indigo-400"></span>}
          </button>

          <button
            onClick={() => setActiveTab('access-control')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
              activeTab === 'access-control'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            Control Puerta
            {isLogistics && <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>}
          </button>
        </nav>

        {/* Right Section: Gateway Health + Quick Switcher + User Info */}
        <div className="flex items-center gap-3">
          {/* Gateway Health Indicator */}
          <div
            title={
              gatewayOnline === null
                ? 'Comprobando conexión con Gateway (8080)...'
                : gatewayOnline
                ? 'Gateway en línea (8080)'
                : 'Gateway desconectado (8080). Inicia los microservicios con Spring Boot.'
            }
            className="flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs text-slate-300"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                gatewayOnline === null
                  ? 'bg-amber-400 animate-pulse'
                  : gatewayOnline
                  ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                  : 'bg-rose-500 animate-ping'
              }`}
            />
            <span className="hidden sm:inline font-mono text-[11px]">
              {gatewayOnline ? 'GW :8080' : 'Offline'}
            </span>
          </div>

          {/* Preset Roles Quick Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowPresets(!showPresets)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-600 transition"
              title="Cambiar rápidamente de rol de prueba"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden lg:inline">Roles de Prueba</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {showPresets && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-800 bg-slate-900 p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95">
                <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Cambio Rápido de Usuario
                </div>
                <div className="mt-1 space-y-1">
                  {PRESET_USERS.map((preset) => (
                    <button
                      key={preset.role}
                      onClick={() => handleQuickLogin(preset)}
                      className="w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-slate-800"
                    >
                      <div>
                        <p className="font-medium text-slate-200">{preset.label}</p>
                        <p className="font-mono text-[10px] text-slate-400">{preset.email}</p>
                      </div>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] border font-bold ${preset.color}`}>
                        {preset.badge}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User / Auth State */}
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-slate-200">{user.fullName || user.email}</span>
                <span className="text-[10px] text-slate-400">{user.role?.replace('ROLE_', '')}</span>
              </div>
              <button
                onClick={logout}
                title="Cerrar sesión"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Ingresar</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex md:hidden border-t border-slate-800/80 px-4 py-2 gap-1 overflow-x-auto justify-around text-xs">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-3 py-1 rounded-md font-medium ${
            activeTab === 'catalog' ? 'bg-indigo-600 text-white' : 'text-slate-400'
          }`}
        >
          Cartelera
        </button>
        <button
          onClick={() => setActiveTab('tickets')}
          className={`px-3 py-1 rounded-md font-medium ${
            activeTab === 'tickets' ? 'bg-indigo-600 text-white' : 'text-slate-400'
          }`}
        >
          Boletas
        </button>
        <button
          onClick={() => setActiveTab('organizer')}
          className={`px-3 py-1 rounded-md font-medium ${
            activeTab === 'organizer' ? 'bg-indigo-600 text-white' : 'text-slate-400'
          }`}
        >
          Organizador
        </button>
        <button
          onClick={() => setActiveTab('access-control')}
          className={`px-3 py-1 rounded-md font-medium ${
            activeTab === 'access-control' ? 'bg-indigo-600 text-white' : 'text-slate-400'
          }`}
        >
          Puerta
        </button>
      </div>
    </header>
  );
}
