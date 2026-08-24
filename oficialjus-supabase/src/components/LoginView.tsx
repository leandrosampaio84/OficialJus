import React, { useState } from 'react';
import { 
  Scale, 
  ShieldCheck, 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  LogIn, 
  AlertCircle, 
  CheckCircle2, 
  Building2,
  FileCheck2,
  Smartphone
} from 'lucide-react';
import { User } from '../types';
import { api, setCurrentUser } from '../services/api';

interface LoginViewProps {
  onLoginSuccess: (user: User) => void;
  onOpenInstallModal?: () => void;
}

export function LoginView({ onLoginSuccess, onOpenInstallModal }: LoginViewProps) {
  const [login, setLogin] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!login.trim()) {
      setErrorMsg('Por favor, informe seu usuário, matrícula ou e-mail.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await api.login({
        login: login.trim(),
        password: password
      });

      if (res && res.user) {
        // If it was authenticated as master login, ensure isSuperAdmin is set
        const finalUser = res.isMasterLogin 
          ? { ...res.user, isSuperAdmin: true } 
          : res.user;

        setCurrentUser(finalUser, res.token);
        onLoginSuccess(finalUser);
      } else {
        throw new Error('Falha na resposta do servidor de autenticação.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Credenciais inválidas. Verifique seu login e senha.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex flex-col justify-between items-center p-4 sm:p-6 lg:p-8 text-slate-100 font-sans selection:bg-amber-400 selection:text-slate-950">
      
      {/* Top Bar / Judicial Banner */}
      <header className="w-full max-w-5xl flex items-center justify-between py-3 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg bg-gradient-to-tr from-amber-600 to-amber-400 text-slate-950 shadow-amber-500/20">
            <Scale className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-extrabold tracking-tight text-white">OficialJus</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                Poder Judiciário
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Sistema Integrado de Cumprimento de Mandados & Diligências em Campo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenInstallModal && (
            <button
              type="button"
              id="btn-login-install-app"
              onClick={onOpenInstallModal}
              className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg border border-amber-500/30 transition-all cursor-pointer shadow-xs"
              title="Instalar OficialJus como aplicativo no celular"
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              <span>Instalar no Celular</span>
            </button>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Ambiente Seguro</span>
            <span className="text-slate-500 font-mono text-[11px]">v2.6.0</span>
          </div>
        </div>
      </header>

      {/* Main Login Box */}
      <main className="w-full max-w-lg my-auto py-6 sm:py-8">
        
        {/* Card Container */}
        <div className="backdrop-blur-xl border rounded-3xl p-6 sm:p-8 shadow-2xl shadow-black/80 relative overflow-hidden bg-slate-900/90 border-slate-800">
          
          {/* Top Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-emerald-500 to-blue-500" />

          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-amber-400 mb-3 shadow-inner">
              <Building2 className="w-7 h-7" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Acesso ao Sistema
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Informe suas credenciais funcionais para autenticar na sua comarca
            </p>
          </div>

          {/* Error Message Box */}
          {errorMsg && (
            <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-rose-300 text-xs animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="flex-1">{errorMsg}</div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Input: Login / Username */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                Usuário / Matrícula / E-mail
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  id="input-login-username"
                  type="text"
                  required
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Informe seu usuário, matrícula ou e-mail"
                  className="w-full bg-slate-950/80 border rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 outline-hidden transition-all font-medium border-slate-700 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                />
              </div>
            </div>

            {/* Input: Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Senha de Acesso
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="input-login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha de acesso"
                  className="w-full bg-slate-950/80 border rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder:text-slate-500 outline-hidden transition-all font-medium border-slate-700 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-slate-400" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              id="btn-login-submit"
              type="submit"
              disabled={loading}
              className="w-full mt-3 font-black text-sm py-3.5 px-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-amber-500/20 active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Autenticando OficialJus...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 stroke-[2.5]" />
                  <span>Acessar Sistema OficialJus</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center justify-around text-[11px] text-slate-400">
            <div className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>ICP-Brasil</span>
            </div>
            <span className="text-slate-700">•</span>
            <div className="flex items-center gap-1">
              <FileCheck2 className="w-3.5 h-3.5 text-blue-400" />
              <span>Fé Pública</span>
            </div>
            <span className="text-slate-700">•</span>
            <div className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>LGPD Judiciária</span>
            </div>
          </div>

        </div>

      </main>

      {/* Page Footer */}
      <footer className="w-full max-w-5xl py-3 border-t border-slate-800/80 text-center text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p>Direitos reservados a Leandro Sampaio solutions</p>
        <p className="font-mono text-[11px] text-slate-400">
          OficialJus • Terminal Seguro de Diligências Judiciais
        </p>
      </footer>

    </div>
  );
}
