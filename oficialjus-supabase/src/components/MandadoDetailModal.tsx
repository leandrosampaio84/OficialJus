import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileText, 
  MapPin, 
  Clock, 
  UserCheck, 
  CheckCircle2, 
  XCircle, 
  Plus, 
  FileCheck2, 
  History, 
  Navigation, 
  Share2, 
  Printer, 
  AlertTriangle, 
  AlertCircle,
  ExternalLink,
  Shield,
  ShieldAlert,
  Phone,
  Mail,
  Camera,
  Calendar,
  Trash2
} from 'lucide-react';
import { Mandado, Diligencia, Certidao, HistoricoAuditoria, User } from '../types';
import { api } from '../services/api';
import { formatDateBR, formatDateTimeBR, getTipoMandadoLabel, getPrioridadeBadge, getPrazoBadge, getStatusMandadoBadge } from '../utils/formatters';
import { ConfirmDeleteMandadoModal } from './ConfirmDeleteMandadoModal';

interface MandadoDetailModalProps {
  mandadoId: string;
  onClose: () => void;
  currentUser: User;
  onOpenNovaDiligenciaParaMandado: (mandado: Mandado) => void;
  onOpenGerarCertidao: (mandado: Mandado, diligenciaId?: string) => void;
  onOpenDistribuir: (mandado: Mandado) => void;
  onDeleteMandado?: (mandado: Mandado) => Promise<void> | void;
}

