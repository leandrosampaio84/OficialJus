import React from 'react';
import { 
  X, 
  LayoutDashboard, 
  FileText, 
  MapPin, 
  FileCheck2, 
  Send, 
  Calendar, 
  Gavel, 
  BarChart3, 
  History, 
  ShieldCheck, 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  UserCheck, 
  Compass, 
  PhoneCall, 
  ChevronRight,
  LogOut,
  Settings,
  Download,
  Smartphone,
  Users
} from 'lucide-react';
import { User } from '../types';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  currentUser: User;
  users: User[];
  onSwitchUser: (user: User) => void;
  isOnline: boolean;
  onSync: () => void;
  syncing: boolean;
  urgentCount?: number;
  onLogout?: () => void;
  onOpenInstallModal?: () => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  currentUser,
  users,
  onSwitchUser,
  isOnline,
  onSync,
  syncing,
  urgentCount = 0,
  onLogout,
  onOpenInstallModal
}) => {
  if (!isOpen) return null;

  const menuItems = [
    { id: 'dashboard', label: 'Painel Geral', icon: LayoutDashboard },
    { id: 'campo', label: 'Modo Campo & Roteiro GPS', icon: Compass, highlight: true },
    { id: 'mandados', label: 'Todos os Mandados', icon: FileText, badge: urgentCount > 0 ? `${urgentCount} urgentes` : undefined, badgeColor: 'bg-rose-500' },
    { id: 'oficiais', label: 'Oficiais de Justiça (CEMAN)', icon: Users, badge: currentUser.role === 'admin' ? 'Gestão' : undefined, badgeColor: 'bg-amber-500' },
    { id: 'diligencias', label: 'Diligências em Campo', icon: MapPin },
    { id: 'certidoes', label: 'Certidões Oficiais (Fé Pública)', icon: FileCheck2 },
    { id: 'cartas-precatorias', label: 'Cartas Precatórias', icon: Send },
    { id: 'calendario', label: 'Calendário & Prazos', icon: Calendar },
    { id: 'audiencias', label: 'Pauta de Audiências (Art. 334)', icon: Gavel },
    { id: 'relatorios', label: 'Relatórios & Produtividade', icon: BarChart3 },
    { id: 'historico', label: 'Auditoria & Logs LGPD', icon: History },
    { id: 'configuracoes', label: 'Configurações & Painel', icon: Settings }
  ];

  return (
    <div className="md:hidden fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div 
        onClick={onClose} 
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200" 
      />

      {/* Drawer content */}
      <div className="relative w-4/5 max-w-xs bg-slate-900 text-white h-full flex flex-col shadow-2xl z-10 animate-in slide-in-from-left duration-300">
        
        {/* Drawer Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-black flex items-center justify-center text-xs shadow-sm">
              OJ
            </div>
            <div>
              <span className="font-bold text-sm text-white leading-none block">OficialJus Mobile</span>
              <span className="text-[10px] text-amber-400 font-mono">TJSP • CEMAN</span>
            </div>
          </div>
          <button 
            onClick={onClose}
            aria-label="Fechar menu"
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-3.5 bg-slate-800/60 border-b border-slate-800">
          <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Oficial em Exercício</p>
          <p className="text-xs font-bold text-white mt-0.5 truncate">{currentUser.nome}</p>
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-amber-400 font-mono">Matrícula: {currentUser.matricula}</span>
            <span className="text-slate-400 capitalize">{currentUser.role}</span>
          </div>

          {/* Sync & Connectivity Status */}
          <div className="mt-2.5 pt-2.5 border-t border-slate-700/60 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-slate-300 text-[11px]">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-300 text-[11px]">Modo Offline</span>
                </>
              )}
            </div>
            <button
              onClick={onSync}
              disabled={syncing}
              className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 hover:text-amber-300 bg-slate-900/80 px-2 py-1 rounded-md border border-slate-700"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sincronizar</span>
            </button>
          </div>
        </div>

        {/* Navigation links */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          
          {/* PWA Install Button on Smartphone */}
          {onOpenInstallModal && (
            <button
              type="button"
              id="btn-drawer-install-app"
              onClick={() => {
                onClose();
                onOpenInstallModal();
              }}
              className="w-full mb-3 flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 transition-all text-xs font-bold shadow-sm"
            >
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-400 text-slate-950">
                  <Smartphone className="w-3.5 h-3.5" />
                </div>
                <div className="text-left">
                  <span className="block leading-tight text-white font-bold">Instalar no Celular</span>
                  <span className="block text-[10px] text-amber-300/80 font-normal">App nativo & modo offline</span>
                </div>
              </div>
              <Download className="w-4 h-4 text-amber-400" />
            </button>
          )}

          <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-1">
            Navegação Principal
          </p>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                    : item.highlight
                      ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900/50'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : item.highlight ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>

                <div className="flex items-center gap-1">
                  {item.badge && (
                    <span className={`text-[10px] text-white px-1.5 py-0.2 rounded-full font-bold ${item.badgeColor || 'bg-slate-700'}`}>
                      {item.badge}
                    </span>
                  )}
                  <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-slate-600'}`} />
                </div>
              </button>
            );
          })}

          {/* Switch profile section */}
          <div className="mt-4 pt-3 border-t border-slate-800">
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-2 py-1">
              Trocar Perfil / Usuário
            </p>
            <div className="space-y-1 mt-1">
              {users.map(u => (
                <button
                  key={u.id}
                  onClick={() => {
                    onSwitchUser(u);
                    onClose();
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg text-[11px] transition-colors ${
                    u.id === currentUser.id 
                      ? 'bg-slate-800 text-amber-400 font-bold border border-slate-700' 
                      : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
                  }`}
                >
                  <p className="truncate">{u.nome}</p>
                  <p className="text-[9px] text-slate-500">{(u.role || '').toUpperCase()} • {u.matricula}</p>
                </button>
              ))}
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="w-full mt-3 flex items-center justify-center gap-2 p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-400 text-xs font-bold hover:bg-rose-900/50 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Encerrar Sessão (Sair)</span>
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-[10px] text-slate-500 flex items-center justify-between">
          <div className="flex items-center gap-1 text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>LGPD / Provimento CGJ</span>
          </div>
          <span>v2.4.0 Mobile</span>
        </div>

      </div>
    </div>
  );
};
