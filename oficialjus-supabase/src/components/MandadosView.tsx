import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Search, 
  Filter, 
  Plus, 
  MapPin, 
  Calendar, 
  UserCheck, 
  Clock, 
  AlertCircle, 
  LayoutGrid, 
  List, 
  ChevronRight, 
  CheckCircle2, 
  XCircle, 
  Send,
  Building,
  Scale,
  X,
  Trash2,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
  ArrowUpDown
} from 'lucide-react';
import { Mandado, User, TipoMandado, PrioridadeMandado, StatusMandado } from '../types';
import { formatDateBR, getTipoMandadoLabel, getPrioridadeBadge, getPrazoBadge, getStatusMandadoBadge } from '../utils/formatters';
import { ConfirmDeleteMandadoModal } from './ConfirmDeleteMandadoModal';

interface MandadosViewProps {
  mandados: Mandado[];
  users: User[];
  currentUser: User;
  onOpenMandado: (id: string) => void;
  onOpenNovoMandadoModal: () => void;
  onDistribuirMandado: (mandado: Mandado) => void;
  onDeleteMandado?: (mandado: Mandado) => Promise<void> | void;
  initialFilter?: string;
}

export const MandadosView: React.FC<MandadosViewProps> = ({
  mandados,
  users,
  currentUser,
  onOpenMandado,
  onOpenNovoMandadoModal,
  onDistribuirMandado,
  onDeleteMandado,
  initialFilter
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(initialFilter || 'todos');
  const [tipoFilter, setTipoFilter] = useState<string>('todos');
  const [oficialFilter, setOficialFilter] = useState<string>('todos');
  const [prioridadeFilter, setPrioridadeFilter] = useState<string>('todas');
  const [prazoFilter, setPrazoFilter] = useState<string>('todos');
  const [varaFilter, setVaraFilter] = useState<string>('todas');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Deletion modal state
  const [mandadoParaExcluir, setMandadoParaExcluir] = useState<Mandado | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // List of unique varas for filter
  const varasList = useMemo(() => {
    const set = new Set<string>();
    mandados.forEach(m => {
      if (m.vara) set.add(m.vara);
    });
    return Array.from(set).sort();
  }, [mandados]);

  // KPI Calculations
  const totalMandados = mandados.length;
  const pendentesCount = mandados.filter(m => ['recebido', 'distribuido', 'em_diligencia'].includes(m.status)).length;
  const urgentesCount = mandados.filter(m => m.statusPrazo === 'urgente' && m.status !== 'cumprido').length;
  const vencidosCount = mandados.filter(m => m.statusPrazo === 'vencido' && m.status !== 'cumprido').length;
  const cumpridosCount = mandados.filter(m => m.status === 'cumprido').length;

  // Filter mandados
  const filteredMandados = useMemo(() => {
    return mandados.filter(m => {
      // Text search
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesText = 
          m.numeroMandado.toLowerCase().includes(q) ||
          m.numeroProcesso.toLowerCase().includes(q) ||
          m.vara.toLowerCase().includes(q) ||
          m.comarca.toLowerCase().includes(q) ||
          (m.oficialNome && m.oficialNome.toLowerCase().includes(q)) ||
          m.destinatarios.some(d => 
            d.nome.toLowerCase().includes(q) ||
            (d.cpfCnpj && d.cpfCnpj.includes(q)) ||
            d.logradouro.toLowerCase().includes(q) ||
            d.bairro.toLowerCase().includes(q) ||
            d.municipio.toLowerCase().includes(q)
          );
        if (!matchesText) return false;
      }

      // Status
      if (statusFilter !== 'todos') {
        if (statusFilter === 'pendentes') {
          if (!['recebido', 'distribuido', 'em_diligencia'].includes(m.status)) return false;
        } else if (statusFilter === 'urgente') {
          if (m.statusPrazo !== 'urgente' || m.status === 'cumprido') return false;
        } else if (statusFilter === 'vencido') {
          if (m.statusPrazo !== 'vencido' || m.status === 'cumprido') return false;
        } else {
          if (m.status !== statusFilter) return false;
        }
      }

      // Tipo
      if (tipoFilter !== 'todos' && m.tipo !== tipoFilter) {
        return false;
      }

      // Oficial
      if (oficialFilter !== 'todos') {
        if (oficialFilter === 'sem_oficial' && m.oficialId) return false;
        if (oficialFilter !== 'sem_oficial' && m.oficialId !== oficialFilter) return false;
      }

      // Prioridade
      if (prioridadeFilter !== 'todas' && m.prioridade !== prioridadeFilter) {
        return false;
      }

      // Prazo
      if (prazoFilter !== 'todos' && m.statusPrazo !== prazoFilter) {
        return false;
      }

      // Vara
      if (varaFilter !== 'todas' && m.vara !== varaFilter) {
        return false;
      }

      return true;
    });
  }, [mandados, search, statusFilter, tipoFilter, oficialFilter, prioridadeFilter, prazoFilter, varaFilter]);

  const oficiaisList = users.filter(u => u.role === 'oficial');

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('todos');
    setTipoFilter('todos');
    setOficialFilter('todos');
    setPrioridadeFilter('todas');
    setPrazoFilter('todos');
    setVaraFilter('todas');
  };

  const handleOpenDelete = (e: React.MouseEvent, mandado: Mandado) => {
    e.stopPropagation();
    setMandadoParaExcluir(mandado);
    setShowDeleteModal(true);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Todos os Mandados</h1>
            <span className="bg-amber-100 text-amber-900 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-300">
              {filteredMandados.length} {filteredMandados.length === 1 ? 'mandado' : 'mandados'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Central de consulta unificada, gestão de prazos, distribuição e exclusão de mandados judiciais
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
          {/* View mode toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'cards' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Visualização em Cartões"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Visualização em Tabela"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* + Novo Mandado */}
          <button
            id="btn-cadastrar-novo-mandado"
            onClick={onOpenNovoMandadoModal}
            className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Mandado</span>
          </button>
        </div>
      </div>

      {/* KPI Quick Filter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <button
          onClick={() => setStatusFilter('todos')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            statusFilter === 'todos'
              ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
          }`}
        >
          <span className="text-[11px] block font-medium opacity-80">Total Geral</span>
          <span className="text-xl font-bold font-mono">{totalMandados}</span>
        </button>

        <button
          onClick={() => setStatusFilter('pendentes')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            statusFilter === 'pendentes'
              ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:border-blue-200'
          }`}
        >
          <span className="text-[11px] block font-medium opacity-80">Em Andamento</span>
          <span className="text-xl font-bold font-mono text-blue-600 group-hover:text-blue-700">{pendentesCount}</span>
        </button>

        <button
          onClick={() => setStatusFilter('urgente')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            statusFilter === 'urgente'
              ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300'
          }`}
        >
          <span className="text-[11px] block font-medium opacity-80">🟠 Urgentes</span>
          <span className="text-xl font-bold font-mono text-amber-600">{urgentesCount}</span>
        </button>

        <button
          onClick={() => setStatusFilter('vencido')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            statusFilter === 'vencido'
              ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:border-rose-200'
          }`}
        >
          <span className="text-[11px] block font-medium opacity-80">🔴 Vencidos</span>
          <span className="text-xl font-bold font-mono text-rose-600">{vencidosCount}</span>
        </button>

        <button
          onClick={() => setStatusFilter('cumprido')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            statusFilter === 'cumprido'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-200'
          }`}
        >
          <span className="text-[11px] block font-medium opacity-80">🟢 Cumpridos</span>
          <span className="text-xl font-bold font-mono text-emerald-600">{cumpridosCount}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Text search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="input-busca-mandados"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por Processo, Mandado, Destinatário, CPF, Bairro, Vara ou Oficial..."
              className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/50 transition-all"
            />
            {search && (
              <button 
                onClick={() => setSearch('')} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                title="Limpar busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Status Quick Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="todos">Todos os Status</option>
              <option value="pendentes">Pendentes (Recebido/Distribuído)</option>
              <option value="recebido">Recebido na CEMAN</option>
              <option value="distribuido">Distribuído ao Oficial</option>
              <option value="em_diligencia">Em Diligência</option>
              <option value="cumprido">Cumprido (Positivo)</option>
              <option value="negativo">Negativo (Não cumprido)</option>
              <option value="urgente">🟠 Urgentes (Vencendo)</option>
              <option value="vencido">🔴 Prazos Vencidos</option>
              <option value="devolvido">Devolvidos</option>
            </select>

            <select
              value={tipoFilter}
              onChange={(e) => setTipoFilter(e.target.value)}
              className="bg-slate-50 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="todos">Todos os Tipos</option>
              <option value="citacao">Citação</option>
              <option value="intimacao">Intimação</option>
              <option value="notificacao">Notificação</option>
              <option value="penhora">Penhora / Avaliação</option>
              <option value="busca_apreensao">Busca e Apreensão</option>
              <option value="constatacao">Constatação</option>
              <option value="despejo">Despejo</option>
              <option value="prisao">Prisão</option>
              <option value="carta_precatoria">Carta Precatória</option>
            </select>

            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                showAdvancedFilters 
                  ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold' 
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filtros Avançados</span>
            </button>

            {(search || statusFilter !== 'todos' || tipoFilter !== 'todos' || oficialFilter !== 'todos' || prioridadeFilter !== 'todas' || prazoFilter !== 'todos' || varaFilter !== 'todas') && (
              <button
                onClick={handleClearFilters}
                className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-3 py-2.5 rounded-xl border border-rose-200 transition-colors"
                title="Limpar todos os filtros"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Limpar</span>
              </button>
            )}
          </div>

        </div>

        {/* Advanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-3 animate-in fade-in">
            
            {/* Oficial */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Oficial de Justiça</label>
              <select
                value={oficialFilter}
                onChange={(e) => setOficialFilter(e.target.value)}
                className="w-full bg-slate-50 text-xs border border-slate-200 rounded-lg p-2 focus:outline-none"
              >
                <option value="todos">Todos os Oficiais</option>
                <option value="sem_oficial">Sem Oficial Atribuído</option>
                {oficiaisList.map(o => (
                  <option key={o.id} value={o.id}>{o.nome} ({o.matricula})</option>
                ))}
              </select>
            </div>

            {/* Prioridade */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Prioridade</label>
              <select
                value={prioridadeFilter}
                onChange={(e) => setPrioridadeFilter(e.target.value)}
                className="w-full bg-slate-50 text-xs border border-slate-200 rounded-lg p-2 focus:outline-none"
              >
                <option value="todas">Todas as Prioridades</option>
                <option value="urgente">🚨 Urgente (Plantão / Liminar)</option>
                <option value="alta">Alta</option>
                <option value="media">Média (Padrão)</option>
                <option value="baixa">Baixa</option>
              </select>
            </div>

            {/* Prazo */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Situação do Prazo</label>
              <select
                value={prazoFilter}
                onChange={(e) => setPrazoFilter(e.target.value)}
                className="w-full bg-slate-50 text-xs border border-slate-200 rounded-lg p-2 focus:outline-none"
              >
                <option value="todos">Todos os Prazos</option>
                <option value="normal">No Prazo (Normal)</option>
                <option value="urgente">🟠 Vencendo em Breve (&lt; 3 dias)</option>
                <option value="vencido">🔴 Prazo Vencido</option>
              </select>
            </div>

            {/* Vara / Juízo */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Vara / Unidade Judiciária</label>
              <select
                value={varaFilter}
                onChange={(e) => setVaraFilter(e.target.value)}
                className="w-full bg-slate-50 text-xs border border-slate-200 rounded-lg p-2 focus:outline-none"
              >
                <option value="todas">Todas as Varas</option>
                {varasList.map(v => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

          </div>
        )}
      </div>

      {/* Mandados List: Cards View */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMandados.length === 0 ? (
            <div className="col-span-full bg-white p-12 text-center rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <FileText className="w-12 h-12 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-700 text-sm">Nenhum mandado encontrado com os filtros selecionados.</p>
              <p className="text-xs text-slate-400">Tente ajustar a busca ou limpar os filtros para ver todos os mandados.</p>
              <button
                onClick={handleClearFilters}
                className="px-4 py-2 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-xl border border-amber-200 transition-colors"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            filteredMandados.map((m) => {
              const statusBadge = getStatusMandadoBadge(m.status);
              const prioBadge = getPrioridadeBadge(m.prioridade);
              const prazoBadge = getPrazoBadge(m.statusPrazo, m.diasRestantes);
              const destPrincipal = m.destinatarios[0];

              return (
                <div
                  key={m.id}
                  id={`card-mandado-${m.id}`}
                  onClick={() => onOpenMandado(m.id)}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-amber-400 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between cursor-pointer group relative"
                >
                  <div className="space-y-3">
                    
                    {/* Card Top: Badges & Direct Delete button */}
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 font-mono tracking-tight">
                        {m.numeroMandado}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}>
                          {statusBadge.label}
                        </span>
                        
                        {/* Excluir Mandado button */}
                        <button
                          type="button"
                          id={`btn-excluir-card-${m.id}`}
                          onClick={(e) => handleOpenDelete(e, m)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Excluir Mandado"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Process info & Type */}
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          {getTipoMandadoLabel(m.tipo, m.customTipo)}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${prioBadge.bg} ${prioBadge.text}`}>
                          {prioBadge.label}
                        </span>
                        {m.segredoJustica && (
                          <span className="text-[10px] bg-purple-100 text-purple-800 font-bold px-1.5 py-0.5 rounded">
                            Segredo
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-700 mt-1.5 font-mono">
                        Proc: {m.numeroProcesso}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {m.vara} • {m.comarca} ({m.tribunal})
                      </p>
                    </div>

                    {/* Recipient */}
                    <div className="bg-slate-50 p-2.5 rounded-xl text-xs space-y-1">
                      <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        {destPrincipal?.nome || 'Destinatário não informado'}
                      </p>
                      {destPrincipal && (
                        <p className="text-[11px] text-slate-500 flex items-start gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                          <span className="truncate">
                            {destPrincipal.logradouro}, {destPrincipal.numero} - {destPrincipal.bairro}, {destPrincipal.municipio}/{destPrincipal.uf}
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Officer & Deadline status */}
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between text-slate-600 text-[11px]">
                        <span className="flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                          {m.oficialNome ? m.oficialNome : <em className="text-amber-600 font-medium">Aguardando Oficial</em>}
                        </span>
                        <span>{m.diligencias?.length || 0} diligência(s)</span>
                      </div>

                      <div className={`p-2 rounded-lg text-xs font-semibold flex items-center justify-between ${prazoBadge.bg} ${prazoBadge.text}`}>
                        <span className="flex items-center gap-1">
                          <span>{prazoBadge.icon}</span> {prazoBadge.label}
                        </span>
                        <span className="text-[10px] font-normal text-slate-500">Limite: {formatDateBR(m.dataLimite)}</span>
                      </div>
                    </div>

                  </div>

                  {/* Card Actions */}
                  <div className="border-t border-slate-100 pt-3 mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      Recebido em {formatDateBR(m.dataRecebimento)}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {(!m.oficialId || currentUser.role === 'admin') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDistribuirMandado(m);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                        >
                          Distribuir
                        </button>
                      )}
                      <span className="text-xs font-bold text-amber-600 group-hover:translate-x-1 transition-transform flex items-center">
                        Abrir <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Mandados List: Table View */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-900 text-white uppercase text-[10px] font-semibold tracking-wider">
              <tr>
                <th className="px-4 py-3">Mandado / Processo</th>
                <th className="px-4 py-3">Tipo & Vara</th>
                <th className="px-4 py-3">Destinatário & Endereço</th>
                <th className="px-4 py-3">Oficial</th>
                <th className="px-4 py-3">Prazo Limite</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMandados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">
                    Nenhum mandado encontrado para os critérios pesquisados.
                  </td>
                </tr>
              ) : (
                filteredMandados.map((m) => {
                  const statusBadge = getStatusMandadoBadge(m.status);
                  const prazoBadge = getPrazoBadge(m.statusPrazo, m.diasRestantes);
                  const destPrincipal = m.destinatarios[0];

                  return (
                    <tr 
                      key={m.id} 
                      id={`row-mandado-${m.id}`}
                      onClick={() => onOpenMandado(m.id)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900 font-mono">{m.numeroMandado}</p>
                        <p className="text-[11px] text-slate-500 font-mono">Proc: {m.numeroProcesso}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px]">
                          {getTipoMandadoLabel(m.tipo, m.customTipo)}
                        </span>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-xs">{m.vara}</p>
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-semibold text-slate-800">{destPrincipal?.nome || 'N/I'}</p>
                        <p className="text-[11px] text-slate-500 truncate">{destPrincipal?.bairro}, {destPrincipal?.municipio}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{m.oficialNome || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${prazoBadge.bg} ${prazoBadge.text}`}>
                          {prazoBadge.icon} {formatDateBR(m.dataLimite)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}>
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenMandado(m.id);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg"
                          >
                            Visualizar
                          </button>
                          
                          {/* Excluir Mandado button in table */}
                          <button
                            type="button"
                            id={`btn-excluir-row-${m.id}`}
                            onClick={(e) => handleOpenDelete(e, m)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Excluir Mandado"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirmation Modal for deletion */}
      <ConfirmDeleteMandadoModal
        mandado={mandadoParaExcluir}
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setMandadoParaExcluir(null);
        }}
        onConfirmDelete={async (mandado) => {
          if (onDeleteMandado) {
            await onDeleteMandado(mandado);
          }
        }}
      />

    </div>
  );
};
