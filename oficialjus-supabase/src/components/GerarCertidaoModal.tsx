import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileCheck2, 
  Printer, 
  Save, 
  Sparkles, 
  Check, 
  AlertCircle,
  FileText,
  Lock
} from 'lucide-react';
import { Mandado, Certidao, User, TipoCertidao, Diligencia } from '../types';
import { api } from '../services/api';
import { formatDateTimeBR } from '../utils/formatters';

interface GerarCertidaoModalProps {
  mandado: Mandado;
  diligenciaId?: string;
  currentUser: User;
  onClose: () => void;
  onSuccess: (certidao: Certidao) => void;
}

export const GerarCertidaoModal: React.FC<GerarCertidaoModalProps> = ({
  mandado,
  diligenciaId,
  currentUser,
  onClose,
  onSuccess
}) => {
  const [tipoCertidao, setTipoCertidao] = useState<TipoCertidao>('cumprimento_positivo');
  const [titulo, setTitulo] = useState('CERTIDÃO DE CUMPRIMENTO POSITIVO DE MANDADO');
  const [conteudoHtml, setConteudoHtml] = useState('');
  const [conteudoTexto, setConteudoTexto] = useState('');
  const [loadingDraft, setLoadingDraft] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-detect template based on mandado/diligencia on mount
  useEffect(() => {
    fetchDraft();
  }, [tipoCertidao, mandado.id, diligenciaId]);

  const fetchDraft = async () => {
    setLoadingDraft(true);
    setError(null);
    try {
      const draft = await api.gerarMinutaCertidao({
        mandadoId: mandado.id,
        tipoCertidao,
        diligenciaId
      });
      setTitulo(draft.titulo);
      setConteudoHtml(draft.conteudoHtml);
      setConteudoTexto(draft.conteudoTexto);
    } catch (e: any) {
      setError('Erro ao carregar minuta de certidão.');
    } finally {
      setLoadingDraft(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload: Partial<Certidao> = {
        mandadoId: mandado.id,
        diligenciaId,
        numeroProcesso: mandado.numeroProcesso,
        numeroMandado: mandado.numeroMandado,
        tipoCertidao,
        titulo,
        conteudoTexto,
        conteudoHtml,
        oficialId: currentUser.id,
        oficialNome: currentUser.nome,
        matricula: currentUser.matricula,
        status: 'lavrada'
      };

      const saved = await api.createCertidao(payload);
      onSuccess(saved);
    } catch (e: any) {
      setError(e.message || 'Erro ao salvar certidão.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8"/>
            <title>${titulo}</title>
            <style>
              body {
                font-family: 'Times New Roman', Times, serif;
                padding: 40px;
                color: #000;
                line-height: 1.6;
              }
              .certidao-header {
                text-align: center;
                border-bottom: 2px solid #000;
                padding-bottom: 12px;
                margin-bottom: 24px;
              }
              .certidao-body {
                text-align: justify;
                text-indent: 40px;
                font-size: 14pt;
              }
              .certidao-footer {
                margin-top: 50px;
                text-align: center;
              }
            </style>
          </head>
          <body>
            ${conteudoHtml}
            <script>
              window.onload = function() { window.print(); }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] my-auto">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Lavrar e Emitir Certidão Judicial
              </h2>
              <p className="text-xs text-slate-400">
                Documento oficial com fé pública e validade jurídica plena nos termos do Art. 154 do CPC
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Template Selector Bar */}
        <div className="bg-slate-50 border-b border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-700">Modelo de Certidão:</label>
            <select
              value={tipoCertidao}
              onChange={(e) => setTipoCertidao(e.target.value as TipoCertidao)}
              className="bg-white text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="cumprimento_positivo">Certidão de Cumprimento Positivo (Citação / Intimação)</option>
              <option value="cumprimento_negativo">Certidão Negativa (Ausente / Mudou-se / Não localizado)</option>
              <option value="penhora">Certidão de Penhora e Avaliação de Bens</option>
              <option value="busca_apreensao">Certidão de Busca e Apreensão</option>
              <option value="constatacao">Certidão de Constatação</option>
              <option value="imissao_posse">Certidão de Imissão na Posse / Despejo</option>
              <option value="generica">Certidão Circunstanciada Geral</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchDraft}
              className="text-xs text-amber-700 hover:text-amber-800 font-semibold flex items-center gap-1 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Recarregar Minuta Padrão
            </button>
          </div>
        </div>

        {/* Certidão Preview & Editor Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {loadingDraft ? (
            <div className="p-12 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
              <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              <span>Gerando minuta com fé pública para o processo...</span>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Title input */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Título do Documento</label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-bold font-mono uppercase focus:bg-white"
                />
              </div>

              {/* Legal Paper Viewer */}
              <div className="border border-slate-300 rounded-xl p-6 bg-amber-50/10 shadow-inner">
                <div 
                  className="certidao-paper max-w-2xl mx-auto space-y-4 text-slate-900"
                  dangerouslySetInnerHTML={{ __html: conteudoHtml }}
                />
              </div>

              {/* Editable Text Area for Custom Adjustments */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Texto da Certidão (Pode ser editado diretamente antes de lavrar)
                </label>
                <textarea
                  rows={6}
                  value={conteudoTexto}
                  onChange={(e) => {
                    setConteudoTexto(e.target.value);
                    // Update preview content simple html
                    setConteudoHtml(`
                      <div style="text-align: center; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 16px;">
                        <h3 style="margin: 0; font-size: 14px; font-weight: bold; text-transform: uppercase;">PODER JUDICIÁRIO DO ESTADO DE SÃO PAULO</h3>
                        <p style="margin: 2px 0 0 0; font-size: 11px;">${mandado.tribunal} • ${mandado.comarca} • ${mandado.vara}</p>
                        <p style="margin: 2px 0 0 0; font-size: 11px; font-weight: bold;">Autos nº ${mandado.numeroProcesso}</p>
                      </div>
                      <h4 style="text-align: center; font-size: 13px; font-weight: bold; margin-bottom: 16px; text-transform: uppercase;">${titulo}</h4>
                      <div style="text-align: justify; text-indent: 30px; font-size: 12px; line-height: 1.6; white-space: pre-line;">
                        ${e.target.value}
                      </div>
                      <div style="margin-top: 30px; text-align: center; font-size: 11px;">
                        <p style="margin: 0;"><strong>${currentUser.nome}</strong></p>
                        <p style="margin: 0;">Oficial de Justiça Avaliador - Matrícula ${currentUser.matricula}</p>
                      </div>
                    `);
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-mono leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  Assinatura Digital com Chave Criptográfica / ICP-Brasil Simulada
                </span>
                <span className="font-mono text-[10px] text-slate-400">Oficial: {currentUser.matricula}</span>
              </div>

            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 bg-white text-slate-700 text-xs font-semibold rounded-xl border border-slate-300 hover:bg-slate-50 flex items-center gap-1.5 shadow-xs"
          >
            <Printer className="w-4 h-4" />
            Imprimir Certidão / PDF
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-300"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loadingDraft}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Lavrando...' : 'Lavrar e Salvar Certidão'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
