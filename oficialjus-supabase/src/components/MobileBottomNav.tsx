import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  PlusCircle, 
  Compass, 
  Menu
} from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onOpenNovaDiligencia: () => void;
  onOpenMenu: () => void;
  urgentCount?: number;
  isFieldMode?: boolean;
  onToggleFieldMode?: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onTabChange,
  onOpenNovaDiligencia,
  onOpenMenu,
  urgentCount = 0,
  isFieldMode = false,
  onToggleFieldMode
}) => {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 text-white shadow-2xl px-2 py-1.5 safe-area-bottom">
      <div className="flex items-center justify-around">
        
        {/* 1. Início / Dashboard */}
        <button
          id="mobile-nav-dashboard"
          onClick={() => onTabChange('dashboard')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] min-h-[44px] transition-all ${
            activeTab === 'dashboard'
              ? 'text-amber-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">Início</span>
        </button>

        {/* 2. Mandados */}
        <button
          id="mobile-nav-mandados"
          onClick={() => onTabChange('mandados')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] min-h-[44px] relative transition-all ${
            activeTab === 'mandados'
              ? 'text-amber-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="relative">
            <FileText className="w-5 h-5 mb-0.5" />
            {urgentCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-rose-500 text-white text-[9px] font-bold px-1 rounded-full animate-pulse">
                {urgentCount}
              </span>
            )}
          </div>
          <span className="text-[10px] tracking-tight">Mandados</span>
        </button>

        {/* 3. Destaque Central: + Diligência (Quick Field Action) */}
        <div className="relative -top-3">
          <button
            id="mobile-nav-nova-diligencia"
            onClick={onOpenNovaDiligencia}
            aria-label="Registrar Nova Diligência em Campo"
            className="w-13 h-13 rounded-full bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 text-white flex flex-col items-center justify-center shadow-lg shadow-emerald-600/40 border-2 border-slate-900 active:scale-95 transition-transform"
          >
            <PlusCircle className="w-6 h-6" />
            <span className="text-[8px] font-bold mt-0.5 leading-none">ATO</span>
          </button>
        </div>

        {/* 4. Modo Campo / Roteiro */}
        <button
          id="mobile-nav-campo"
          onClick={() => onTabChange('campo')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] min-h-[44px] transition-all ${
            activeTab === 'campo'
              ? 'text-amber-400 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Compass className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">Rua & GPS</span>
        </button>

        {/* 5. Menu Mais (Drawer) */}
        <button
          id="mobile-nav-menu"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] min-h-[44px] text-slate-400 hover:text-slate-200 transition-all"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight">Mais</span>
        </button>

      </div>
    </div>
  );
};
