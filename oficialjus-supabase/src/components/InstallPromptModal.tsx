import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Smartphone, 
  Share, 
  PlusSquare, 
  CheckCircle2, 
  X, 
  ShieldCheck, 
  Sparkles, 
  WifiOff, 
  Compass, 
  FileText 
} from 'lucide-react';

interface InstallPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  deferredPrompt: any;
  onInstalledSuccess?: () => void;
}

export const InstallPromptModal: React.FC<InstallPromptModalProps> = ({
  isOpen,
  onClose,
  deferredPrompt,
  onInstalledSuccess
}) => {
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    // Check if iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    // Check if already installed / standalone
    const isStandaloneMode = 
      window.matchMedia('(display-mode: standalone)').matches || 
      (window.navigator as any).standalone === true;
    setIsStandalone(isStandaloneMode);
  }, []);

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    if (!deferredPrompt) {
      return;
    }

    try {
      setInstalling(true);
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        if (onInstalledSuccess) onInstalledSuccess();
        onClose();
      }
    } catch (err) {
      console.error('Error during native install prompt:', err);
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl text-slate-100 relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Visual Banner */}
        <div className="bg-gradient-to-br from-amber-500/20 via-slate-800 to-slate-900 p-6 pb-5 border-b border-slate-800 text-center relative">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-amber-400/40 p-2.5 shadow-xl flex items-center justify-center">
            <img src="/icon.svg" alt="OficialJus Logo" className="w-full h-full object-contain" />
          </div>
          <h3 className="text-xl font-bold text-slate-100 flex items-center justify-center gap-2">
            <span>Instalar o OficialJus</span>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-400/10 text-amber-300 border border-amber-400/30 rounded-full">
              PWA Móvel
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
            Acesse seus mandados, rotas GPS e certidões como um aplicativo nativo no seu smartphone.
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {/* Status if already installed */}
          {isStandalone ? (
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/50 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-emerald-300">Aplicativo já instalado!</h4>
                <p className="text-xs text-emerald-400/80 mt-0.5">
                  Você já está executando o OficialJus no modo nativo de tela cheia.
                </p>
              </div>
            </div>
          ) : null}

          {/* Key Advantages */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-slate-300 font-medium">Modo Offline no Campo</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-300 font-medium">Rotas & GPS Rápido</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-slate-300 font-medium">Certidões Instantâneas</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
              <span className="text-slate-300 font-medium">100% Seguro e Privado</span>
            </div>
          </div>

          {/* Installation Instructions for Android vs iOS */}
          {isIOS ? (
            <div className="space-y-3 bg-slate-800/40 p-4 rounded-xl border border-slate-700/70">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Smartphone className="w-4 h-4" /> Passo a Passo no iPhone / iPad (iOS Safari):
              </h4>
              <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                <li>
                  No navegador Safari, toque no ícone de <strong className="text-slate-100 font-semibold">Compartilhar</strong> (<Share className="w-3.5 h-3.5 inline text-sky-400" /> barra inferior).
                </li>
                <li>
                  Role as opções para baixo e clique em <strong className="text-slate-100 font-semibold">"Adicionar à Tela de Início"</strong> (<PlusSquare className="w-3.5 h-3.5 inline text-amber-400" />).
                </li>
                <li>
                  Toque em <strong className="text-slate-100 font-semibold">"Adicionar"</strong> no canto superior direito para concluir.
                </li>
              </ol>
            </div>
          ) : deferredPrompt ? (
            <div className="space-y-2">
              <button
                type="button"
                id="btn-confirm-native-install"
                onClick={handleNativeInstall}
                disabled={installing}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm shadow-lg shadow-amber-400/20 transition-all active:scale-98 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{installing ? 'Instalando aplicativo...' : 'Instalar Agora no Celular (1 Clique)'}</span>
              </button>
              <p className="text-[11px] text-center text-slate-400">
                Instalação direta no Android / Chrome / Edge sem ocupar memória da loja de apps.
              </p>
            </div>
          ) : (
            <div className="space-y-3 bg-slate-800/40 p-4 rounded-xl border border-slate-700/70">
              <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-amber-400" /> Como adicionar à tela inicial do seu celular:
              </h4>
              <ul className="text-xs text-slate-300 space-y-2 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                  <span>Abra o menu de opções do seu navegador (três pontinhos <strong className="text-slate-100">⋮</strong> no topo direito).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                  <span>Selecione a opção <strong className="text-slate-100 font-semibold">"Instalar aplicativo"</strong> ou <strong className="text-slate-100 font-semibold">"Adicionar à tela inicial"</strong>.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-amber-400/20 text-amber-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
                  <span>Confirme a instalação para ter o ícone do OficialJus direto no seu smartphone.</span>
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">OficialJus PWA Mobile Ready</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
