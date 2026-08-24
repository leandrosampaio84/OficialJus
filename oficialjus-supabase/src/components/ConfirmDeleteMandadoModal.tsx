import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  X, 
  FileText, 
  Building2, 
  User, 
  ShieldAlert, 
  MapPin,
  CheckCircle2
} from 'lucide-react';
import { Mandado } from '../types';
import { formatDateBR, getTipoMandadoLabel } from '../utils/formatters';

interface ConfirmDeleteMandadoModalProps {
  mandado: Mandado | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirmDelete: (mandado: Mandado) => Promise<void> | void;
}

export const ConfirmDeleteMandadoModal: React.FC<ConfirmDeleteMandadoModalProps> = ({
  mandado,
  isOpen,
  onClose,
  onConfirmDelete
}) => {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !mandado) return null;

  const destPrincipal = mandado.destinatarios?.[0];

  const handleConfirm = async () => {
    try {
      setIsDeleting(true);
      await onConfirmDelete(mandado);
      onClose();
    } catch (err) {
      console.error('Erro ao excluir mandado:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-rose-200 overflow-hidden my-auto flex flex-col">
        
        {/* Header with Warning Icon */}
        <div className="bg-gradient-to-r from-rose-600 to-red-700 text-white p-5 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-xs">
              <Trash2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold leading-snug">Excluir Mandado Judicial</h2>
              <p className="text-xs text-rose-100 mt-0.5">Ação irreversível de exclusão de registro</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4">
          
          {/* Warning banner */}
          <div className="flex items-start gap-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 text-xs">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Atenção: Confirmação de Exclusão</p>
              <p className="text-rose-700 leading-relaxed">
                Esta ação removerá permanentemente o mandado da base de dados, incluindo suas diligências registradas e certidões vinculadas. Um registro de auditoria será gerado automaticamente.
              </p>
            </div>
          </div>

          {/* Mandado Summary Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-mono font-bold text-slate-900 text-sm">{mandado.numeroMandado}</span>
              <span className="font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded text-[11px]">
                {getTipoMandadoLabel(mandado.tipo, mandado.customTipo)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Processo Judicial</span>
                <span className="font-mono text-slate-800 font-medium">{mandado.numeroProcesso}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Vara / Juízo</span>
                <span className="text-slate-800 font-medium truncate block">{mandado.vara}</span>
              </div>
            </div>

            {destPrincipal && (
              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Destinatário Principal</span>
                <span className="font-semibold text-slate-800 block">{destPrincipal.nome}</span>
                <span className="text-[11px] text-slate-500 block truncate">
                  {destPrincipal.logradouro}, {destPrincipal.numero} - {destPrincipal.bairro} ({destPrincipal.municipio}/{destPrincipal.uf})
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Oficial: <strong>{mandado.oficialNome || 'Não distribuído'}</strong></span>
              <span>Prazo: <strong>{formatDateBR(mandado.dataLimite)}</strong></span>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 px-5 py-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-all disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            id="btn-confirmar-exclusao-mandado"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 shadow-sm rounded-xl transition-all disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Excluindo...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                <span>Sim, Excluir Mandado</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
