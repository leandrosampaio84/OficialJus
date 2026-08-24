import React, { useState } from 'react';
import { 
  Clock, 
  Search, 
  Filter, 
  MapPin, 
  Camera, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  Calendar, 
  FileText,
  FileCheck2
} from 'lucide-react';
import { Diligencia, User, Mandado } from '../types';
import { formatDateTimeBR } from '../utils/formatters';

interface DiligenciasListViewProps {
  diligencias: Diligencia[];
  mandados: Mandado[];
  currentUser: User;
  onOpenNovaDiligencia: () => void;
  onOpenMandado: (mandadoId: string) => void;
  onOpenGerarCertidao: (mandado: Mandado, diligenciaId: string) => void;
}

export const DiligenciasListView: React.FC<DiligenciasListViewProps> = ({
  diligencias,
  mandados,
  currentUser,
  onOpenNovaDiligencia,
  onOpenMandado,
  onOpenGerarCertidao
}) => {
  const [search, setSearch] = useState('');
  const [resultadoFilter, setResultadoFilter] = useState<string>('todos');

  const filteredDiligencias = diligencias.filter(d => {
    if (resultadoFilter !== 'todos' && d.resultado !== resultadoFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match = 
        (d.numeroMandado && d.numeroMandado.toLowerCase().includes(q)) ||
        (d.numeroProcesso && d.numeroProcesso.toLowerCase().includes(q)) ||
        d.oficialNome.toLowerCase().includes(q) ||
        (d.pessoaRecebeu && d.pessoaRecebeu.toLowerCase().includes(q)) ||
        (d.pessoaEncontrada && d.pessoaEncontrada.toLowerCase().includes(q)) ||
        (d.observacoes && d.observacoes.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Diligências Realizadas</h1>
            <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {filteredDiligencias.length} registradas
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Registro cronológico das diligências de campo, geolocalização e evidências fotográficas
          </p>
        </div>

        <button
          onClick={onOpenNovaDiligencia}
          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          Nova Diligência
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar por processo, oficial, destinatário, pessoa recebida..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <select
          value={resultadoFilter}
          onChange={(e) => setResultadoFilter(e.target.value)}
          className="bg-slate-50 text-xs font-medium text-slate-700 border border-slate-200 rounded-xl px-3 py-2 focus:outline-none"
        >
          <option value="todos">Todos os Resultados</option>
          <option value="positiva">Positivas (Cumpridas)</option>
          <option value="negativa">Negativas (Não cumpridas)</option>
        </select>
      </div>

      {/* Diligências list */}
      <div className="space-y-3">
        {filteredDiligencias.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500">
            <Clock className="w-10 h-10 mx-auto text-slate-300 mb-3" />
            <p className="font-semibold text-slate-700">Nenhuma diligência encontrada</p>
            <p className="text-xs text-slate-400 mt-1">Registre uma nova diligência de campo usando o botão acima.</p>
          </div>
        ) : (
          filteredDiligencias.map((dil) => {
            const isPos = dil.resultado === 'positiva';
            const relatedMandado = mandados.find(m => m.id === dil.mandadoId);

            return (
              <div
                key={dil.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-slate-300 shadow-xs p-5 space-y-3 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className={`p-1.5 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {isPos ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{dil.tipoDiligencia}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {(dil.resultado || '').toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {formatDateTimeBR(dil.dataHora)} • Oficial: <strong>{dil.oficialNome}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {relatedMandado && (
                      <button
                        onClick={() => onOpenMandado(dil.mandadoId)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Ver Mandado
                      </button>
                    )}
                    {relatedMandado && (
                      <button
                        onClick={() => onOpenGerarCertidao(relatedMandado, dil.id)}
                        className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-lg border border-amber-200 flex items-center gap-1 transition-colors"
                      >
                        <FileCheck2 className="w-3.5 h-3.5 text-amber-600" />
                        Emitir Certidão
                      </button>
                    )}
                  </div>
                </div>

                {/* Mandado summary */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-slate-700">
                    <strong>Mandado:</strong> {dil.numeroMandado || 'N/I'}
                  </span>
                  <span className="font-mono text-slate-500">
                    <strong>Processo:</strong> {dil.numeroProcesso || 'N/I'}
                  </span>
                  {relatedMandado?.destinatarios[0] && (
                    <span className="text-slate-600">
                      <strong>Destinatário:</strong> {relatedMandado.destinatarios[0].nome} ({relatedMandado.destinatarios[0].bairro})
                    </span>
                  )}
                </div>

                {/* Detail content */}
                <div className="text-xs text-slate-700 space-y-1">
                  {dil.motivoPositivo && (
                    <p><strong>Ato Praticado:</strong> {String(dil.motivoPositivo).replace('_', ' ').toUpperCase()}</p>
                  )}
                  {dil.motivoNegativo && (
                    <p><strong className="text-rose-700">Motivo da Impossibilidade:</strong> {String(dil.motivoNegativo).replace(/_/g, ' ').toUpperCase()}</p>
                  )}
                  {dil.pessoaRecebeu && (
                    <p><strong>Pessoa que recebeu contrafé:</strong> {dil.pessoaRecebeu} {dil.docApresentado ? `(${dil.docApresentado})` : ''}</p>
                  )}
                  {dil.pessoaEncontrada && (
                    <p><strong>Pessoa encontrada no local:</strong> {dil.pessoaEncontrada}</p>
                  )}
                  {dil.detalheMotivo && (
                    <p className="text-slate-600"><strong>Detalhamento:</strong> {dil.detalheMotivo}</p>
                  )}
                  {dil.observacoes && (
                    <p className="text-slate-600 italic bg-amber-50/40 p-2.5 rounded-lg border border-amber-100">
                      "{dil.observacoes}"
                    </p>
                  )}

                  {dil.geolocalizacao && (
                    <div className="pt-2 flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>GPS: {dil.geolocalizacao.latitude.toFixed(6)}, {dil.geolocalizacao.longitude.toFixed(6)} ({dil.geolocalizacao.enderecoEstimado || 'Local'})</span>
                    </div>
                  )}
                </div>

                {/* Photos */}
                {dil.fotos && dil.fotos.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5" /> Evidências Fotográficas ({dil.fotos.length})
                    </p>
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {dil.fotos.map((foto, idx) => (
                        <img
                          key={idx}
                          src={foto}
                          alt="Evidência da diligência"
                          className="w-24 h-24 object-cover rounded-xl border border-slate-200 shadow-xs"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
