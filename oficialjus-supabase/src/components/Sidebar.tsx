import React from 'react';
import { 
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
  ChevronRight,
  Settings,
  Users,
  Building2,
  KeyRound
} from 'lucide-react';
import { User } from '../types';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  currentUser: User;
  unreadCount?: number;
  urgentCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  currentUser,
  unreadCount = 0,
  urgentCount = 0
}) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: urgentCount > 0 ? `${urgentCount} urgentes` : undefined, badgeColor: 'bg-rose-500' },
    ...(currentUser.isSuperAdmin ? [
      { id: 'saas_master', label: 'Gestão SaaS & Contas', icon: Building2, badge: 'Master', badgeColor: 'bg-amber-400 text-slate-950 font-black' }
    ] : []),
    { id: 'campo', label: 'Modo Campo & Rota GPS', icon: MapPin, highlight: true },
    { id: 'mandados', label: 'Todos os Mandados', icon: FileText },
    { id: 'oficiais', label: 'Oficiais de Justiça (CEMAN)', icon: Users, badge: currentUser.role === 'admin' ? 'Gestão' : undefined, badgeColor: 'bg-amber-500' },
    { id: 'diligencias', label: 'Diligências em Campo', icon: MapPin },
    { id: 'certidoes', label: 'Certidões Oficiais', icon: FileCheck2 },
    { id: 'cartas-precatorias', label: 'Cartas Precatórias', icon: Send },
    { id: 'calendario', label: 'Calendário & Prazos', icon: Calendar },
    { id: 'audiencias', label: 'Audiências', icon: Gavel },
    { id: 'relatorios', label: 'Relatórios & Métricas', icon: BarChart3 },
    { id: 'historico', label: 'Auditoria & Histórico', icon: History },
    { id: 'configuracoes', label: 'Configurações & Painel', icon: Settings }
  ];

  return (
    <aside className="hidden md:flex w-64 bg-slate-900 border-r border-slate-800 flex-col shrink-0 text-slate-300">
      
      {/* Officer info strip */}
      <div className="p-4 border-b border-slate-800/80 bg-slate-950/40">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-sm">
            OJ
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{currentUser.nome}</p>
            <p className="text-[11px] text-amber-400 truncate">Matrícula: {currentUser.matricula}</p>
            <p className="text-[10px] text-slate-400 truncate">{currentUser.comarca}</p>
          </div>
        </div>
      </div>

      {/* Navigation items */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 py-1.5">
          Módulos do Sistema
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`sidebar-nav-${item.id}`}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                isActive
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              
              <div className="flex items-center gap-1">
                {item.badge && (
                  <span className={`text-[10px] text-white px-1.5 py-0.5 rounded-full font-bold ${item.badgeColor || 'bg-slate-700'}`}>
                    {item.badge}
                  </span>
                )}
                <ChevronRight className={`w-3.5 h-3.5 ${isActive ? 'text-slate-950' : 'text-slate-600'}`} />
              </div>
            </button>
          );
        })}
      </nav>

      {/* Security & LGPD footer badge */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60 text-[11px] text-slate-400">
        <div className="flex items-center gap-2 text-slate-300 mb-1 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Ambiente Seguro & LGPD</span>
        </div>
        <p className="text-[10px] text-slate-400 leading-tight">
          Criptografia de ponta a ponta e rastreabilidade total de movimentações.
        </p>
      </div>
    </aside>
  );
};

