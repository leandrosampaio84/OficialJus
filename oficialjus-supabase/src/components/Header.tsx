import React, { useState, useEffect } from 'react';
import { 
  Scale, 
  Bell, 
  PlusCircle, 
  Search, 
  Wifi, 
  WifiOff, 
  UserCheck, 
  RefreshCw, 
  ShieldAlert, 
  Check, 
  Clock, 
  Calendar,
  X,
  Volume2,
  VolumeX,
  ChevronDown,
  Menu,
  Compass,
  Settings,
  LogOut,
  Download,
  Smartphone
} from 'lucide-react';
import { User, NotificacaoAlerta } from '../types';
import { api, getCurrentUserId, setCurrentUser, logout } from '../services/api';

interface HeaderProps {
  currentUser: User;
  onUserChange: (user: User) => void;
  onOpenNovaDiligencia: () => void;
  onOpenMandado: (mandadoId: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onOpenMobileMenu?: () => void;
  onLogout?: () => void;
  onOpenInstallModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onUserChange,
  onOpenNovaDiligencia,
  onOpenMandado,
  searchQuery,
  onSearchChange,
  activeTab,
  onTabChange,
  onOpenMobileMenu,
  onLogout,
  onOpenInstallModal
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [notificacoes, setNotificacoes] = useState<NotificacaoAlerta[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Fetch users for switcher
    api.getUsers().then(setUsers).catch(console.error);
    loadNotificacoes();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const loadNotificacoes = async () => {
    try {
      const list = await api.getNotificacoes();
      setNotificacoes(list);
    } catch (e) {
      console.error('Erro ao carregar notificações', e);
    }
  };

  const handleSwitchUser = async (u: User) => {
    setCurrentUser(u);
    onUserChange(u);
    setShowUserMenu(false);
    loadNotificacoes();
  };

  const handleMarkAsRead = async (id: string) => {
    await api.marcarNotificacaoLida(id);
    setNotificacoes(prev => prev.map(n => n.id === id ? { ...n, lida: true } : n));
  };

  const handleMarkAllAsRead = async () => {
    await api.marcarTodasNotificacoesLidas();
    setNotificacoes(prev => prev.map(n => ({ ...n, lida: true })));
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const res = await api.syncOfflineQueue();
      setSyncMessage(`Sincronização concluída! ${res.syncedDiligenciasCount} ato(s) sincronizado(s).`);
      setTimeout(() => setSyncMessage(null), 4000);
      loadNotificacoes();
    } catch (err: any) {
      setSyncMessage('Erro na sincronização: ' + err.message);
    } finally {
      setSyncing(false);
    }
  };

  const unreadCount = notificacoes.filter(n => !n.lida).length;

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2 sm:gap-4">
          
          {/* Mobile Drawer Hamburger + Logo */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {onOpenMobileMenu && (
              <button
                id="btn-header-mobile-menu"
                onClick={onOpenMobileMenu}
                aria-label="Abrir Menu de Navegação"
                className="md:hidden p-2 -ml-1 text-slate-300 hover:text-white active:bg-slate-800 rounded-xl"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <div 
              className="flex items-center gap-2.5 cursor-pointer select-none" 
              onClick={() => onTabChange('dashboard')}
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-400 flex items-center justify-center shadow-md shrink-0">
                <Scale className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950 font-bold" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-base sm:text-lg tracking-tight text-white">OficialJus</span>
                  <span className="text-[9px] uppercase font-bold tracking-wider bg-amber-500/20 text-amber-300 px-1.5 py-0.2 rounded-full border border-amber-500/30">
                    TJ
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 hidden sm:block">Gestão de Mandados, Prazos e Diligências</p>
              </div>
            </div>
          </div>

          {/* Quick Search - Desktop */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="header-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Pesquisar por processo, mandado, destinatário..."
                className="w-full bg-slate-800/90 text-xs sm:text-sm text-slate-100 placeholder-slate-400 pl-10 pr-4 py-2 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
              />
              {searchQuery && (
                <button 
                  onClick={() => onSearchChange('')} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Actions & Profile */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            
            {/* Mobile Search Button */}
            <button
              onClick={() => setShowMobileSearch(!showMobileSearch)}
              className="md:hidden p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg"
              title="Buscar"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Offline/Online Status Indicator */}
            <div className="flex items-center gap-1 px-2 py-1 rounded-full text-[10px] sm:text-xs font-medium bg-slate-800 border border-slate-700">
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 text-emerald-400" />
                  <span className="text-slate-300 hidden sm:inline">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-amber-400" />
                  <span className="text-amber-300 font-bold">Offline</span>
                </>
              )}
              <button 
                onClick={handleManualSync}
                disabled={syncing}
                title="Sincronizar dados pendentes"
                className="p-0.5 text-slate-400 hover:text-amber-400 transition-colors"
              >
                <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin text-amber-400' : ''}`} />
              </button>
            </div>

            {/* Install App Button (PWA) */}
            {onOpenInstallModal && (
              <button
                id="btn-header-install-app"
                onClick={onOpenInstallModal}
                className="hidden sm:flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700/80 font-medium text-xs px-2.5 py-1.5 rounded-xl transition-all"
                title="Instalar OficialJus no Smartphone ou Desktop"
              >
                <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden md:inline">Instalar App</span>
              </button>
            )}

            {/* Fast Action: Nova Diligência (Desktop) */}
            <button
              id="btn-header-nova-diligencia"
              onClick={onOpenNovaDiligencia}
              className="hidden sm:flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-xs px-3 py-2 rounded-xl shadow-xs transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nova Diligência</span>
            </button>

            {/* Alertas & Notificações Popover */}
            <div className="relative">
              <button
                id="btn-header-notificacoes"
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                title="Notificações e Alertas"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 sm:w-5 sm:h-5 bg-rose-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 sm:w-96 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-amber-400" />
                      <span className="font-semibold text-xs sm:text-sm">Alertas & Prazos</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className="text-slate-400 hover:text-white p-1"
                        title={soundEnabled ? 'Silenciar alertas' : 'Ativar som'}
                      >
                        {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      </button>
                      {unreadCount > 0 && (
                        <button 
                          onClick={handleMarkAllAsRead}
                          className="text-[11px] text-amber-400 hover:underline"
                        >
                          Limpar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {notificacoes.length === 0 ? (
                      <div className="p-6 text-center text-slate-500">
                        Nenhum alerta ou notificação no momento.
                      </div>
                    ) : (
                      notificacoes.map((notif) => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            handleMarkAsRead(notif.id);
                            if (notif.mandadoId) {
                              onOpenMandado(notif.mandadoId);
                              setShowNotifications(false);
                            }
                          }}
                          className={`p-3 hover:bg-slate-50 transition-colors cursor-pointer flex gap-2.5 ${
                            !notif.lida ? 'bg-amber-50/60' : ''
                          }`}
                        >
                          <div className="shrink-0 mt-0.5">
                            {notif.prioridade === 'critica' ? (
                              <div className="w-2 h-2 rounded-full bg-rose-500 mt-1" />
                            ) : notif.prioridade === 'alta' ? (
                              <div className="w-2 h-2 rounded-full bg-amber-500 mt-1" />
                            ) : (
                              <div className="w-2 h-2 rounded-full bg-blue-400 mt-1" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-slate-900 leading-tight">
                              {notif.titulo}
                            </p>
                            <p className="text-slate-600 mt-0.5 line-clamp-2">
                              {notif.mensagem}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Switcher */}
            <div className="relative">
              <button
                id="btn-header-profile"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 p-1 hover:bg-slate-800 rounded-xl text-left transition-colors"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs">
                  {currentUser.nome.split(' ').map(n => n[0]).slice(0, 2).join('')}
                </div>
                <div className="hidden lg:block">
                  <p className="text-xs font-semibold text-slate-200 leading-none">{currentUser.nome}</p>
                  <p className="text-[10px] text-amber-400/90 capitalize mt-0.5">
                    {currentUser.role === 'admin' ? 'Administrador / CEMAN' : currentUser.role === 'oficial' ? 'Oficial de Justiça' : 'Apoio Judiciário'}
                  </p>
                </div>
                <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
              </button>

              {/* Profile dropdown */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-64 sm:w-72 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in">
                  <div className="p-3 bg-slate-900 text-white border-b border-slate-800">
                    <p className="text-[10px] text-slate-400">Usuário Ativo</p>
                    <p className="font-bold text-xs sm:text-sm text-white">{currentUser.nome}</p>
                    <p className="text-[11px] text-amber-300">Matrícula: {currentUser.matricula}</p>
                  </div>

                  <div className="p-2">
                    <p className="text-[10px] font-bold text-slate-500 uppercase px-2 py-1">
                      Alternar Perfil
                    </p>
                    {users.map(u => (
                      <button
                        key={u.id}
                        onClick={() => handleSwitchUser(u)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs text-left transition-colors ${
                          u.id === currentUser.id 
                            ? 'bg-amber-50 text-amber-900 font-bold' 
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div>
                          <p>{u.nome}</p>
                          <p className="text-[10px] text-slate-500 capitalize">{u.role} • {u.matricula}</p>
                        </div>
                        {u.id === currentUser.id && <Check className="w-3.5 h-3.5 text-amber-600" />}
                      </button>
                    ))}
                  </div>

                  {/* Settings and Logout section */}
                  <div className="p-2 border-t border-slate-100 bg-slate-50 space-y-1">
                    {onOpenInstallModal && (
                      <button
                        type="button"
                        id="btn-header-dropdown-install"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenInstallModal();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-700 hover:text-amber-900 hover:bg-amber-50 transition-colors text-left"
                      >
                        <Smartphone className="w-4 h-4 text-amber-600" />
                        <span>Instalar no Celular (PWA)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      id="btn-header-configuracoes"
                      onClick={() => {
                        setShowUserMenu(false);
                        onTabChange('configuracoes');
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-200/70 transition-colors text-left"
                    >
                      <Settings className="w-4 h-4 text-slate-500" />
                      <span>Configurações do Sistema</span>
                    </button>

                    {onLogout && (
                      <button
                        type="button"
                        id="btn-header-logout"
                        onClick={() => {
                          setShowUserMenu(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Sair / Encerrar Sessão</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* Mobile Search Expandable Bar */}
        {showMobileSearch && (
          <div className="md:hidden pb-3 pt-1 animate-in fade-in">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar por processo, mandado, nome..."
                className="w-full bg-slate-800 text-xs text-slate-100 placeholder-slate-400 pl-10 pr-9 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                autoFocus
              />
              {searchQuery && (
                <button 
                  onClick={() => onSearchChange('')} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Sync message banner */}
        {syncMessage && (
          <div className="bg-amber-500 text-slate-950 text-xs px-4 py-1.5 font-medium flex items-center justify-between">
            <span>{syncMessage}</span>
            <button onClick={() => setSyncMessage(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
      </div>
    </header>
  );
};
