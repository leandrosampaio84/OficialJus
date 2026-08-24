import React, { useState } from 'react';
import { X, UserCheck, Check, AlertCircle, Users, ShieldAlert } from 'lucide-react';
import { Mandado, User } from '../types';
import { api } from '../services/api';
import { getTipoMandadoLabel } from '../utils/formatters';

interface DistribuirMandadoModalProps {
  mandado: Mandado;
  users: User[];
  onClose: () => void;
  onSuccess: (mandado: Mandado) => void;
}

export const DistribuirMandadoModal: React.FC<DistribuirMandadoModalProps> = ({
  mandado,
  users,
  onClose,
  onSuccess
}) => {
  const [oficialId, setOficialId] = useState<string>(mandado.oficialId || '');
  const [oficialAuxiliarId, setOficialAuxiliarId] = useState<string>(mandado.oficialAuxiliarId || '');
  const [cumprimentoConjunto, setCumprimentoConjunto] = useState<boolean>(
    mandado.cumprimentoConjunto || !!mandado.oficialAuxiliarId
  );
  const [motivoCumprimentoConjunto, setMotivoCumprimentoConjunto] = useState<string>(
    mandado.motivoCumprimentoConjunto || ''
  );
  const [observacoes, setObservacoes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const oficiaisTitulares = users.filter(u => u.role === 'oficial' || u.role === 'admin');
  const oficiaisAuxiliares = users.filter(u => u.role === 'oficial_auxiliar' || u.role === 'oficial');

  const handleDistribuir = async () => {
    if (!oficialId) {
      setError('Por favor, selecione o Oficial de Justiça titular.');
      return;
    }

    if (cumprimentoConjunto && !oficialAuxiliarId) {
      setError('Para cumprimento conjunto com oficial auxiliar, selecione o oficial auxiliar designado.');
      return;
    }

    if (oficialId === oficialAuxiliarId) {
      setError('O Oficial Titular e o Oficial Auxiliar não podem ser o mesmo usuário.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const updated = await api.distribuirMandado(mandado.id, {
        oficialId,
        oficialAuxiliarId: cumprimentoConjunto ? oficialAuxiliarId : undefined,
        cumprimentoConjunto,
        motivoCumprimentoConjunto: cumprimentoConjunto ? motivoCumprimentoConjunto : undefined,
        observacoes
      });

      onSuccess(updated);
    } catch (e: any) {
      setError(e.message || 'Erro ao distribuir mandado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-bold text-sm text-white">Distribuir Mandado Judicial</h3>
              <p className="text-[11px] text-slate-400">Designação de Oficial Titular e Oficial Auxiliar</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs overflow-y-auto">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 border border-red-200">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-900 font-mono text-sm">{mandado.numeroMandado}</p>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                {(mandado.status || '').toUpperCase()}
              </span>
            </div>
            <p className="text-slate-600">
              <strong>Tipo:</strong> {getTipoMandadoLabel(mandado.tipo)} • <strong>Vara:</strong> {mandado.vara}
            </p>
            <p className="text-slate-600">
              <strong>Destinatário:</strong> {mandado.destinatarios[0]?.nome} ({mandado.destinatarios[0]?.bairro})
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-800 mb-1.5">
              Oficial de Justiça Titular (Responsável Principal) *
            </label>
            <select
              value={oficialId}
              onChange={(e) => setOficialId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Selecione o Oficial Titular --</option>
              {oficiaisTitulares.map(o => (
                <option key={o.id} value={o.id}>
                  {o.nome} (Matrícula: {o.matricula}) {o.role === 'admin' ? '[Admin CEMAN]' : ''} - {o.zonaAtuacao || 'Zona Central'}
                </option>
              ))}
            </select>
          </div>

          {/* Oficial Auxiliar Section */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-600" />
                <span className="font-bold text-slate-800 text-xs">Cumprimento Conjunto (Oficial Auxiliar)</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={cumprimentoConjunto}
                  onChange={(e) => setCumprimentoConjunto(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            {cumprimentoConjunto && (
              <div className="space-y-3 pt-2 border-t border-slate-200 animate-in fade-in">
                <div className="p-2.5 bg-indigo-50/80 rounded-lg border border-indigo-100 flex items-start gap-2 text-[11px] text-indigo-900">
                  <ShieldAlert className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    O Oficial Auxiliar terá acesso completo ao mandado para cumprimento conjunto nos termos do <strong>Art. 846 do CPC</strong> (arrombamento, busca e apreensão ou área de risco).
                  </span>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Selecione o Oficial Auxiliar Designado *
                  </label>
                  <select
                    value={oficialAuxiliarId}
                    onChange={(e) => setOficialAuxiliarId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Selecione o Oficial Auxiliar --</option>
                    {oficiaisAuxiliares.filter(o => o.id !== oficialId).map(o => (
                      <option key={o.id} value={o.id}>
                        {o.nome} (Matrícula: {o.matricula}) {o.role === 'oficial_auxiliar' ? '[Oficial Auxiliar]' : '[Oficial]'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Motivo do Cumprimento Conjunto (Opcional)
                  </label>
                  <select
                    value={motivoCumprimentoConjunto}
                    onChange={(e) => setMotivoCumprimentoConjunto(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Selecione o motivo legal ou operacional...</option>
                    <option value="Ordem de arrombamento e uso de força policial (Art. 846 CPC)">Ordem de arrombamento e força policial (Art. 846 CPC)</option>
                    <option value="Reintegração de posse coletiva / conflito fundiário">Reintegração de posse coletiva / conflito fundiário</option>
                    <option value="Área de risco / Apoio de segurança preventiva">Área de risco / Apoio de segurança preventiva</option>
                    <option value="Busca e apreensão de menor / bens de grande porte">Busca e apreensão de menor / bens de grande porte</option>
                    <option value="Medida protetiva de urgência de alto risco (Lei Maria da Penha)">Medida protetiva de urgência de alto risco (Lei Maria da Penha)</option>
                    <option value="Designação administrativa especial da CEMAN">Designação administrativa especial da CEMAN</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Despacho / Instrução da CEMAN (Opcional)
            </label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Instruções específicas para o cumprimento da diligência..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2 focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
          <button
            onClick={onClose}
            className="px-3.5 py-2 bg-white text-slate-700 text-xs font-semibold rounded-xl border border-slate-300 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleDistribuir}
            disabled={loading}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            {loading ? 'Salvando...' : 'Confirmar Distribuição'}
          </button>
        </div>

      </div>
    </div>
  );
};

