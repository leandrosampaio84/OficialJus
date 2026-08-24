import React, { useState, useEffect } from 'react';
import { api, getCurrentUser, setCurrentUser as setStoredUser, logout, isUserAuthenticated } from './services/api';
import { 
  Mandado, 
  Diligencia, 
  Certidao, 
  CartaPrecatoria, 
  Audiencia, 
  RelatorioMetricas, 
  HistoricoAuditoria, 
  User 
} from './types';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileDrawer } from './components/MobileDrawer';
import { MobileCampoView } from './components/MobileCampoView';
import { DashboardView } from './components/DashboardView';
import { MandadosView } from './components/MandadosView';
import { DiligenciasListView } from './components/DiligenciasListView';
import { CertidoesListView } from './components/CertidoesListView';
import { CartasPrecatoriasView } from './components/CartasPrecatoriasView';
import { CalendarView } from './components/CalendarView';
import { AudienciasView } from './components/AudienciasView';
import { RelatoriosView } from './components/RelatoriosView';
import { AuditoriaView } from './components/AuditoriaView';
import { ConfiguracoesView } from './components/ConfiguracoesView';
import { OficiaisView } from './components/OficiaisView';
import { SaasMasterView } from './components/SaasMasterView';
import { LoginView } from './components/LoginView';

