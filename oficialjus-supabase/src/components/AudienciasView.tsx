import React, { useState } from 'react';
import { 
  Gavel, 
  Search, 
  Calendar, 
  MapPin, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  FileText
} from 'lucide-react';
import { Audiencia, User } from '../types';
import { formatDateTimeBR, formatDateBR } from '../utils/formatters';

interface AudienciasViewProps {
  audiencias: Audiencia[];
  currentUser: User;
  onOpenMandado?: (mandadoId: string) => void;
}

export const AudienciasView: React.FC<AudienciasViewProps> = ({
  audiencias,
  currentUser,
  onOpenMandado
}) => {
  const [search, setSearch] = useState('');

  const filtered = audiencias.filter(a => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.processo.toLowerCase().includes(q) ||
        a.vara.toLowerCase().includes(q) ||
        a.tipoAudiencia.toLowerCase().includes(q) ||
        a.pessoaIntimada.toLowerCase().includes(q) ||
        a.local.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Pauta de Audiências Designadas</h1>
            <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {filtered.length} audiências
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitoramento de audiências vinculadas e controle de antecedência mínima de intimação (Art. 334 CPC)
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por processo, pessoa intimada, vara ou tipo de audiência..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Grid of Audiencias */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((a) => (
          <div
            key={a.id}
            className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-xs flex flex-col justify-between space-y-4 transition-all"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-bold bg-blue-100 text-blue-900 px-2 py-0.5 rounded">
                  {a.tipoAudiencia}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                  {a.status}
                </span>
              </div>

              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                <span>{formatDateTimeBR(a.dataHora)}</span>
              </div>

              <div className="text-xs space-y-1">
                <p className="font-mono text-slate-800">
                  <strong>Processo:</strong> {a.processo}
                </p>
                <p className="text-slate-600">
                  <strong>Vara:</strong> {a.vara}
                </p>
                <p className="text-slate-700 font-semibold flex items-center gap-1 mt-1">
                  <span>Intimando:</span> {a.pessoaIntimada} ({a.papelPessoa})
                </p>
              </div>

              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-600 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span>{a.local}</span>
              </div>

              {a.antecedenciaMinimaDias && (
                <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-[11px] text-amber-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Antecedência legal mínima: {a.antecedenciaMinimaDias} dias</span>
                </div>
              )}
            </div>

            {a.mandadoId && onOpenMandado && (
              <button
                onClick={() => onOpenMandado(a.mandadoId!)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                Ver Mandado Vinculado
              </button>
            )}
          </div>
        ))}
      </div>

    </div>
  );
};
