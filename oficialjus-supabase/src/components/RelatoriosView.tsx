import React, { useState } from 'react';
import { 
  TrendingUp, 
  Download, 
  FileSpreadsheet, 
  Printer, 
  Calendar, 
  UserCheck, 
  BarChart3, 
  PieChart as PieIcon,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';
import { RelatorioMetricas, Mandado, Diligencia } from '../types';
import { formatDateBR, getTipoMandadoLabel } from '../utils/formatters';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';

interface RelatoriosViewProps {
  metricas: RelatorioMetricas | null;
  mandados: Mandado[];
  diligencias: Diligencia[];
}

export const RelatoriosView: React.FC<RelatoriosViewProps> = ({
  metricas,
  mandados,
  diligencias
}) => {
  const [periodo, setPeriodo] = useState('mes_atual');

  const pieData = [
    { name: 'Cumpridos Positivos', value: metricas?.totalCumpridos || 0, color: '#10b981' },
    { name: 'Cumpridos Negativos', value: metricas?.totalNegativos || 0, color: '#f43f5e' },
    { name: 'Pendentes em Campo', value: metricas?.totalPendentes || 0, color: '#f59e0b' }
  ];

  const barOficiais = (metricas?.produtividadeOficiais || []).map(o => ({
    name: o.oficialNome.split(' ')[0],
    cumpridos: o.cumpridos,
    pendentes: o.pendentes
  }));

  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Numero Mandado;Numero Processo;Tipo;Vara;Comarca;Destinatario;Oficial;Status;Prazo Limite\n';
    mandados.forEach(m => {
      csvContent += `"${m.numeroMandado}";"${m.numeroProcesso}";"${getTipoMandadoLabel(m.tipo)}";"${m.vara}";"${m.comarca}";"${m.destinatarios[0]?.nome || ''}";"${m.oficialNome || ''}";"${m.status}";"${m.dataLimite}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `relatorio_mandados_oficialjus_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Relatórios & Produtividade</h1>
            <span className="bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              Estatísticas Oficiais
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Indicadores de desempenho, cumprimento de metas e prazos processuais para prestação de contas
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl border border-slate-300 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Exportar CSV / Excel
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
          >
            <Printer className="w-4 h-4" />
            Imprimir Relatório
          </button>
        </div>
      </div>

      {/* Highlights Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Distribuído</span>
            <BarChart3 className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-2">{metricas?.totalMandados ?? mandados.length}</p>
          <p className="text-xs text-slate-500 mt-1">Volume global do cartório</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-700">Taxa Positiva</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-800 mt-2">{metricas?.taxaSucessoPositivas ?? 85}%</p>
          <p className="text-xs text-emerald-600 mt-1">Efetividade das diligências</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">Cumprimento no Prazo</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-2">{metricas?.taxaNoPrazo ?? 92}%</p>
          <p className="text-xs text-amber-700 mt-1">Dentro do prazo CPC</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-700">Total de Diligências</span>
            <UserCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-indigo-900 mt-2">{diligencias.length}</p>
          <p className="text-xs text-indigo-600 mt-1">Atos em campo praticados</p>
        </div>

      </div>

      {/* Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Produtividade por Oficial */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Produtividade por Oficial de Justiça</h3>
            <p className="text-xs text-slate-500">Comparativo de mandados cumpridos e em carga</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barOficiais} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="cumpridos" fill="#10b981" name="Cumpridos" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pendentes" fill="#f59e0b" name="Pendentes" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Efetividade Geral */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Índice Geral de Resultados</h3>
            <p className="text-xs text-slate-500">Distribuição entre diligências positivas, negativas e pendentes</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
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

      </div>

      {/* Detailed Table for Audit */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-bold text-sm text-slate-900">Tabela Consolidada de Produtividade dos Oficiais</h3>
          <p className="text-xs text-slate-500">Quadro demonstrativo para acompanhamento da Central de Mandados (CEMAN)</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Oficial de Justiça</th>
                <th className="px-5 py-3 text-center">Cumpridos</th>
                <th className="px-5 py-3 text-center">Pendentes</th>
                <th className="px-5 py-3 text-center">Negativos</th>
                <th className="px-5 py-3 text-right">Taxa Efetividade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(metricas?.produtividadeOficiais || []).map((o, idx) => {
                const total = o.cumpridos + o.pendentes + o.negativos;
                const tx = total > 0 ? Math.round((o.cumpridos / total) * 100) : 100;
                return (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-bold text-slate-900">{o.oficialNome}</td>
                    <td className="px-5 py-3.5 text-center text-emerald-700 font-bold">{o.cumpridos}</td>
                    <td className="px-5 py-3.5 text-center text-amber-700 font-bold">{o.pendentes}</td>
                    <td className="px-5 py-3.5 text-center text-rose-700 font-bold">{o.negativos}</td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900">{tx}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
