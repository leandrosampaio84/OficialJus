import React, { useState } from 'react';
import { 
  Send, 
  Search, 
  Plus, 
  Building, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ArrowRight,
  Filter
} from 'lucide-react';
import { CartaPrecatoria, User } from '../types';
import { formatDateBR } from '../utils/formatters';

interface CartasPrecatoriasViewProps {
  cartas: CartaPrecatoria[];
  currentUser: User;
}

export const CartasPrecatoriasView: React.FC<CartasPrecatoriasViewProps> = ({
  cartas,
  currentUser
}) => {
  const [search, setSearch] = useState('');

  const filteredCartas = cartas.filter(c => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.numeroOrigem.toLowerCase().includes(q) ||
        (c.numeroLocal && c.numeroLocal.toLowerCase().includes(q)) ||
        c.juizoDeprecante.toLowerCase().includes(q) ||
        c.juizoDeprecado.toLowerCase().includes(q) ||
        c.finalidade.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Cartas Precatórias</h1>
            <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {filteredCartas.length} cartas
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Controle de atos deprecados entre comarcas e tribunais com monitoramento de prazos de devolução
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
            placeholder="Pesquisar por número de origem, juízo deprecante/deprecado ou finalidade..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Cartas List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCartas.map((c) => (
          <div key={c.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 hover:border-slate-300 transition-all">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs uppercase font-bold bg-sky-100 text-sky-900 px-2 py-0.5 rounded">
                  {(c.tipo || '').toUpperCase()}
                </span>
                <h3 className="font-bold text-sm text-slate-900 font-mono mt-1.5">
                  Proc. Origem: {c.numeroOrigem}
                </h3>
                {c.numeroLocal && (
                  <p className="text-xs text-slate-500 font-mono">Registro Local: {c.numeroLocal}</p>
                )}
              </div>

              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 uppercase">
                {c.status.replace('_', ' ')}
              </span>
            </div>

            {/* Juízos */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-2">
              <div className="flex items-center gap-2 text-slate-700">
                <Building className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span><strong>Deprecante (Origem):</strong> {c.juizoDeprecante}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span><strong>Deprecado (Destino):</strong> {c.juizoDeprecado}</span>
              </div>
            </div>

            {/* Finalidade & Prazos */}
            <div className="text-xs space-y-1.5">
              <p className="text-slate-800">
                <strong>Finalidade:</strong> {c.finalidade}
              </p>
              <div className="flex items-center justify-between text-slate-500 pt-1">
                <span>Recebida em: {formatDateBR(c.dataRecebimento)}</span>
                <span className="text-amber-800 font-semibold">Devolver até: {formatDateBR(c.dataLimiteDevolucao)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
