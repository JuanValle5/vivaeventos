import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import CatalogView from './views/CatalogView';
import TicketsView from './views/TicketsView';
import OrganizerView from './views/OrganizerView';
import AccessControlView from './views/AccessControlView';
import AuthModal from './components/AuthModal';
import { Ticket, ExternalLink } from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState('catalog');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [tokenForScan, setTokenForScan] = useState('');

  const handleSelectForScan = (token) => {
    setTokenForScan(token);
    setActiveTab('access-control');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'catalog' && (
          <CatalogView onNavigateTab={(tab) => setActiveTab(tab)} />
        )}

        {activeTab === 'tickets' && (
          <TicketsView
            onSelectForScan={handleSelectForScan}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'organizer' && <OrganizerView />}

        {activeTab === 'access-control' && (
          <AccessControlView initialToken={tokenForScan} />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600/30 text-indigo-400">
              <Ticket className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-slate-400">VivaEventos S.A.S.</span>
            <span>• Arquitectura de Microservicios Java 21 & Spring Boot 3</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <a
              href="http://localhost:15672"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-300 transition flex items-center gap-1"
            >
              <span>RabbitMQ Panel</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="http://localhost:8025"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-300 transition flex items-center gap-1"
            >
              <span>Mailpit Emails</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="http://localhost:8080/actuator/health"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-300 transition flex items-center gap-1"
            >
              <span>Gateway Health</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
