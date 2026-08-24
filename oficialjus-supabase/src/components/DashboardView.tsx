import React from 'react';
import { 
  FileText, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  AlertOctagon, 
  Send, 
  Gavel, 
  TrendingUp, 
  Calendar, 
  ArrowUpRight, 
  MapPin, 
  PlusCircle, 
  ShieldAlert,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { Mandado, RelatorioMetricas, Audiencia, CartaPrecatoria, User } from '../types';
import { formatDateBR, getTipoMandadoLabel, getPrioridadeBadge, getPrazoBadge } from '../utils/formatters';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';

interface DashboardViewProps {
  mandados: Mandado[];
  metricas: RelatorioMetricas | null;
  audiencias: Audiencia[];
  cartas: CartaPrecatoria[];
  currentUser: User;
  onOpenMandado: (id: string) => void;
  onOpenNovaDiligencia: () => void;
  onNavigateTab: (tab: string, filter?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  mandados,
  metricas,
  audiencias,
  cartas,
  currentUser,
  onOpenMandado,
  onOpenNovaDiligencia,
  onNavigateTab
}) => {
  // Compute categorized attention items
  const vencidos = mandados.filter(m => m.statusPrazo === 'vencido' && m.status !== 'cumprido');
  const vencendoEmBreve = mandados.filter(m => m.statusPrazo === 'urgente' && m.status !== 'cumprido');
  const pendentesDiligencia = mandados.filter(m => ['recebido', 'distribuido', 'em_diligencia'].includes(m.status));
  const cumpridos = mandados.filter(m => m.status === 'cumprido');
  const audienciasProximas = audiencias.filter(a => a.status === 'agendada');

  // Chart data
  const pieData = [
    { name: 'Positivas (Cumpridas)', value: metricas?.totalCumpridos || 0, color: '#10b981' },
    { name: 'Negativas (Devolvidas)', value: metricas?.totalNegativos || 0, color: '#f43f5e' },
    { name: 'Pendentes / Em campo', value: metricas?.totalPendentes || 0, color: '#f59e0b' }
  ];

  const barData = (metricas?.mandadosPorTipo || []).slice(0, 6).map(item => ({
    name: getTipoMandadoLabel(item.tipo as any),
    quantidade: item.count
  }));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Welcome Banner & Quick Action */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 text-white border border-slate-800 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Olá, {currentUser.nome}
            </h1>
            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs px-2.5 py-0.5 rounded-full font-medium">
              {currentUser.role === 'admin' ? 'Painel Geral da CEMAN' : 'Central do Oficial'}
            </span>
          </div>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Acompanhe o cumprimento das ordens judiciais, monitore os prazos processuais e registre diligências em campo com segurança jurídica.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={() => onNavigateTab('campo')}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-amber-300 text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl border border-amber-500/30 transition-all"
          >
            <MapPin className="w-4 h-4 text-amber-400" />
            <span>Modo Campo GPS</span>
          </button>

          <button
            id="btn-dashboard-nova-diligencia"
            onClick={onOpenNovaDiligencia}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Nova Diligência</span>
          </button>
        </div>
      </div>

      {/* 1. Summary Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
        
        {/* Recebidos */}
        <div 
          onClick={() => onNavigateTab('mandados', 'todos')}
          className="bg-white p-4 rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Recebidos</span>
            <FileText className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{metricas?.totalMandados ?? mandados.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Geral cadastrado</p>
        </div>

        {/* Pendentes */}
        <div 
          onClick={() => onNavigateTab('mandados', 'pendentes')}
          className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/20 hover:border-amber-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">Pendentes</span>
            <Clock className="w-4 h-4 text-amber-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-2">{metricas?.totalPendentes ?? pendentesDiligencia.length}</p>
          <p className="text-[11px] text-amber-700 mt-1">Aguardando cumprimento</p>
        </div>

        {/* Cumpridos Positivos */}
        <div 
          onClick={() => onNavigateTab('mandados', 'cumprido')}
          className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 hover:border-emerald-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Cumpridos</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-emerald-900 mt-2">{metricas?.totalCumpridos ?? cumpridos.length}</p>
          <p className="text-[11px] text-emerald-700 mt-1">Diligências positivas</p>
        </div>

        {/* Negativos */}
        <div 
          onClick={() => onNavigateTab('mandados', 'negativo')}
          className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/20 hover:border-rose-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-800">Negativos</span>
            <XCircle className="w-4 h-4 text-rose-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-rose-900 mt-2">{metricas?.totalNegativos ?? 0}</p>
          <p className="text-[11px] text-rose-700 mt-1">Com certidão negativa</p>
        </div>

        {/* Próximos do Vencimento */}
        <div 
          onClick={() => onNavigateTab('mandados', 'urgente')}
          className="bg-white p-4 rounded-xl border border-orange-200 bg-orange-50/30 hover:border-orange-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-orange-800">Vencendo Logo</span>
            <AlertTriangle className="w-4 h-4 text-orange-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-2xl font-bold text-orange-900 mt-2">{vencendoEmBreve.length}</p>
          <p className="text-[11px] text-orange-700 mt-1">Prazo até 2 dias</p>
        </div>

        {/* Vencidos */}
        <div 
          onClick={() => onNavigateTab('mandados', 'vencido')}
          className="bg-white p-4 rounded-xl border border-red-300 bg-red-50/50 hover:border-red-400 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-red-900">Prazo Vencido</span>
            <AlertOctagon className="w-4 h-4 text-red-600 animate-pulse" />
          </div>
          <p className="text-2xl font-bold text-red-900 mt-2">{vencidos.length}</p>
          <p className="text-[11px] text-red-700 font-semibold mt-1">Ação imediata necessária</p>
        </div>

        {/* Cartas Precatórias */}
        <div 
          onClick={() => onNavigateTab('cartas-precatorias')}
          className="bg-white p-4 rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Cartas Precatórias</span>
            <Send className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{cartas.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Deprecadas/Deprecantes</p>
        </div>

        {/* Audiências Próximas */}
        <div 
          onClick={() => onNavigateTab('audiencias')}
          className="bg-white p-4 rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs hover:shadow-sm transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Audiências</span>
            <Gavel className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{audienciasProximas.length}</p>
          <p className="text-[11px] text-slate-500 mt-1">Designadas no período</p>
        </div>

        {/* Taxa de Positividade */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hidden xl:block">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">Taxa Positiva</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{metricas?.taxaSucessoPositivas ?? 85}%</p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">Índice de cumprimento</p>
        </div>

      </div>

      {/* 2. ÁREA DE "ATENÇÃO" (Highlighted Section as requested in Prompt) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-bold text-base tracking-tight text-white">Área de ATENÇÃO</h2>
              <p className="text-xs text-slate-400">Classificação inteligente e prioridades para cumprimento imediato</p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-800 text-amber-300 border border-slate-700">
            {vencidos.length + vencendoEmBreve.length + audienciasProximas.length} itens requerem atenção
          </span>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {/* 🔴 Prazo Vencido */}
          <div className="bg-red-50/70 border border-red-200 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-red-900 flex items-center gap-1.5 uppercase">
                  <span>🔴</span> Prazo Vencido ({vencidos.length})
                </span>
                <span className="text-[10px] font-bold bg-red-200 text-red-900 px-2 py-0.5 rounded-full">Crítico</span>
              </div>
              {vencidos.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">Nenhum mandado com prazo vencido. Excelente!</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {vencidos.map(m => (
                    <div
                      key={m.id}
                      onClick={() => onOpenMandado(m.id)}
                      className="bg-white p-2.5 rounded-lg border border-red-200 hover:border-red-400 shadow-xs cursor-pointer text-xs transition-colors"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{m.numeroMandado.slice(0, 18)}...</span>
                        <span className="text-red-700 font-bold">{getTipoMandadoLabel(m.tipo)}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">Dest: {m.destinatarios[0]?.nome}</p>
                      <p className="text-[10px] text-red-600 font-medium mt-1">Limite era: {formatDateBR(m.dataLimite)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 🟠 Prazo Vencendo em Breve */}
          <div className="bg-orange-50/70 border border-orange-200 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-orange-900 flex items-center gap-1.5 uppercase">
                  <span>🟠</span> Vencendo em Breve ({vencendoEmBreve.length})
                </span>
                <span className="text-[10px] font-bold bg-orange-200 text-orange-900 px-2 py-0.5 rounded-full">Urgente</span>
              </div>
              {vencendoEmBreve.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">Sem prazos imediatos nos próximos 2 dias.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {vencendoEmBreve.map(m => (
                    <div
                      key={m.id}
                      onClick={() => onOpenMandado(m.id)}
                      className="bg-white p-2.5 rounded-lg border border-orange-200 hover:border-orange-400 shadow-xs cursor-pointer text-xs transition-colors"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{m.numeroMandado.slice(0, 18)}...</span>
                        <span className="text-orange-700 font-bold">{getTipoMandadoLabel(m.tipo)}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">Dest: {m.destinatarios[0]?.nome}</p>
                      <p className="text-[10px] text-orange-700 font-medium mt-1">Vence: {formatDateBR(m.dataLimite)} ({m.diasRestantes} dias)</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 🔵 Audiência Próxima */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5 uppercase">
                  <span>🔵</span> Audiência Próxima ({audienciasProximas.length})
                </span>
                <span className="text-[10px] font-bold bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full">Pauta</span>
              </div>
              {audienciasProximas.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">Nenhuma audiência marcada para esta semana.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {audienciasProximas.map(a => (
                    <div
                      key={a.id}
                      onClick={() => {
                        if (a.mandadoId) onOpenMandado(a.mandadoId);
                        else onNavigateTab('audiencias');
                      }}
                      className="bg-white p-2.5 rounded-lg border border-blue-200 hover:border-blue-400 shadow-xs cursor-pointer text-xs transition-colors"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{(a.tipoAudiencia || '').toUpperCase()}</span>
                        <span className="text-blue-700 font-bold">{formatDateBR(a.dataHora)}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 truncate mt-0.5">Proc: {a.processo}</p>
                      <p className="text-[10px] text-slate-500 truncate mt-1">Local: {a.local}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* 3. Visual Charts & Recent Mandados Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart: Diligências & Taxa de Cumprimento */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs lg:col-span-1 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Distribuição por Status</h3>
            <p className="text-xs text-slate-500 mb-4">Proporção de mandados e diligências</p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 flex items-center justify-between">
            <span>Taxa Positiva: <strong className="text-emerald-600 font-bold">{metricas?.taxaSucessoPositivas ?? 85}%</strong></span>
            <button 
              onClick={() => onNavigateTab('relatorios')}
              className="text-amber-600 font-medium hover:underline flex items-center gap-1"
            >
              Ver relatório completo <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Chart: Mandados por Tipo */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-sm text-slate-900">Volume por Tipo de Mandado</h3>
              <button 
                onClick={() => onNavigateTab('mandados')}
                className="text-xs text-amber-600 font-medium hover:underline flex items-center gap-1"
              >
                Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Citações, intimações, penhoras, buscas e apreensões</p>
            
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <XAxis dataKey="name" interval={0} angle={-15} textAnchor="end" height={45} tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }} 
                    itemStyle={{ color: '#fbbf24' }} 
                  />
                  <Bar dataKey="quantidade" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 flex items-center justify-between">
            <span>Total de tipos categorizados: {barData.length}</span>
            <span>Contagem segundo normas do CNJ</span>
          </div>
        </div>

      </div>

      {/* 4. Lista Rápida de Mandados Recentes & Ações de Campo */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900">Mandados em Andamento</h3>
            <p className="text-xs text-slate-500">Últimos processos distribuídos e prontos para cumprimento</p>
          </div>
          <button
            onClick={() => onNavigateTab('mandados')}
            className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1 hover:underline"
          >
            Acessar todos os mandados <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {mandados.slice(0, 5).map((m) => {
            const prazoInfo = getPrazoBadge(m.statusPrazo, m.diasRestantes);
            const prioInfo = getPrioridadeBadge(m.prioridade);
            return (
              <div
                key={m.id}
                onClick={() => onOpenMandado(m.id)}
                className="p-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{m.numeroMandado}</span>
                    <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                      {getTipoMandadoLabel(m.tipo, m.customTipo)}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${prioInfo.bg} ${prioInfo.text}`}>
                      {prioInfo.label}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${prazoInfo.bg} ${prazoInfo.text}`}>
                      <span>{prazoInfo.icon}</span> {prazoInfo.label}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">
                    <strong>Destinatário:</strong> {m.destinatarios[0]?.nome || 'Não informado'} •{' '}
                    <span className="text-slate-500">{m.destinatarios[0]?.bairro || m.comarca} - {m.destinatarios[0]?.municipio || 'SP'}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Proc. nº {m.numeroProcesso} • {m.vara} • Oficial: {m.oficialNome || 'Não atribuído'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenMandado(m.id);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                  >
                    Ver Processo
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
