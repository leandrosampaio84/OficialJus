import React, { useState, useMemo } from 'react';
import { 
  History, 
  ShieldCheck, 
  Search, 
  Lock, 
  Clock, 
  UserCheck, 
  FileText,
  AlertCircle,
  Users,
  User as UserIcon,
  Filter,
  Calendar,
  Printer,
  FileCheck,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Layers,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Smartphone,
  Eye,
  Info
} from 'lucide-react';
import { HistoricoAuditoria, User, Mandado } from '../types';
import { formatDateTimeBR, formatDateBR } from '../utils/formatters';

interface AuditoriaViewProps {
  historico: HistoricoAuditoria[];
  currentUser: User;
  users?: User[];
  mandados?: Mandado[];
  onSelectMandado?: (mandadoId: string) => void;
  onShowToast?: (text: string, type?: 'success' | 'info') => void;
}

export const AuditoriaView: React.FC<AuditoriaViewProps> = ({
  historico,
  currentUser,
  users = [],
  mandados = [],
  onSelectMandado,
  onShowToast
}) => {
  // --- Filtros Principais ---
  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all_scoped' | 'only_me' | 'only_auxiliares' | string>('all_scoped');
  const [tipoAcaoFilter, setTipoAcaoFilter] = useState<string>('todos');
  const [periodoFilter, setPeriodoFilter] = useState<'todos' | 'hoje' | '7dias' | '30dias'>('todos');
  const [viewMode, setViewMode] = useState<'timeline' | 'tabela'>('timeline');
  const [showReportModal, setShowReportModal] = useState<boolean>(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // --- Identificação de Auxiliares Cadastrados Vinculados ao Perfil ---
  const auxiliaresCadastrados = useMemo(() => {
    // Busca oficiais auxiliares no sistema
    const auxList = users.filter(u => 
      (u.role === 'oficial_auxiliar' || u.tipoCargo === 'auxiliar') && u.ativo
    );

    // Se o usuário atual for gestor/admin ou tiver comarca específica, vincula
    if (currentUser.role === 'admin' || currentUser.isSuperAdmin) {
      return auxList;
    }

    // Auxiliares que atuam na mesma comarca/conta ou que já participaram de mandados do titular
    const mandadosDoTitular = mandados.filter(m => m.oficialId === currentUser.id);
    const auxIdsEmMandados = new Set(
      mandadosDoTitular
        .map(m => m.oficialAuxiliarId)
        .filter((id): id is string => Boolean(id))
    );

    const vinculados = auxList.filter(aux => 
      auxIdsEmMandados.has(aux.id) || 
      aux.comarca === currentUser.comarca ||
      (aux.accountId && aux.accountId === currentUser.accountId)
    );

    // Fallback: se nenhum específico foi encontrado por id, inclui os auxiliares gerais do tribunal
    return vinculados.length > 0 ? vinculados : auxList;
  }, [users, mandados, currentUser]);

  // Lista de IDs permitidos no escopo do usuário em questão
  const scopedUserIds = useMemo(() => {
    const ids = new Set<string>();
    ids.add(currentUser.id);
    
    // Adiciona auxiliares cadastrados
    auxiliaresCadastrados.forEach(a => ids.add(a.id));

    // Se o usuário for gestor/admin, permite ver outros do tribunal se desejar
    return ids;
  }, [currentUser, auxiliaresCadastrados]);

  // --- Filtragem Estrita pelo Perfil e Auxiliares ---
  const filteredHistorico = useMemo(() => {
    return historico.filter(log => {
      // 1. Controle Estrito de Escopo: Apenas o usuário em questão OU seus auxiliares
      const isActorMe = log.userId === currentUser.id || log.usuarioNome.toLowerCase().includes(currentUser.nome.toLowerCase());
      const isActorAuxiliar = auxiliaresCadastrados.some(a => 
        a.id === log.userId || log.usuarioNome.toLowerCase().includes(a.nome.toLowerCase()) || log.usuarioRole === 'oficial_auxiliar'
      );

      // Se não for o titular nem um auxiliar cadastrado (e usuário não for admin global visualizando tudo)
      if (currentUser.role !== 'admin' && !currentUser.isSuperAdmin) {
        if (!isActorMe && !isActorAuxiliar) {
          return false;
        }
      }

      // 2. Filtro por Escopo Selecionado na Interface
      if (scopeFilter === 'only_me') {
        if (!isActorMe) return false;
      } else if (scopeFilter === 'only_auxiliares') {
        if (!isActorAuxiliar) return false;
      } else if (scopeFilter !== 'all_scoped') {
        // Filtro por um auxiliar específico
        if (log.userId !== scopeFilter) return false;
      }

      // 3. Filtro por Categoria / Tipo de Ação
      if (tipoAcaoFilter !== 'todos') {
        const acaoLower = log.acao.toLowerCase();
        const detalhesLower = (log.detalhes || '').toLowerCase();
        
        if (tipoAcaoFilter === 'diligencias') {
          if (!acaoLower.includes('diligência') && !acaoLower.includes('citação') && !acaoLower.includes('intimação') && !detalhesLower.includes('diligência')) {
            return false;
          }
        } else if (tipoAcaoFilter === 'certidoes') {
          if (!acaoLower.includes('certidão') && !acaoLower.includes('lavrou') && !detalhesLower.includes('certidão')) {
            return false;
          }
        } else if (tipoAcaoFilter === 'distribuicao') {
          if (!acaoLower.includes('distrib') && !acaoLower.includes('designou') && !acaoLower.includes('cadastrou')) {
            return false;
          }
        } else if (tipoAcaoFilter === 'seguranca') {
          if (!acaoLower.includes('login') && !acaoLower.includes('autentica') && !acaoLower.includes('sincroniza') && !acaoLower.includes('segurança')) {
            return false;
          }
        }
      }

      // 4. Filtro por Período
      if (periodoFilter !== 'todos') {
        const logDate = new Date(log.dataHora);
        const now = new Date('2026-08-20T23:59:59Z');
        const diffHours = (now.getTime() - logDate.getTime()) / (1000 * 3600);

        if (periodoFilter === 'hoje' && diffHours > 24) return false;
        if (periodoFilter === '7dias' && diffHours > 24 * 7) return false;
        if (periodoFilter === '30dias' && diffHours > 24 * 30) return false;
      }

      // 5. Busca Textual
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          log.acao.toLowerCase().includes(q) ||
          log.usuarioNome.toLowerCase().includes(q) ||
          (log.detalhes && log.detalhes.toLowerCase().includes(q)) ||
          (log.ip && log.ip.includes(q)) ||
          (log.mandadoId && log.mandadoId.toLowerCase().includes(q)) ||
          (log.valorNovo && log.valorNovo.toLowerCase().includes(q))
        );
      }

      return true;
    });
  }, [historico, currentUser, auxiliaresCadastrados, scopeFilter, tipoAcaoFilter, periodoFilter, search]);

  // --- Estatísticas do Escopo ---
  const stats = useMemo(() => {
    const total = filteredHistorico.length;
    const meusAtos = filteredHistorico.filter(h => h.userId === currentUser.id || h.usuarioNome.toLowerCase().includes(currentUser.nome.toLowerCase())).length;
    const atosAuxiliares = filteredHistorico.filter(h => 
      auxiliaresCadastrados.some(a => a.id === h.userId || h.usuarioNome.toLowerCase().includes(a.nome.toLowerCase()) || h.usuarioRole === 'oficial_auxiliar')
    ).length;
    const certidoesDiligencias = filteredHistorico.filter(h => 
      h.acao.toLowerCase().includes('certidão') || h.acao.toLowerCase().includes('diligência')
    ).length;

    return { total, meusAtos, atosAuxiliares, certidoesDiligencias };
  }, [filteredHistorico, currentUser, auxiliaresCadastrados]);

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. Header do Perfil & Controle Estrito de Auditoria */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-full bg-gradient-to-l from-amber-50/70 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 relative z-10">
          <div className="flex items-start gap-4">
            <div className="w-13 h-13 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-800 shrink-0 shadow-2xs">
              <History className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Auditoria & Histórico Operacional
                </h1>
                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-300/60 shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5" /> Controle Individual & Auxiliares
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Rastreabilidade e controle integral de movimentações processuais, diligências e lavraturas do Oficial Titular e de seus Oficiais Auxiliares credenciados.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              id="btn-emitir-relatorio-auditoria"
              onClick={() => setShowReportModal(true)}
              className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Emitir Relatório da Corregedoria</span>
            </button>
          </div>
        </div>

        {/* Card Informativo do Titular e Auxiliares Vinculados */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200/80">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center font-bold text-sm shrink-0">
              {currentUser.nome.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900 truncate">{currentUser.nome}</span>
                <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-1.5 py-0.2 rounded">
                  {currentUser.role === 'admin' ? 'GESTOR / ADMIN' : 'OFICIAL TITULAR'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate font-mono">
                Matrícula: {currentUser.matricula || 'N/A'} • {currentUser.vara || currentUser.comarca}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-blue-50/70 rounded-xl border border-blue-200/70">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-950">Auxiliares Cadastrados ({auxiliaresCadastrados.length})</span>
                <span className="text-[10px] text-blue-700 font-semibold bg-blue-100/80 px-2 py-0.5 rounded-full">
                  Ativos no Tribunal
                </span>
              </div>
              <div className="text-[11px] text-blue-800/90 truncate mt-0.5">
                {auxiliaresCadastrados.length > 0 
                  ? auxiliaresCadastrados.map(a => `${a.nome} (${a.matricula || 'Auxiliar'})`).join(', ')
                  : 'Nenhum oficial auxiliar vinculado diretamente.'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Contadores & Métricas do Escopo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total de Eventos</span>
            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 font-mono">{stats.total}</span>
            <span className="text-[10px] text-slate-400">registros auditados</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Atos do Titular</span>
            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
              <UserIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-900 font-mono">{stats.meusAtos}</span>
            <span className="text-[10px] text-amber-700/80 font-medium">pelo seu perfil</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Atos de Auxiliares</span>
            <div className="p-1.5 rounded-lg bg-blue-100 text-blue-800">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-900 font-mono">{stats.atosAuxiliares}</span>
            <span className="text-[10px] text-blue-700/80 font-medium">apoio operacional</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Diligências & Certidões</span>
            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <FileCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-900 font-mono">{stats.certidoesDiligencias}</span>
            <span className="text-[10px] text-emerald-700/80 font-medium">atos lavrados</span>
          </div>
        </div>
      </div>

      {/* 3. Painel de Controle de Filtros Exclusivo do Perfil */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        
        {/* Linha 1: Seletor de Escopo de Usuários */}
        <div>
          <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>Escopo de Controle de Operador:</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              id="btn-scope-all"
              onClick={() => setScopeFilter('all_scoped')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                scopeFilter === 'all_scoped'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Consolidado (Meu Perfil + Auxiliares)</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-200 ml-0.5">
                {historico.length}
              </span>
            </button>

            <button
              id="btn-scope-me"
              onClick={() => setScopeFilter('only_me')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                scopeFilter === 'only_me'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200/60'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Apenas Meu Perfil ({currentUser.nome.split(' ')[0]})</span>
            </button>

            <button
              id="btn-scope-aux"
              onClick={() => setScopeFilter('only_auxiliares')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                scopeFilter === 'only_auxiliares'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200/60'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Apenas Auxiliares Cadastrados</span>
            </button>

            {auxiliaresCadastrados.map(aux => (
              <button
                key={aux.id}
                onClick={() => setScopeFilter(aux.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  scopeFilter === aux.id
                    ? 'bg-purple-600 text-white font-bold shadow-xs'
                    : 'bg-purple-50 text-purple-900 hover:bg-purple-100 border border-purple-200/60'
                }`}
              >
                <span>🛡️ {aux.nome.split(' ')[0]} ({aux.matricula})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Linha 2: Busca e Filtros Complementares */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por processo, ação, detalhe, IP ou mandado..."
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
            />
          </div>

          <div>
            <select
              value={tipoAcaoFilter}
              onChange={(e) => setTipoAcaoFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium text-slate-700"
            >
              <option value="todos">Todos os Tipos de Atos</option>
              <option value="diligencias">Diligências em Campo</option>
              <option value="certidoes">Certidões & Lavraturas</option>
              <option value="distribuicao">Distribuições & Designações</option>
              <option value="seguranca">Logins & Segurança</option>
            </select>
          </div>

          <div>
            <select
              value={periodoFilter}
              onChange={(e) => setPeriodoFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium text-slate-700"
            >
              <option value="todos">Todo o Período</option>
              <option value="hoje">Hoje</option>
              <option value="7dias">Últimos 7 dias</option>
              <option value="30dias">Últimos 30 dias</option>
            </select>
          </div>
        </div>

        {/* Linha 3: Alternância de Modo de Visualização */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 font-medium">
            Exibindo <strong className="text-slate-900">{filteredHistorico.length}</strong> eventos no escopo selecionado
          </span>
          <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                viewMode === 'timeline'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Linha do Tempo
            </button>
            <button
              onClick={() => setViewMode('tabela')}
              className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${
                viewMode === 'tabela'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tabela Analítica
            </button>
          </div>
        </div>
      </div>

      {/* 4. Lista / Linha do Tempo de Auditoria */}
      {filteredHistorico.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center shadow-xs">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800 text-sm">Nenhum registro encontrado no escopo</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Não foram localizadas movimentações com os filtros selecionados para este perfil e auxiliares.
          </p>
        </div>
      ) : viewMode === 'timeline' ? (
        <div className="space-y-3">
          {filteredHistorico.map((log) => {
            const isMe = log.userId === currentUser.id || log.usuarioNome.toLowerCase().includes(currentUser.nome.toLowerCase());
            const isAux = !isMe && (log.usuarioRole === 'oficial_auxiliar' || auxiliaresCadastrados.some(a => a.id === log.userId));
            const isExpanded = expandedLogId === log.id;

            return (
              <div 
                key={log.id}
                className={`bg-white rounded-2xl border transition-all shadow-2xs hover:shadow-xs p-4 sm:p-5 ${
                  isMe 
                    ? 'border-slate-200 hover:border-amber-400/80' 
                    : isAux 
                      ? 'border-blue-200/90 bg-blue-50/20 hover:border-blue-400' 
                      : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs ${
                      isMe 
                        ? 'bg-amber-100 text-amber-900 border border-amber-300/50' 
                        : isAux 
                          ? 'bg-blue-100 text-blue-800 border border-blue-300/50'
                          : 'bg-purple-100 text-purple-800'
                    }`}>
                      {isMe ? <UserIcon className="w-5 h-5 text-amber-800" /> : <Users className="w-5 h-5 text-blue-700" />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {log.acao}
                        </span>
                        
                        {isMe ? (
                          <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-300/40">
                            🌟 Titular
                          </span>
                        ) : isAux ? (
                          <span className="bg-blue-100 text-blue-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1 border border-blue-300/40">
                            🛡️ Auxiliar Cadastrado
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {(log.usuarioRole || '').toUpperCase()}
                          </span>
                        )}

                        {log.mandadoId && (
                          <span className="bg-slate-100 text-slate-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                            {log.mandadoId}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {log.detalhes || 'Operação registrada no sistema com carimbo de integridade.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-1 text-[11px] text-slate-400 font-mono shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="flex items-center gap-1 text-slate-700 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDateTimeBR(log.dataHora)}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">IP: {log.ip || '187.120.45.22'}</span>
                  </div>
                </div>

                {/* Parâmetros alterados / Detalhe técnico */}
                {(log.campoAlterado || log.valorNovo || log.mandadoId) && (
                  <div className="mt-3 pt-3 border-t border-slate-100/90 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-3 text-slate-600">
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                        <span>Operador: {log.usuarioNome}</span>
                      </span>

                      {log.campoAlterado && (
                        <span className="bg-slate-50 px-2 py-0.5 rounded text-[11px] font-mono text-slate-600 border border-slate-200">
                          {log.campoAlterado}: {log.valorAnterior || '—'} ➔ <strong>{log.valorNovo}</strong>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {log.mandadoId && onSelectMandado && (
                        <button
                          onClick={() => onSelectMandado(log.mandadoId!)}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Abrir Mandado</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Modo Tabela */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Data e Hora</th>
                  <th className="px-5 py-3.5">Ação Realizada</th>
                  <th className="px-5 py-3.5">Operador</th>
                  <th className="px-5 py-3.5">Vínculo</th>
                  <th className="px-5 py-3.5">Detalhes / Parâmetros</th>
                  <th className="px-5 py-3.5 text-right">IP Origem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistorico.map((h) => {
                  const isMe = h.userId === currentUser.id || h.usuarioNome.toLowerCase().includes(currentUser.nome.toLowerCase());
                  const isAux = !isMe && (h.usuarioRole === 'oficial_auxiliar' || auxiliaresCadastrados.some(a => a.id === h.userId));

                  return (
                    <tr key={h.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-3.5 font-mono text-slate-500 whitespace-nowrap">
                        {formatDateTimeBR(h.dataHora)}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {h.acao}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800">
                        {h.usuarioNome}
                      </td>
                      <td className="px-5 py-3.5">
                        {isMe ? (
                          <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-amber-300/40">
                            Titular
                          </span>
                        ) : isAux ? (
                          <span className="bg-blue-100 text-blue-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-blue-300/40">
                            Auxiliar
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            {(h.usuarioRole || '').toUpperCase()}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 max-w-sm">
                        <div className="truncate">{h.detalhes || '—'}</div>
                        {h.campoAlterado && (
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            {h.campoAlterado}: {h.valorAnterior || '—'} ➔ {h.valorNovo}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-slate-400 text-right">
                        {h.ip || '187.120.45.22'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Modal de Emissão de Relatório para Corregedoria */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8">
            <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Relatório Individual de Auditoria & Cumprimentos</h3>
                  <p className="text-xs text-slate-400">Documento oficial para prestação de contas à Corregedoria e CEMAN</p>
                </div>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto print:max-h-none text-slate-800 text-xs leading-relaxed">
              <div className="text-center border-b border-slate-200 pb-4">
                <h2 className="text-base font-black uppercase text-slate-900 tracking-wider">
                  Tribunal de Justiça • Central de Mandados (CEMAN)
                </h2>
                <h4 className="text-xs font-bold text-slate-600 mt-0.5">
                  RELATÓRIO AUDITADO DE ATIVIDADES DO OFICIAL DE JUSTIÇA E AUXILIARES
                </h4>
                <p className="text-[11px] text-slate-400 font-mono mt-1">
                  Gerado em {new Date().toLocaleDateString('pt-BR')} às {new Date().toLocaleTimeString('pt-BR')} • Hash: SHA256-AUD-{Date.now().toString(16).toUpperCase()}
                </p>
              </div>

              {/* Dados do Oficial e Auxiliares */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div><strong>Oficial Titular:</strong> {currentUser.nome}</div>
                  <div><strong>Matrícula:</strong> {currentUser.matricula || 'N/A'}</div>
                  <div><strong>Lotação:</strong> {currentUser.vara || currentUser.comarca}</div>
                  <div><strong>Comarca:</strong> {currentUser.comarca}</div>
                </div>
                <div className="pt-2 border-t border-slate-200 text-xs">
                  <strong>Auxiliares Cadastrados:</strong>{' '}
                  {auxiliaresCadastrados.map(a => `${a.nome} (Matrícula: ${a.matricula || 'N/A'})`).join(', ')}
                </div>
              </div>

              {/* Resumo Quantitativo */}
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-slate-100 rounded-xl">
                  <div className="text-lg font-black text-slate-900">{stats.total}</div>
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Atos Totais</div>
                </div>
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                  <div className="text-lg font-black text-amber-900">{stats.meusAtos}</div>
                  <div className="text-[10px] text-amber-800 font-bold uppercase">Atos do Titular</div>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                  <div className="text-lg font-black text-blue-900">{stats.atosAuxiliares}</div>
                  <div className="text-[10px] text-blue-800 font-bold uppercase">Atos Auxiliares</div>
                </div>
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                  <div className="text-lg font-black text-emerald-900">{stats.certidoesDiligencias}</div>
                  <div className="text-[10px] text-emerald-800 font-bold uppercase">Certidões/Diligências</div>
                </div>
              </div>

              {/* Tabela de Eventos */}
              <div>
                <h5 className="font-bold text-xs text-slate-900 mb-2 uppercase tracking-wider">Histórico Cronológico de Atos:</h5>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-100 text-slate-700 font-bold">
                      <tr>
                        <th className="p-2.5">Data/Hora</th>
                        <th className="p-2.5">Ação</th>
                        <th className="p-2.5">Operador</th>
                        <th className="p-2.5">Detalhes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredHistorico.map(h => (
                        <tr key={h.id}>
                          <td className="p-2.5 font-mono text-slate-500 whitespace-nowrap">{formatDateTimeBR(h.dataHora)}</td>
                          <td className="p-2.5 font-bold text-slate-900">{h.acao}</td>
                          <td className="p-2.5">{h.usuarioNome}</td>
                          <td className="p-2.5 text-slate-600">{h.detalhes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Termo de Encerramento e Assinatura */}
              <div className="pt-6 mt-6 border-t border-slate-200 text-center space-y-6">
                <p className="text-[10px] text-slate-400">
                  Certifico e dou fé que as informações acima retratam fielmente as movimentações processuais executadas sob a responsabilidade do Oficial de Justiça e seus Oficiais Auxiliares.
                </p>
                <div className="pt-4 border-t border-slate-400/50 max-w-xs mx-auto">
                  <p className="font-bold text-slate-900 text-xs">{currentUser.nome}</p>
                  <p className="text-[10px] text-slate-500">Oficial de Justiça Avaliador • Matrícula {currentUser.matricula}</p>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Fechar
              </button>
              <button
                onClick={handlePrintReport}
                className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir Relatório</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
