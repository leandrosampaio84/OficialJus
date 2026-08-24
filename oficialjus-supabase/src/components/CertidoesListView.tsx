import React, { useState } from 'react';
import { 
  FileCheck2, 
  Search, 
  Printer, 
  Plus, 
  Calendar, 
  UserCheck, 
  Lock, 
  FileText,
  CheckCircle2
} from 'lucide-react';
import { Certidao, User, Mandado } from '../types';
import { formatDateTimeBR } from '../utils/formatters';

interface CertidoesListViewProps {
  certidoes: Certidao[];
  mandados: Mandado[];
  currentUser: User;
  onOpenMandado: (mandadoId: string) => void;
  onOpenGerarCertidao: (mandado: Mandado) => void;
}

export const CertidoesListView: React.FC<CertidoesListViewProps> = ({
  certidoes,
  mandados,
  currentUser,
  onOpenMandado,
  onOpenGerarCertidao
}) => {
  const [search, setSearch] = useState('');
  const [selectedCertidao, setSelectedCertidao] = useState<Certidao | null>(null);

  const filtered = certidoes.filter(c => {
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.titulo.toLowerCase().includes(q) ||
        (c.numeroMandado && c.numeroMandado.toLowerCase().includes(q)) ||
        (c.numeroProcesso && c.numeroProcesso.toLowerCase().includes(q)) ||
        c.oficialNome.toLowerCase().includes(q) ||
        c.conteudoTexto.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handlePrint = (cert: Certidao) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8"/>
            <title>${cert.titulo}</title>
            <style>
              body { font-family: 'Times New Roman', serif; padding: 40px; }
            </style>
          </head>
          <body>
            ${cert.conteudoHtml}
            <script>window.onload = function() { window.print(); }</script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Certidões Judiciais</h1>
            <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {filtered.length} lavradas
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Acervo de certidões oficiais com fé pública, assinatura eletrônica e hash de autenticidade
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
            placeholder="Pesquisar por processo, mandado, texto ou oficial de justiça..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>

      {/* Certidões list */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white p-12 text-center rounded-2xl border border-slate-200 text-slate-500">
            <FileCheck2 className="w-10 h-10 mx-auto text-slate-300 mb-3" />
            <p className="font-semibold text-slate-700">Nenhuma certidão encontrada</p>
            <p className="text-xs text-slate-400 mt-1">Gere certidões a partir de mandados cumpridos ou negativos.</p>
          </div>
        ) : (
          filtered.map((cert) => (
            <div
              key={cert.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{cert.titulo}</span>
                    <span className="text-[10px] uppercase font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      {cert.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Lavrada em {formatDateTimeBR(cert.dataEmissao)} • Oficial: <strong>{cert.oficialNome}</strong> (Matrícula: {cert.matricula})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {cert.mandadoId && (
                    <button
                      onClick={() => onOpenMandado(cert.mandadoId)}
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Ver Mandado
                    </button>
                  )}
                  <button
                    onClick={() => handlePrint(cert)}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Imprimir / PDF
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs flex flex-wrap gap-4 text-slate-600">
                <span><strong>Mandado:</strong> {cert.numeroMandado || 'N/I'}</span>
                <span><strong>Processo:</strong> {cert.numeroProcesso || 'N/I'}</span>
              </div>

              {/* Document paper snippet */}
              <div 
                className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs certidao-paper overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: cert.conteudoHtml }}
              />

              {cert.assinaturaHash && (
                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono pt-1">
                  <span>Hash Criptográfico: {cert.assinaturaHash}</span>
                  <span className="flex items-center gap-1 text-emerald-600 font-sans font-semibold">
                    <Lock className="w-3 h-3" /> Assinatura Verificada
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>

    </div>
  );
};