export const MandadoDetailModal: React.FC<MandadoDetailModalProps> = ({
  mandadoId,
  onClose,
  currentUser,
  onOpenNovaDiligenciaParaMandado,
  onOpenGerarCertidao,
  onOpenDistribuir,
  onDeleteMandado
}) => {
  const [mandado, setMandado] = useState<Mandado | null>(null);
  const [diligencias, setDiligencias] = useState<Diligencia[]>([]);
  const [certidoes, setCertidoes] = useState<Certidao[]>([]);
  const [historico, setHistorico] = useState<HistoricoAuditoria[]>([]);
  const [activeTab, setActiveTab] = useState<'geral' | 'destinatarios' | 'diligencias' | 'certidoes' | 'historico'>('geral');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [mandadoId]);

  const loadData = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const m = await api.getMandado(mandadoId);
      setMandado(m);
      const [dils, certs, hist] = await Promise.all([
        api.getDiligencias(mandadoId).catch(() => []),
        api.getCertidoes(mandadoId).catch(() => []),
        api.getHistorico({ mandadoId }).catch(() => [])
      ]);
      setDiligencias(dils);
      setCertidoes(certs);
      setHistorico(hist);
    } catch (e: any) {
      console.error(e);
      setErrorMessage(e.message || 'Erro ao carregar detalhes do mandado.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium text-slate-700">Carregando dados do mandado...</span>
        </div>
      </div>
    );
  }

  if (errorMessage || !mandado) {
    return (
      <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Consulta de Mandado</h3>
            <p className="text-xs text-slate-600 mt-1">
              {errorMessage || 'Mandado não encontrado na base de dados ativa.'}
            </p>
          </div>
          <div className="flex gap-2 justify-center pt-2">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Fechar
            </button>
            <button
              onClick={loadData}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Tentar Novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  const statusBadge = getStatusMandadoBadge(mandado.status);
  const prioBadge = getPrioridadeBadge(mandado.prioridade);
  const prazoBadge = getPrazoBadge(mandado.statusPrazo, mandado.diasRestantes);
  const isAssigned = currentUser.role === 'admin' || mandado.oficialId === currentUser.id || mandado.oficialAuxiliarId === currentUser.id;

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 flex items-start justify-between gap-4 border-b border-slate-800 shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-xs uppercase font-bold tracking-wider bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30">
                {getTipoMandadoLabel(mandado.tipo, mandado.customTipo)}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge.bg} ${statusBadge.text} ${statusBadge.border}`}>
                {statusBadge.label}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${prioBadge.bg} ${prioBadge.text}`}>
                {prioBadge.label}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold font-mono tracking-tight text-white">
              Mandado nº {mandado.numeroMandado}
            </h2>
            <p className="text-xs text-slate-300 font-mono mt-0.5">
              Autos do Processo: {mandado.numeroProcesso} • {mandado.vara} • {mandado.comarca}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="bg-slate-50 border-b border-slate-200 px-5 flex items-center gap-2 overflow-x-auto shrink-0">
          {[
            { id: 'geral', label: 'Dados Processuais', icon: FileText },
            { id: 'destinatarios', label: `Destinatários (${mandado.destinatarios.length})`, icon: MapPin },
            { id: 'diligencias', label: `Diligências (${diligencias.length})`, icon: Clock },
            { id: 'certidoes', label: `Certidões (${certidoes.length})`, icon: FileCheck2 },
            { id: 'historico', label: 'Auditoria & Histórico', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all shrink-0 ${
                  isActive
                    ? 'border-amber-500 text-amber-900 bg-white shadow-xs'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body / Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* TAB 1: DADOS PROCESSUAIS */}
          {activeTab === 'geral' && (
            <div className="space-y-6">
              
              {/* Prazo Banner */}
              <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${prazoBadge.bg} ${prazoBadge.text} border-amber-200`}>
                <div className="flex items-center gap-3">
                  <div className="text-2xl">{prazoBadge.icon}</div>
                  <div>
                    <h4 className="font-bold text-sm">{prazoBadge.label}</h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Data Limite para Cumprimento: <strong>{formatDateBR(mandado.dataLimite)}</strong> (Prazo legal: {mandado.prazoDias} dias {mandado.contagemDiasUteis ? 'úteis CPC' : 'corridos'})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => onOpenDistribuir(mandado)}
                      className="px-3 py-1.5 bg-white text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 hover:bg-slate-50 shadow-xs"
                    >
                      Redistribuir
                    </button>
                  )}
                </div>
              </div>

              {/* Informações Estruturadas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-medium">Tribunal & Comarca</p>
                  <p className="font-semibold text-slate-900 mt-1">{mandado.tribunal} • {mandado.comarca}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{mandado.unidadeJudicial}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-medium">Vara Competente</p>
                  <p className="font-semibold text-slate-900 mt-1">{mandado.vara}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-medium">Oficial Titular Responsável</p>
                  <p className="font-semibold text-slate-900 mt-1">{mandado.oficialNome || 'Ainda não distribuído'}</p>
                  {mandado.dataDistribuicao && (
                    <p className="text-[11px] text-slate-500 mt-0.5">Distribuído em {formatDateBR(mandado.dataDistribuicao)}</p>
                  )}
                </div>

                {mandado.cumprimentoConjunto && (
                  <div className="bg-indigo-50/70 p-3.5 rounded-xl border border-indigo-200">
                    <div className="flex items-center gap-1.5 text-indigo-900 font-bold text-xs">
                      <ShieldAlert className="w-4 h-4 text-indigo-600" />
                      <span>Cumprimento Conjunto</span>
                    </div>
                    <p className="font-semibold text-slate-900 mt-1">
                      {mandado.oficialAuxiliarNome || 'Oficial Auxiliar Designado'}
                    </p>
                    <p className="text-[10px] text-indigo-700 mt-0.5 font-medium">
                      {mandado.motivoCumprimentoConjunto || 'Apoio operacional / Art. 846 CPC'}
                    </p>
                  </div>
                )}

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-medium">Data de Expedição</p>
                  <p className="font-semibold text-slate-900 mt-1">{formatDateBR(mandado.dataExpedicao)}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-medium">Data de Recebimento</p>
                  <p className="font-semibold text-slate-900 mt-1">{formatDateBR(mandado.dataRecebimento)}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <p className="text-slate-400 font-medium">Benefícios da Justiça</p>
                  <div className="flex gap-2 mt-1">
                    {mandado.justicaGratuita ? (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                        Justiça Gratuita
                      </span>
                    ) : (
                      <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded">
                        Diligência Paga
                      </span>
                    )}
                    {mandado.segredoJustica && (
                      <span className="text-[10px] bg-purple-100 text-purple-800 font-bold px-2 py-0.5 rounded">
                        Segredo de Justiça
                      </span>
                    )}
                  </div>
                </div>

              </div>

              {/* Observações e Instruções do Juízo */}
              {mandado.observacoes && (
                <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200/80 text-xs">
                  <h4 className="font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Determinações do Juízo e Observações Especiais
                  </h4>
                  <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                    {mandado.observacoes}
                  </p>
                </div>
              )}

            </div>
          )}

          {/* TAB 2: DESTINATÁRIOS */}
          {activeTab === 'destinatarios' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900">Destinatários Cadastrados</h3>
                <span className="text-xs text-slate-500">Total: {mandado.destinatarios.length}</span>
              </div>

              <div className="space-y-3">
                {mandado.destinatarios.map((dest, idx) => {
                  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${dest.logradouro}, ${dest.numero}, ${dest.bairro}, ${dest.municipio} - ${dest.uf}`
                  )}`;
                  const wazeUrl = `https://waze.com/ul?q=${encodeURIComponent(
                    `${dest.logradouro}, ${dest.numero}, ${dest.bairro}, ${dest.municipio}`
                  )}`;

                  return (
                    <div key={dest.id || idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{dest.nome}</span>
                            {dest.principal && (
                              <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded">
                                Principal
                              </span>
                            )}
                          </div>
                          {dest.cpfCnpj && (
                            <p className="text-xs text-slate-500 font-mono mt-0.5">CPF/CNPJ: {dest.cpfCnpj}</p>
                          )}
                        </div>

                        {/* Route links */}
                        <div className="flex items-center gap-2">
                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg flex items-center gap-1 border border-blue-200 transition-colors"
                          >
                            <Navigation className="w-3.5 h-3.5" />
                            Google Maps
                          </a>
                          <a
                            href={wazeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-lg flex items-center gap-1 border border-sky-200 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Waze
                          </a>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200">
                        <div>
                          <p className="text-slate-400 font-medium">Endereço de Diligência</p>
                          <p className="text-slate-800 font-semibold mt-0.5">
                            {dest.logradouro}, nº {dest.numero}
                            {dest.complemento ? ` - ${dest.complemento}` : ''}
                          </p>
                          <p className="text-slate-600">
                            {dest.bairro} • {dest.municipio}/{dest.uf} {dest.cep ? `• CEP: ${dest.cep}` : ''}
                          </p>
                          {dest.pontoReferencia && (
                            <p className="text-[11px] text-amber-700 mt-1 font-medium">
                              Ref: {dest.pontoReferencia}
                            </p>
                          )}
                        </div>

                        <div>
                          <p className="text-slate-400 font-medium">Contatos & Observações</p>
                          <div className="space-y-1 mt-0.5">
                            {dest.telefone && (
                              <p className="text-slate-700 flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-400" />
                                {dest.telefone}
                              </p>
                            )}
                            {dest.email && (
                              <p className="text-slate-700 flex items-center gap-1">
                                <Mail className="w-3 h-3 text-slate-400" />
                                {dest.email}
                              </p>
                            )}
                            {dest.observacoes && (
                              <p className="text-[11px] text-slate-500 italic mt-1">{dest.observacoes}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: DILIGÊNCIAS REALIZADAS */}
          {activeTab === 'diligencias' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Histórico de Diligências em Campo</h3>
                  <p className="text-xs text-slate-500">Registro cronológico de todas as tentativas e certidões</p>
                </div>
                <button
                  onClick={() => onOpenNovaDiligenciaParaMandado(mandado)}
                  className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-xs transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Registrar Diligência
                </button>
              </div>

              {diligencias.length === 0 ? (
                <div className="bg-slate-50 p-8 text-center rounded-xl border border-slate-200 text-slate-500 text-xs">
                  Nenhuma diligência registrada para este mandado até o momento.
                </div>
              ) : (
                <div className="space-y-3">
                  {diligencias.map((dil) => {
                    const isPos = dil.resultado === 'positiva';
                    return (
                      <div key={dil.id} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`p-1 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                              {isPos ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-slate-900">{dil.tipoDiligencia}</span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isPos ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                  {(dil.resultado || '').toUpperCase()}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {formatDateTimeBR(dil.dataHora)} • Oficial: {dil.oficialNome}
                              </p>
                            </div>
                          </div>

                          <button
                            onClick={() => onOpenGerarCertidao(mandado, dil.id)}
                            className="text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 flex items-center gap-1 transition-colors"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            Gerar Certidão
                          </button>
                        </div>

                        <div className="text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200 space-y-1.5">
                          {dil.motivoPositivo && (
                            <p><strong>Resultado Positivo:</strong> {String(dil.motivoPositivo).replace('_', ' ').toUpperCase()}</p>
                          )}
                          {dil.motivoNegativo && (
                            <p><strong className="text-rose-700">Motivo Negativo:</strong> {String(dil.motivoNegativo).replace(/_/g, ' ').toUpperCase()}</p>
                          )}
                          {dil.pessoaRecebeu && (
                            <p><strong>Pessoa que recebeu:</strong> {dil.pessoaRecebeu} {dil.docApresentado ? `(${dil.docApresentado})` : ''}</p>
                          )}
                          {dil.pessoaEncontrada && (
                            <p><strong>Pessoa informante:</strong> {dil.pessoaEncontrada}</p>
                          )}
                          {dil.detalheMotivo && (
                            <p className="text-slate-600"><strong>Detalhamento:</strong> {dil.detalheMotivo}</p>
                          )}
                          {dil.observacoes && (
                            <p className="text-slate-600 italic"><strong>Obs:</strong> {dil.observacoes}</p>
                          )}

                          {dil.geolocalizacao && (
                            <p className="text-[10px] text-slate-500 flex items-center gap-1 pt-1 border-t border-slate-100">
                              <MapPin className="w-3 h-3 text-emerald-600" />
                              GPS Registrado: {dil.geolocalizacao.latitude.toFixed(6)}, {dil.geolocalizacao.longitude.toFixed(6)} 
                              {dil.geolocalizacao.enderecoEstimado ? ` (${dil.geolocalizacao.enderecoEstimado})` : ''}
                            </p>
                          )}
                        </div>

                        {/* Fotos */}
                        {dil.fotos && dil.fotos.length > 0 && (
                          <div className="pt-2">
                            <p className="text-[11px] font-semibold text-slate-600 mb-1.5 flex items-center gap-1">
                              <Camera className="w-3.5 h-3.5" /> Fotos da Diligência ({dil.fotos.length})
                            </p>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                              {dil.fotos.map((foto, fIdx) => (
                                <img
                                  key={fIdx}
                                  src={foto}
                                  alt="Foto da Diligência"
                                  className="w-20 h-20 object-cover rounded-lg border border-slate-300 shadow-xs"
                                />
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: CERTIDÕES */}
          {activeTab === 'certidoes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Certidões Judiciais Emitidas</h3>
                  <p className="text-xs text-slate-500">Documentos com fé pública assinados pelo oficial</p>
                </div>
                <button
                  onClick={() => onOpenGerarCertidao(mandado)}
                  className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg shadow-xs transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova Certidão
                </button>
              </div>

              {certidoes.length === 0 ? (
                <div className="bg-slate-50 p-8 text-center rounded-xl border border-slate-200 text-slate-500 text-xs">
                  Nenhuma certidão formal lavrada para este processo ainda.
                </div>
              ) : (
                <div className="space-y-4">
                  {certidoes.map((cert) => (
                    <div key={cert.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900">{cert.titulo}</span>
                            <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded uppercase">
                              {cert.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Emitida em {formatDateTimeBR(cert.dataEmissao)} por {cert.oficialNome} ({cert.matricula})
                          </p>
                        </div>

                        <button
                          onClick={() => {
                            const printWindow = window.open('', '_blank');
                            if (printWindow) {
                              printWindow.document.write(`
                                <html>
                                  <head>
                                    <title>${cert.titulo}</title>
                                    <style>
                                      body { font-family: 'Times New Roman', serif; padding: 40px; }
                                    </style>
                                  </head>
                                  <body>
                                    ${cert.conteudoHtml}
                                    <script>window.print();</script>
                                  </body>
                                </html>
                              `);
                              printWindow.document.close();
                            }
                          }}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg text-xs font-semibold flex items-center gap-1 border border-slate-200"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Imprimir / PDF
                        </button>
                      </div>

                      <div 
                        className="p-4 bg-slate-50 rounded-lg text-xs border border-slate-200 overflow-x-auto certidao-paper"
                        dangerouslySetInnerHTML={{ __html: cert.conteudoHtml }}
                      />

                      {cert.assinaturaHash && (
                        <p className="text-[10px] text-slate-400 font-mono">
                          Hash de Integridade: {cert.assinaturaHash}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: HISTÓRICO E AUDITORIA */}
          {activeTab === 'historico' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Trilha de Auditoria & Movimentações</h3>
                <p className="text-xs text-slate-500">Registro imutável em conformidade com as diretrizes do CNJ e LGPD</p>
              </div>

              {historico.length === 0 ? (
                <div className="bg-slate-50 p-8 text-center rounded-xl border border-slate-200 text-slate-500 text-xs">
                  Sem movimentações adicionais registradas.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {historico.map((h) => (
                    <div key={h.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-900">
                          {h.acao}
                        </p>
                        <p className="text-slate-600 text-[11px]">{h.detalhes || 'Sem detalhes'}</p>
                        <p className="text-[10px] text-slate-400">
                          Usuário: <strong>{h.usuarioNome}</strong> ({h.usuarioRole}) • IP: {h.ip || '10.0.0.1'}
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono shrink-0">
                        {formatDateTimeBR(h.dataHora)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            {currentUser.role === 'admin' && (
              <button
                type="button"
                id="btn-excluir-mandado-detail"
                onClick={() => setShowDeleteModal(true)}
                className="px-3 py-2 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Excluir este mandado judicial do sistema"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir Mandado</span>
              </button>
            )}
            <span className="text-[11px] text-slate-500 hidden sm:inline">
              Atualizado em: {formatDateTimeBR(mandado.updatedAt)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isAssigned && (
              <span className="text-[11px] font-medium text-slate-500 bg-slate-200/80 px-2.5 py-1.5 rounded-lg mr-2">
                Modo Consulta (Oficial Responsável: {mandado.oficialNome || 'CEMAN'})
              </span>
            )}
            {isAssigned && (
              <>
                <button
                  onClick={() => onOpenNovaDiligenciaParaMandado(mandado)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  + Nova Diligência
                </button>
                <button
                  onClick={() => onOpenGerarCertidao(mandado)}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileCheck2 className="w-4 h-4" />
                  Gerar Certidão
                </button>
              </>
            )}
          </div>
        </div>

      </div>

      {/* Confirmation Modal for deleting mandado */}
      <ConfirmDeleteMandadoModal
        mandado={mandado}
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirmDelete={async (m) => {
          if (onDeleteMandado) {
            await onDeleteMandado(m);
            onClose();
          }
        }}
      />
    </div>
  );
};
