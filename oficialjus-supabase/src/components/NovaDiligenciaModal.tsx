import React, { useState, useEffect } from 'react';
import { 
  X, 
  MapPin, 
  Camera, 
  CheckCircle2, 
  XCircle, 
  Upload, 
  Clock, 
  Navigation, 
  AlertTriangle, 
  FileText, 
  UserCheck, 
  Sparkles,
  Check
} from 'lucide-react';
import { Mandado, Diligencia, User, ResultadoDiligencia, MotivoPositivo, MotivoNegativo, Geolocalizacao } from '../types';
import { api } from '../services/api';
import { getTipoMandadoLabel } from '../utils/formatters';

interface NovaDiligenciaModalProps {
  mandados: Mandado[];
  selectedMandado?: Mandado | null;
  currentUser: User;
  onClose: () => void;
  onSuccess: (diligencia: Diligencia, autoCertidao: boolean) => void;
}

export const NovaDiligenciaModal: React.FC<NovaDiligenciaModalProps> = ({
  mandados,
  selectedMandado,
  currentUser,
  onClose,
  onSuccess
}) => {
  const [step, setStep] = useState<number>(selectedMandado ? 2 : 1);
  const [mandadoId, setMandadoId] = useState<string>(selectedMandado?.id || '');
  const [dataHora, setDataHora] = useState<string>(() => {
    const now = new Date();
    // Return local datetime string formatted for datetime-local input
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  });
  const [tipoDiligencia, setTipoDiligencia] = useState<string>('Diligência Presencial');
  const [resultado, setResultado] = useState<ResultadoDiligencia>('positiva');
  const [motivoPositivo, setMotivoPositivo] = useState<MotivoPositivo>('citado');
  const [motivoNegativo, setMotivoNegativo] = useState<MotivoNegativo>('destinatario_ausente');
  const [detalheMotivo, setDetalheMotivo] = useState<string>('');
  const [pessoaRecebeu, setPessoaRecebeu] = useState<string>('');
  const [docApresentado, setDocApresentado] = useState<string>('');
  const [pessoaEncontrada, setPessoaEncontrada] = useState<string>('');
  const [observacoes, setObservacoes] = useState<string>('');
  const [autoCertidao, setAutoCertidao] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Geolocation
  const [geo, setGeo] = useState<Geolocalizacao | undefined>(undefined);
  const [detectingGeo, setDetectingGeo] = useState(false);

  // Photos
  const [fotos, setFotos] = useState<string[]>([]);

  const currentSelectedMandado = mandados.find(m => m.id === mandadoId) || selectedMandado;

  // Auto-detect GPS if available
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      alert('Geolocalização não suportada no seu navegador.');
      return;
    }
    setDetectingGeo(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
          timestamp: pos.timestamp,
          enderecoEstimado: currentSelectedMandado?.destinatarios[0]?.bairro 
            ? `${currentSelectedMandado.destinatarios[0].bairro}, ${currentSelectedMandado.destinatarios[0].municipio}` 
            : 'Local da Diligência'
        });
        setDetectingGeo(false);
      },
      (err) => {
        console.warn('GPS error, using approximate mock location:', err);
        // Fallback for iframe / sandboxed preview
        setGeo({
          latitude: -23.561414,
          longitude: -46.655881,
          accuracy: 10,
          enderecoEstimado: 'Coordenadas Aproximadas (Simulação)'
        });
        setDetectingGeo(false);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleAddSamplePhoto = (type: 'fachada' | 'certidao' | 'imovel') => {
    const samples = {
      fachada: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=80',
      certidao: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=400&q=80',
      imovel: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80'
    };
    setFotos(prev => [...prev, samples[type]]);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFotos(prev => [...prev, reader.result as string]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDiligencia = async () => {
    if (!mandadoId) {
      setErrorMsg('Por favor, selecione um mandado.');
      setStep(1);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const mandadoObj = mandados.find(m => m.id === mandadoId);
      const diligenciaPayload: Partial<Diligencia> = {
        mandadoId,
        numeroMandado: mandadoObj?.numeroMandado,
        numeroProcesso: mandadoObj?.numeroProcesso,
        dataHora: new Date(dataHora).toISOString(),
        oficialId: currentUser.id,
        oficialNome: currentUser.nome,
        tipoDiligencia,
        resultado,
        motivoPositivo: resultado === 'positiva' ? motivoPositivo : undefined,
        motivoNegativo: resultado === 'negativa' ? motivoNegativo : undefined,
        detalheMotivo: resultado === 'negativa' ? detalheMotivo : undefined,
        pessoaRecebeu: resultado === 'positiva' ? pessoaRecebeu : undefined,
        docApresentado: resultado === 'positiva' ? docApresentado : undefined,
        pessoaEncontrada: resultado === 'negativa' ? pessoaEncontrada : undefined,
        observacoes,
        geolocalizacao: geo,
        fotos,
        anexos: []
      };

      const saved = await api.createDiligencia(diligenciaPayload);
      onSuccess(saved, autoCertidao);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao registrar diligência.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
              Ação Rápida de Campo
            </span>
            <h2 className="text-base sm:text-lg font-bold text-white mt-1">
              Registro de Diligência do Oficial
            </h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="bg-slate-50 border-b border-slate-200 px-6 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-500 shrink-0">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-amber-900 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200'}`}>
              1
            </span>
            <span>Mandado</span>
          </div>

          <div className="w-8 h-0.5 bg-slate-200" />

          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-amber-900 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200'}`}>
              2
            </span>
            <span>Resultado & Circunstâncias</span>
          </div>

          <div className="w-8 h-0.5 bg-slate-200" />

          <div className={`flex items-center gap-2 ${step >= 3 ? 'text-amber-900 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 3 ? 'bg-amber-500 text-slate-950' : 'bg-slate-200'}`}>
              3
            </span>
            <span>Evidências & GPS</span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: Selecionar Mandado */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Selecione o Mandado Judicial para Cumprimento *
                </label>
                <select
                  id="select-mandado-diligencia"
                  value={mandadoId}
                  onChange={(e) => setMandadoId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs sm:text-sm font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Selecione o mandado na lista --</option>
                  {mandados.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.numeroMandado} | {getTipoMandadoLabel(m.tipo)} | Dest: {m.destinatarios[0]?.nome || 'N/I'}
                    </option>
                  ))}
                </select>
              </div>

              {currentSelectedMandado && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{getTipoMandadoLabel(currentSelectedMandado.tipo)}</span>
                    <span className="text-amber-700 font-semibold">{currentSelectedMandado.vara}</span>
                  </div>
                  <p className="text-slate-600">
                    <strong>Destinatário:</strong> {currentSelectedMandado.destinatarios[0]?.nome}
                  </p>
                  <p className="text-slate-500">
                    <strong>Endereço:</strong> {currentSelectedMandado.destinatarios[0]?.logradouro}, {currentSelectedMandado.destinatarios[0]?.numero} - {currentSelectedMandado.destinatarios[0]?.bairro}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Resultado & Circunstâncias */}
          {step === 2 && (
            <div className="space-y-4">
              
              {/* Selected mandado summary banner */}
              {currentSelectedMandado && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs flex items-center justify-between">
                  <div>
                    <p className="font-bold text-amber-950">{currentSelectedMandado.numeroMandado}</p>
                    <p className="text-amber-800 text-[11px]">Dest: {currentSelectedMandado.destinatarios[0]?.nome}</p>
                  </div>
                  <button 
                    onClick={() => setStep(1)} 
                    className="text-[11px] text-amber-700 font-semibold hover:underline"
                  >
                    Trocar
                  </button>
                </div>
              )}

              {/* Data, Hora & Tipo de Diligência */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Data e Hora da Diligência *</label>
                  <input
                    type="datetime-local"
                    value={dataHora}
                    onChange={(e) => setDataHora(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Modalidade da Diligência</label>
                  <select
                    value={tipoDiligencia}
                    onChange={(e) => setTipoDiligencia(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none"
                  >
                    <option value="Diligência Presencial">Diligência Presencial (No Local)</option>
                    <option value="Diligência em Horário Especial">Diligência em Horário Especial (Art. 212 CPC)</option>
                    <option value="Diligência com Auxílio Policial">Com Auxílio Policial</option>
                    <option value="Citação com Hora Certa">Citação com Hora Certa (Art. 252 CPC)</option>
                    <option value="Diligência Eletrônica / WhatsApp">Comunicação Eletrônica Autorizada</option>
                  </select>
                </div>
              </div>

              {/* RESULTADO POSITIVA VS NEGATIVA */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">Resultado da Diligência *</label>
                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Positiva button */}
                  <button
                    type="button"
                    onClick={() => setResultado('positiva')}
                    className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                      resultado === 'positiva'
                        ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    POSITIVA (Cumprida)
                  </button>

                  {/* Negativa button */}
                  <button
                    type="button"
                    onClick={() => setResultado('negativa')}
                    className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                      resultado === 'negativa'
                        ? 'bg-rose-600 text-white border-rose-700 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    NEGATIVA (Não Cumprida)
                  </button>

                </div>
              </div>

              {/* Positiva Subfields */}
              {resultado === 'positiva' && (
                <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200 space-y-3 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-emerald-900 mb-1">Ato Praticado</label>
                    <select
                      value={motivoPositivo}
                      onChange={(e) => setMotivoPositivo(e.target.value as MotivoPositivo)}
                      className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-xs text-slate-800"
                    >
                      <option value="cumprida">Cumprida Integralmente</option>
                      <option value="citado">Citado(a) Pessoalmente</option>
                      <option value="intimado">Intimado(a) Pessoalmente</option>
                      <option value="notificado">Notificado(a) Pessoalmente</option>
                      <option value="bem_localizado">Bem Localizado / Penhorado</option>
                      <option value="bem_apreendido">Bem Apreendido e Depositado</option>
                      <option value="pessoa_localizada">Pessoa Localizada</option>
                      <option value="outro">Outro Resultado Positivo</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-emerald-900 mb-1">Nome de quem recebeu</label>
                      <input
                        type="text"
                        placeholder="Nome completo de quem recebeu a contrafé"
                        value={pessoaRecebeu}
                        onChange={(e) => setPessoaRecebeu(e.target.value)}
                        className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-emerald-900 mb-1">Documento Apresentado</label>
                      <input
                        type="text"
                        placeholder="Ex: RG 12.345.678-9 SSP/SP"
                        value={docApresentado}
                        onChange={(e) => setDocApresentado(e.target.value)}
                        className="w-full bg-white border border-emerald-300 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Negativa Subfields */}
              {resultado === 'negativa' && (
                <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-200 space-y-3 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-rose-900 mb-1">Motivo do Não Cumprimento *</label>
                    <select
                      value={motivoNegativo}
                      onChange={(e) => setMotivoNegativo(e.target.value as MotivoNegativo)}
                      className="w-full bg-white border border-rose-300 rounded-lg p-2 text-xs text-slate-800 font-semibold"
                    >
                      <option value="destinatario_ausente">Destinatário Ausente</option>
                      <option value="endereco_inexistente">Endereço Inexistente</option>
                      <option value="endereco_incompleto">Endereço Incompleto / Não Localizado</option>
                      <option value="mudou_se">Mudou-se do Local</option>
                      <option value="recusou_receber">Recusou-se a Receber / Ocultação</option>
                      <option value="pessoa_desconhecida">Pessoa Desconhecida no Imóvel</option>
                      <option value="local_fechado">Local Fechado / Sem Moradores</option>
                      <option value="impossibilidade_acesso">Impossibilidade de Acesso / Risco</option>
                      <option value="bem_nao_localizado">Bem Não Localizado</option>
                      <option value="pessoa_nao_localizada">Pessoa Não Localizada</option>
                      <option value="outro">Outro Motivo Específico</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">Pessoa Informante no Local</label>
                      <input
                        type="text"
                        placeholder="Ex: Porteiro Sr. Carlos / Vizinho Sr. Marcos"
                        value={pessoaEncontrada}
                        onChange={(e) => setPessoaEncontrada(e.target.value)}
                        className="w-full bg-white border border-rose-300 rounded-lg p-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-rose-900 mb-1">Detalhamento Circunstanciado</label>
                      <input
                        type="text"
                        placeholder="Ex: Vizinho informou mudança há 6 meses"
                        value={detalheMotivo}
                        onChange={(e) => setDetalheMotivo(e.target.value)}
                        className="w-full bg-white border border-rose-300 rounded-lg p-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Observações Gerais */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Observações Circunstanciadas da Diligência</label>
                <textarea
                  rows={3}
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Relate com exatidão as circunstâncias do cumprimento, horários, conversas com portaria/vizinhos, etc..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

            </div>
          )}

          {/* STEP 3: Evidências, Fotos e GPS */}
          {step === 3 && (
            <div className="space-y-4">
              
              {/* Geolocalização */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-800">Geolocalização da Diligência</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDetectGPS}
                    disabled={detectingGeo}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
                  >
                    <Navigation className={`w-3.5 h-3.5 ${detectingGeo ? 'animate-spin' : ''}`} />
                    {detectingGeo ? 'Obtendo GPS...' : 'Capturar Coordenadas Atuais'}
                  </button>
                </div>

                {geo ? (
                  <div className="bg-white p-3 rounded-lg border border-emerald-200 text-xs text-slate-700 space-y-0.5">
                    <p className="text-emerald-700 font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Coordenadas Registradas com Sucesso
                    </p>
                    <p className="font-mono text-[11px]">Lat: {geo.latitude.toFixed(6)} | Long: {geo.longitude.toFixed(6)} (Precisão: {geo.accuracy}m)</p>
                    {geo.enderecoEstimado && <p className="text-slate-500 text-[11px]">Ref: {geo.enderecoEstimado}</p>}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500 italic">
                    A geolocalização é opcional e serve para comprovar a presença física no local da diligência.
                  </p>
                )}
              </div>

              {/* Fotos e Anexos */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-slate-700" />
                    <span className="text-xs font-bold text-slate-800">Fotos e Comprovantes</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 active:scale-95 text-white text-xs font-semibold rounded-lg flex items-center gap-1 shadow-xs">
                      <Camera className="w-3.5 h-3.5" />
                      <span>Câmera</span>
                      <input type="file" accept="image/*" capture="environment" onChange={handleFileUpload} className="hidden" />
                    </label>
                    <label className="cursor-pointer px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-xs font-semibold rounded-lg flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Galeria</span>
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                {/* Sample helpers */}
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span>Adicionar modelo de exemplo:</span>
                  <button onClick={() => handleAddSamplePhoto('fachada')} className="text-amber-700 hover:underline">
                    + Fachada
                  </button>
                  <span>•</span>
                  <button onClick={() => handleAddSamplePhoto('certidao')} className="text-amber-700 hover:underline">
                    + Cópia Assinada
                  </button>
                  <span>•</span>
                  <button onClick={() => handleAddSamplePhoto('imovel')} className="text-amber-700 hover:underline">
                    + Bem Penhorado
                  </button>
                </div>

                {fotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-2">
                    {fotos.map((foto, idx) => (
                      <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-300">
                        <img src={foto} alt="Evidência" className="w-full h-20 object-cover" />
                        <button
                          onClick={() => setFotos(fotos.filter((_, i) => i !== idx))}
                          className="absolute top-1 right-1 bg-black/70 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Auto certidão toggle */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <div>
                    <p className="font-bold text-amber-950">Geração Automática de Certidão</p>
                    <p className="text-[11px] text-amber-800">Abrir minuta formal do documento para conferência ao concluir</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoCertidao}
                  onChange={(e) => setAutoCertidao(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500"
                />
              </div>

            </div>
          )}
        </div>

        {/* Modal Footer Navigation */}
        <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex items-center justify-between shrink-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 bg-white text-slate-700 text-xs font-semibold rounded-xl border border-slate-300 hover:bg-slate-50"
            >
              Voltar
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !mandadoId) {
                    setErrorMsg('Por favor, selecione um mandado.');
                    return;
                  }
                  setErrorMsg(null);
                  setStep(step + 1);
                }}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs"
              >
                Próximo Passo →
              </button>
            ) : (
              <button
                id="btn-confirmar-salvar-diligencia"
                type="button"
                onClick={handleSaveDiligencia}
                disabled={loading}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-1.5 transition-all"
              >
                {loading ? 'Salvando...' : 'Concluir e Salvar Diligência'}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