// Modals
import { MandadoDetailModal } from './components/MandadoDetailModal';
import { NovaDiligenciaModal } from './components/NovaDiligenciaModal';
import { NovoMandadoModal } from './components/NovoMandadoModal';
import { DistribuirMandadoModal } from './components/DistribuirMandadoModal';
import { GerarCertidaoModal } from './components/GerarCertidaoModal';
import { InstallPromptModal } from './components/InstallPromptModal';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(isUserAuthenticated());
  const [currentUser, setCurrentUserState] = useState<User>(getCurrentUser());
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mandadosFilter, setMandadosFilter] = useState<string>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);

  // PWA Installation state
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [showSmartBanner, setShowSmartBanner] = useState<boolean>(true);

  // Domain state
  const [mandados, setMandados] = useState<Mandado[]>([]);
  const [diligencias, setDiligencias] = useState<Diligencia[]>([]);
  const [certidoes, setCertidoes] = useState<Certidao[]>([]);
  const [cartas, setCartas] = useState<CartaPrecatoria[]>([]);
  const [audiencias, setAudiencias] = useState<Audiencia[]>([]);
  const [metricas, setMetricas] = useState<RelatorioMetricas | null>(null);
  const [historico, setHistorico] = useState<HistoricoAuditoria[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Modals state
  const [selectedMandadoId, setSelectedMandadoId] = useState<string | null>(null);
  const [showNovaDiligenciaModal, setShowNovaDiligenciaModal] = useState<boolean>(false);
  const [preSelectedMandadoParaDiligencia, setPreSelectedMandadoParaDiligencia] = useState<Mandado | null>(null);
  const [showNovoMandadoModal, setShowNovoMandadoModal] = useState<boolean>(false);
  const [distribuirMandado, setDistribuirMandado] = useState<Mandado | null>(null);
  const [certidaoTarget, setCertidaoTarget] = useState<{ mandado: Mandado; diligenciaId?: string } | null>(null);

  // Toast / notification feedback
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  const loadAllData = async () => {
    try {
      const [
        usersList,
        mandadosList,
        diligenciasList,
        certidoesList,
        cartasList,
        audienciasList,
        metricasData,
        histData
      ] = await Promise.all([
        api.getUsers(),
        api.getMandados(),
        api.getDiligencias(),
        api.getCertidoes(),
        api.getCartasPrecatorias(),
        api.getAudiencias(),
        api.getRelatorioMetricas(),
        api.getHistorico()
      ]);

      setUsers(usersList);
      setMandados(mandadosList);
      setDiligencias(diligenciasList);
      setCertidoes(certidoesList);
      setCartas(cartasList);
      setAudiencias(audienciasList);
      setMetricas(metricasData);
      setHistorico(histData);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOfflineSafe();
    
    function setIsOfflineSafe() {
      setIsOnline(false);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // PWA Install Prompt Listener
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowSmartBanner(true);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowSmartBanner(false);
      showToast('OficialJus instalado com sucesso no dispositivo!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (isAuthenticated) {
      loadAllData();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isAuthenticated]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUserState(user);
    setIsAuthenticated(true);
    showToast(`Bem-vindo(a), ${user.nome}!`);
    loadAllData();
  };

  const handleLogout = () => {
    logout();
    setIsAuthenticated(false);
    showToast('Sessão encerrada com segurança.', 'info');
  };

  const handleUserChange = (u: User) => {
    setCurrentUserState(u);
    setStoredUser(u);
    loadAllData();
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await api.syncOfflineQueue();
      showToast(`Sincronização concluída! ${res.syncedDiligenciasCount} ato(s) sincronizado(s).`);
      loadAllData();
    } catch (err: any) {
      showToast('Erro na sincronização: ' + err.message, 'info');
    } finally {
      setSyncing(false);
    }
  };

  const handleOpenMandado = (id: string) => {
    setSelectedMandadoId(id);
  };

  const handleDeleteMandado = async (mandado: Mandado) => {
    try {
      await api.deleteMandado(mandado.id);
      showToast(`Mandado nº ${mandado.numeroMandado} excluído com sucesso.`);
      if (selectedMandadoId === mandado.id) {
        setSelectedMandadoId(null);
      }
      await loadAllData();
    } catch (err: any) {
      console.error('Erro ao excluir mandado:', err);
      showToast(`Erro ao excluir mandado: ${err.message || 'Falha na operação'}`);
    }
  };

  const handleNavigateTabWithFilter = (tab: string, filter?: string) => {
    setActiveTab(tab);
    if (filter) {
      setMandadosFilter(filter);
    }
  };

  const urgentMandadosCount = mandados.filter(m => m.statusPrazo === 'urgente' || m.statusPrazo === 'vencido').length;

  // Show Login Screen if not authenticated
  if (!isAuthenticated) {
    return (
      <>
        <LoginView 
          onLoginSuccess={handleLoginSuccess} 
          onOpenInstallModal={() => setShowInstallModal(true)} 
        />
        <InstallPromptModal
          isOpen={showInstallModal}
          onClose={() => setShowInstallModal(false)}
          deferredPrompt={deferredPrompt}
          onInstalledSuccess={() => {
            showToast('OficialJus instalado com sucesso!');
            setShowSmartBanner(false);
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans text-slate-900 selection:bg-amber-200">
      
      {/* 1. Global Header */}
      <Header
        currentUser={currentUser}
        onUserChange={handleUserChange}
        onOpenNovaDiligencia={() => {
          setPreSelectedMandadoParaDiligencia(null);
          setShowNovaDiligenciaModal(true);
        }}
        onOpenMandado={handleOpenMandado}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setMandadosFilter('todos');
        }}
        onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
        onLogout={handleLogout}
        onOpenInstallModal={() => setShowInstallModal(true)}
      />

      {/* Mobile Drawer */}
      <MobileDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setMandadosFilter('todos');
        }}
        currentUser={currentUser}
        users={users}
        onSwitchUser={handleUserChange}
        isOnline={isOnline}
        onSync={handleManualSync}
        syncing={syncing}
        urgentCount={urgentMandadosCount}
        onLogout={handleLogout}
        onOpenInstallModal={() => setShowInstallModal(true)}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-5 right-4 z-50 bg-slate-950 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 text-xs sm:text-sm font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{toastMsg.text}</span>
        </div>
      )}

      {/* Master Impersonation / SuperAdmin Active Banner */}
      {(currentUser.isSuperAdmin || (typeof window !== 'undefined' && sessionStorage.getItem('oficialjus_auth_token')?.includes('master'))) && (
        <div className="bg-amber-400 dark:bg-amber-500 text-slate-950 px-4 py-1.5 text-xs font-bold flex items-center justify-between shadow-xs z-30 shrink-0 border-b border-amber-600/30">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-slate-950 text-amber-300 px-2 py-0.5 rounded-md text-[10px] uppercase font-black tracking-wider flex items-center gap-1">
              <span>⚡ Modo Master SaaS</span>
            </span>
            <span>Acesso Total aos Bancos de Dados & Contas | Sessão Atual: <strong>{currentUser.nome}</strong> ({currentUser.comarca})</span>
          </div>
          <button 
            type="button"
            onClick={() => setActiveTab('saas_master')} 
            className="underline hover:text-slate-800 text-[11px] font-black cursor-pointer bg-slate-950/10 hover:bg-slate-950/20 px-2 py-0.5 rounded-md"
          >
            Painel Central SaaS →
          </button>
        </div>
      )}

      {/* 2. Main Layout (Sidebar + Content View) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Desktop Sidebar (Hidden on Mobile) */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setMandadosFilter('todos');
          }}
          currentUser={currentUser}
          urgentCount={urgentMandadosCount}
        />

        {/* Dynamic Content Area */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto">
            {loading ? (
              <div className="p-20 text-center flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs sm:text-sm font-semibold text-slate-600">Carregando painel do Oficial de Justiça...</p>
              </div>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <DashboardView
                    mandados={mandados}
                    metricas={metricas}
                    audiencias={audiencias}
                    cartas={cartas}
                    currentUser={currentUser}
                    onOpenMandado={handleOpenMandado}
                    onOpenNovaDiligencia={() => {
                      setPreSelectedMandadoParaDiligencia(null);
                      setShowNovaDiligenciaModal(true);
                    }}
                    onNavigateTab={handleNavigateTabWithFilter}
                  />
                )}

                {activeTab === 'campo' && (
                  <MobileCampoView
                    mandados={mandados}
                    currentUser={currentUser}
                    onOpenMandado={handleOpenMandado}
                    onOpenNovaDiligenciaParaMandado={(m) => {
                      setPreSelectedMandadoParaDiligencia(m);
                      setShowNovaDiligenciaModal(true);
                    }}
                    onOpenNovaDiligenciaGeral={() => {
                      setPreSelectedMandadoParaDiligencia(null);
                      setShowNovaDiligenciaModal(true);
                    }}
                  />
                )}

                {activeTab === 'mandados' && (
                  <MandadosView
                    mandados={mandados}
                    users={users}
                    currentUser={currentUser}
                    onOpenMandado={handleOpenMandado}
                    onOpenNovoMandadoModal={() => setShowNovoMandadoModal(true)}
                    onDistribuirMandado={(m) => setDistribuirMandado(m)}
                    onDeleteMandado={handleDeleteMandado}
                    initialFilter={mandadosFilter}
                  />
                )}

                {activeTab === 'oficiais' && (
                  <OficiaisView
                    currentUser={currentUser}
                    onShowToast={showToast}
                    onRefreshUsers={loadAllData}
                  />
                )}

                {activeTab === 'diligencias' && (
                  <DiligenciasListView
                    diligencias={diligencias}
                    mandados={mandados}
                    currentUser={currentUser}
                    onOpenNovaDiligencia={() => {
                      setPreSelectedMandadoParaDiligencia(null);
                      setShowNovaDiligenciaModal(true);
                    }}
                    onOpenMandado={handleOpenMandado}
                    onOpenGerarCertidao={(m, dilId) => {
                      setCertidaoTarget({ mandado: m, diligenciaId: dilId });
                    }}
                  />
                )}

                {activeTab === 'certidoes' && (
                  <CertidoesListView
                    certidoes={certidoes}
                    mandados={mandados}
                    currentUser={currentUser}
                    onOpenMandado={handleOpenMandado}
                    onOpenGerarCertidao={(m) => setCertidaoTarget({ mandado: m })}
                  />
                )}

                {activeTab === 'cartas-precatorias' && (
                  <CartasPrecatoriasView
                    cartas={cartas}
                    currentUser={currentUser}
                  />
                )}

                {activeTab === 'calendario' && (
                  <CalendarView
                    mandados={mandados}
                    audiencias={audiencias}
                    onOpenMandado={handleOpenMandado}
                  />
                )}

                {activeTab === 'audiencias' && (
                  <AudienciasView
                    audiencias={audiencias}
                    currentUser={currentUser}
                    onOpenMandado={handleOpenMandado}
                  />
                )}

                {activeTab === 'relatorios' && (
                  <RelatoriosView
                    metricas={metricas}
                    mandados={mandados}
                    diligencias={diligencias}
                  />
                )}

                {activeTab === 'historico' && (
                  <AuditoriaView
                    historico={historico}
                    currentUser={currentUser}
                    users={users}
                    mandados={mandados}
                    onSelectMandado={(id) => setSelectedMandadoId(id)}
                    onShowToast={showToast}
                  />
                )}

                {activeTab === 'configuracoes' && (
                  <ConfiguracoesView
                    currentUser={currentUser}
                    onUpdateCurrentUser={(updated) => {
                      setCurrentUserState(updated);
                      setStoredUser(updated);
                      loadAllData();
                    }}
                    onShowToast={showToast}
                    onOpenInstallModal={() => setShowInstallModal(true)}
                  />
                )}

                {activeTab === 'saas_master' && (
                  <SaasMasterView
                    currentUser={currentUser}
                    onImpersonateSuccess={(user) => {
                      setCurrentUserState(user);
                      loadAllData();
                      setActiveTab('dashboard');
                      showToast(`Acesso Master ativado na conta ${user.comarca} (${user.nome})!`);
                    }}
                    onRefreshGlobal={loadAllData}
                  />
                )}
              </>
            )}
          </div>

          {/* Rodapé da Aplicação */}
          <footer className="mt-10 pt-4 border-t border-slate-200 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="font-medium text-slate-600">Direitos reservados a Leandro Sampaio solutions</p>
            <p className="font-mono text-[11px] text-slate-400">
              OficialJus • Sistema de Cumprimento de Mandados
            </p>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setMandadosFilter('todos');
        }}
        onOpenNovaDiligencia={() => {
          setPreSelectedMandadoParaDiligencia(null);
          setShowNovaDiligenciaModal(true);
        }}
        onOpenMenu={() => setIsMobileDrawerOpen(true)}
        urgentCount={urgentMandadosCount}
        isFieldMode={activeTab === 'campo'}
      />

      {/* 3. Global Modals */}

      {/* Install App PWA Modal */}
      <InstallPromptModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        deferredPrompt={deferredPrompt}
        onInstalledSuccess={() => {
          showToast('OficialJus instalado com sucesso!');
          setShowSmartBanner(false);
        }}
      />

      {/* Mandado Detail Modal */}
      {selectedMandadoId && (
        <MandadoDetailModal
          mandadoId={selectedMandadoId}
          currentUser={currentUser}
          onClose={() => setSelectedMandadoId(null)}
          onOpenNovaDiligenciaParaMandado={(m) => {
            setPreSelectedMandadoParaDiligencia(m);
            setShowNovaDiligenciaModal(true);
          }}
          onOpenGerarCertidao={(m, dilId) => {
            setCertidaoTarget({ mandado: m, diligenciaId: dilId });
          }}
          onOpenDistribuir={(m) => {
            setDistribuirMandado(m);
          }}
          onDeleteMandado={handleDeleteMandado}
        />
      )}

      {/* Nova Diligência Modal */}
      {showNovaDiligenciaModal && (
        <NovaDiligenciaModal
          mandados={mandados}
          selectedMandado={preSelectedMandadoParaDiligencia}
          currentUser={currentUser}
          onClose={() => {
            setShowNovaDiligenciaModal(false);
            setPreSelectedMandadoParaDiligencia(null);
          }}
          onSuccess={(newDil, autoCertidao) => {
            setShowNovaDiligenciaModal(false);
            showToast('Diligência registrada com sucesso no sistema!');
            loadAllData();

            if (autoCertidao) {
              const m = mandados.find(item => item.id === newDil.mandadoId);
              if (m) {
                setCertidaoTarget({ mandado: m, diligenciaId: newDil.id });
              }
            }
          }}
        />
      )}

      {/* Novo Mandado Modal */}
      {showNovoMandadoModal && (
        <NovoMandadoModal
          users={users}
          currentUser={currentUser}
          onClose={() => setShowNovoMandadoModal(false)}
          onSuccess={(newMandado) => {
            setShowNovoMandadoModal(false);
            showToast(`Mandado ${newMandado.numeroMandado} cadastrado com sucesso!`);
            loadAllData();
          }}
        />
      )}

      {/* Distribuir Mandado Modal */}
      {distribuirMandado && (
        <DistribuirMandadoModal
          mandado={distribuirMandado}
          users={users}
          onClose={() => setDistribuirMandado(null)}
          onSuccess={(updated) => {
            setDistribuirMandado(null);
            showToast(`Mandado distribuído ao Oficial ${updated.oficialNome}!`);
            loadAllData();
          }}
        />
      )}

      {/* Gerar Certidão Modal */}
      {certidaoTarget && (
        <GerarCertidaoModal
          mandado={certidaoTarget.mandado}
          diligenciaId={certidaoTarget.diligenciaId}
          currentUser={currentUser}
          onClose={() => setCertidaoTarget(null)}
          onSuccess={(cert) => {
            setCertidaoTarget(null);
            showToast(`Certidão nº ${cert.titulo} lavrada e salva com sucesso!`);
            loadAllData();
          }}
        />
      )}

    </div>
  );
}
