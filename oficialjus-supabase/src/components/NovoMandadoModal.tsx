import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileText, 
  Plus, 
  Trash2, 
  Calendar, 
  Building, 
  UserCheck, 
  ShieldAlert,
  AlertCircle
} from 'lucide-react';
import { Mandado, Destinatario, User, TipoMandado, PrioridadeMandado, ModalidadeMandado } from '../types';
import { api } from '../services/api';

interface NovoMandadoModalProps {
  users: User[];
  currentUser: User;
  onClose: () => void;
  onSuccess: (mandado: Mandado) => void;
}

export const NovoMandadoModal: React.FC<NovoMandadoModalProps> = ({
  users,
  currentUser,
  onClose,
  onSuccess
}) => {
  const [numeroMandado, setNumeroMandado] = useState('');
  const [numeroProcesso, setNumeroProcesso] = useState('');
  const [tipo, setTipo] = useState<TipoMandado>('citacao');
  const [customTipo, setCustomTipo] = useState('');
  const [modalidades, setModalidades] = useState<ModalidadeMandado[]>([]);
  const [vara, setVara] = useState('1ª Vara Cível');
  const [comarca, setComarca] = useState('São Paulo');
  const [tribunal, setTribunal] = useState('TJSP');
  const [unidadeJudicial, setUnidadeJudicial] = useState('Foro Central Cível João Mendes Júnior');
  
  const todayStr = new Date().toISOString().split('T')[0];
  const [dataExpedicao, setDataExpedicao] = useState(todayStr);
  const [dataRecebimento, setDataRecebimento] = useState(todayStr);
  const [prazoDias, setPrazoDias] = useState<number>(10);
  const [contagemDiasUteis, setContagemDiasUteis] = useState<boolean>(true);
  const [prioridade, setPrioridade] = useState<PrioridadeMandado>('alta');
  const [segredoJustica, setSegredoJustica] = useState(false);
  const [justicaGratuita, setJusticaGratuita] = useState(true);
  const [observacoes, setObservacoes] = useState('');
  const [oficialId, setOficialId] = useState<string>('');
  const [oficialAuxiliarId, setOficialAuxiliarId] = useState<string>('');
  const [cumprimentoConjunto, setCumprimentoConjunto] = useState<boolean>(false);
  const [motivoCumprimentoConjunto, setMotivoCumprimentoConjunto] = useState<string>('');

  useEffect(() => {
    api.getModalidades().then(setModalidades).catch(console.error);
    api.getConfig().then(cfg => {
      if (cfg) {
        if (cfg.varaPadrao) setVara(cfg.varaPadrao);
        if (cfg.comarcaPadrao) setComarca(cfg.comarcaPadrao.replace('Comarca de ', ''));
        if (cfg.tribunalPadrao) {
          const m = cfg.tribunalPadrao.match(/\b([A-Z]{4,5})\b/);
          setTribunal(m ? m[1] : cfg.tribunalPadrao);
        }
        if (cfg.codigoUnidadeJudiciaria) setUnidadeJudicial(cfg.codigoUnidadeJudiciaria);
      }
    }).catch(console.error);
  }, []);

  const handleTipoChange = (newTipo: string) => {
    setTipo(newTipo as TipoMandado);
    const foundMod = modalidades.find(m => m.codigo === newTipo || m.id === newTipo);
    if (foundMod) {
      if (foundMod.prazoPadraoDias) setPrazoDias(foundMod.prazoPadraoDias);
      if (foundMod.prioridadeSugerida) setPrioridade(foundMod.prioridadeSugerida);
    }
  };

  // Destinatários list
  const [destinatarios, setDestinatarios] = useState<Destinatario[]>([
    {
      id: 'dest_init_1',
      nome: '',
      cpfCnpj: '',
      telefone: '',
      email: '',
      cep: '',
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      municipio: 'São Paulo',
      uf: 'SP',
      pontoReferencia: '',
      observacoes: '',
      principal: true
    }
  ]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto-calculate deadline based on receive date and days
  const calculateDataLimite = () => {
    try {
      const d = new Date(dataRecebimento + 'T12:00:00Z');
      let daysAdded = 0;
      let cur = new Date(d);

      if (contagemDiasUteis) {
        while (daysAdded < prazoDias) {
          cur.setDate(cur.getDate() + 1);
          const day = cur.getDay();
          if (day !== 0 && day !== 6) {
            daysAdded++;
          }
        }
      } else {
        cur.setDate(cur.getDate() + prazoDias);
      }

      return cur.toISOString().split('T')[0];
    } catch {
      return todayStr;
    }
  };

  const dataLimiteCalculada = calculateDataLimite();

  const handleAddDestinatario = () => {
    setDestinatarios(prev => [
      ...prev,
      {
        id: `dest_temp_${Date.now()}`,
        nome: '',
        logradouro: '',
        numero: '',
        bairro: '',
        municipio: comarca,
        uf: 'SP',
        principal: false
      }
    ]);
  };

  const handleRemoveDestinatario = (index: number) => {
    if (destinatarios.length === 1) return;
    setDestinatarios(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpdateDestinatario = (index: number, field: keyof Destinatario, value: any) => {
    setDestinatarios(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numeroMandado.trim() || !numeroProcesso.trim()) {
      setErrorMsg('Preencha os números do mandado e do processo.');
      return;
    }

    if (!destinatarios[0]?.nome.trim() || !destinatarios[0]?.logradouro.trim()) {
      setErrorMsg('Informe ao menos o nome e o endereço do destinatário principal.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const targetOficial = users.find(u => u.id === oficialId);
      const targetAuxiliar = users.find(u => u.id === oficialAuxiliarId);

      const payload: Partial<Mandado> = {
        numeroMandado,
        numeroProcesso,
        tipo,
        customTipo: tipo === 'outro' ? customTipo : undefined,
        vara,
        comarca,
        tribunal,
        unidadeJudicial,
        dataExpedicao,
        dataRecebimento,
        dataDistribuicao: oficialId ? todayStr : undefined,
        prazoDias,
        contagemDiasUteis,
        dataLimite: dataLimiteCalculada,
        prioridade,
        status: oficialId ? 'distribuido' : 'recebido',
        oficialId: oficialId || undefined,
        oficialNome: targetOficial?.nome || undefined,
        oficialAuxiliarId: (cumprimentoConjunto && oficialAuxiliarId) ? oficialAuxiliarId : undefined,
        oficialAuxiliarNome: (cumprimentoConjunto && targetAuxiliar) ? targetAuxiliar.nome : undefined,
        cumprimentoConjunto: !!cumprimentoConjunto && !!oficialAuxiliarId,
        motivoCumprimentoConjunto: (cumprimentoConjunto && motivoCumprimentoConjunto) ? motivoCumprimentoConjunto : undefined,
        destinatarios,
        observacoes,
        segredoJustica,
        justicaGratuita
      };

      const created = await api.createMandado(payload);
      onSuccess(created);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao cadastrar mandado.');
    } finally {
      setLoading(false);
    }
  };

  const oficiaisTitulares = users.filter(u => u.role === 'oficial' || u.role === 'admin');
  const oficiaisAuxiliares = users.filter(u => u.role === 'oficial_auxiliar' || u.role === 'oficial');

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto animate-in fade-in">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] my-auto">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Cadastrar Novo Mandado Judicial
            </h2>
            <p className="text-xs text-slate-400">
              Formulário oficial de recebimento e distribuição com cálculo automatizado de prazos
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Identificação Judicial */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-amber-600" />
              1. Identificação do Mandado e Processo
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Número do Mandado *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 0001234-91.2026.8.26.0100/01"
                  value={numeroMandado}
                  onChange={(e) => setNumeroMandado(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-mono focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Número do Processo (CNJ) *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: 1004521-88.2026.8.26.0100"
                  value={numeroProcesso}
                  onChange={(e) => setNumeroProcesso(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-mono focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tipo / Modalidade do Mandado *</label>
                <select
                  value={tipo}
                  onChange={(e) => handleTipoChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-semibold text-slate-800 focus:outline-none"
                >
                  {modalidades.length > 0 ? (
                    modalidades.map((m) => (
                      <option key={m.id} value={m.codigo}>
                        {m.nome} ({m.categoria}) - {m.prazoPadraoDias} dias
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="citacao">Citação</option>
                      <option value="intimacao">Intimação</option>
                      <option value="notificacao">Notificação</option>
                      <option value="penhora">Penhora e Avaliação</option>
                      <option value="busca_apreensao">Busca e Apreensão</option>
                      <option value="avaliacao">Avaliação Judicial</option>
                      <option value="constatacao">Constatação</option>
                      <option value="imissao_posse">Imissão na Posse</option>
                      <option value="despejo">Despejo</option>
                      <option value="prisao">Mandado de Prisão</option>
                      <option value="carta_precatoria">Carta Precatória</option>
                    </>
                  )}
                  <option value="outro">Outro tipo específico...</option>
                </select>
              </div>

              {tipo === 'outro' && (
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-slate-700 mb-1">Especifique o Tipo</label>
                  <input
                    type="text"
                    value={customTipo}
                    onChange={(e) => setCustomTipo(e.target.value)}
                    placeholder="Descrição do tipo de ordem judicial"
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vara Competente</label>
                <input
                  type="text"
                  value={vara}
                  onChange={(e) => setVara(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Comarca</label>
                <input
                  type="text"
                  value={comarca}
                  onChange={(e) => setComarca(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tribunal</label>
                <input
                  type="text"
                  value={tribunal}
                  onChange={(e) => setTribunal(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5"
                />
              </div>

            </div>
          </div>

          {/* 2. Prazos e Prioridades */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-600" />
              2. Controle de Prazos & Prioridade
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Data de Recebimento</label>
                <input
                  type="date"
                  value={dataRecebimento}
                  onChange={(e) => setDataRecebimento(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Prazo para Cumprimento</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={prazoDias}
                    onChange={(e) => setPrazoDias(parseInt(e.target.value) || 1)}
                    className="w-20 bg-slate-50 border border-slate-300 rounded-lg p-2 font-bold text-center"
                  />
                  <span className="text-slate-600">dias</span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Prioridade</label>
                <select
                  value={prioridade}
                  onChange={(e) => setPrioridade(e.target.value as PrioridadeMandado)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 font-semibold"
                >
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente (Plantão Judiciário)</option>
                </select>
              </div>

              <div className="bg-amber-50 p-2.5 rounded-lg border border-amber-200 flex flex-col justify-center">
                <span className="text-[10px] text-amber-800 font-bold uppercase">Data Limite Estimada:</span>
                <span className="text-sm font-bold text-amber-950 font-mono">{dataLimiteCalculada.split('-').reverse().join('/')}</span>
              </div>

            </div>

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={contagemDiasUteis}
                  onChange={(e) => setContagemDiasUteis(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span className="text-slate-700 font-medium">Contagem em dias úteis (Regra Art. 219 CPC)</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={justicaGratuita}
                  onChange={(e) => setJusticaGratuita(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span className="text-slate-700 font-medium">Beneficiário da Justiça Gratuita</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={segredoJustica}
                  onChange={(e) => setSegredoJustica(e.target.checked)}
                  className="w-4 h-4 text-amber-600 rounded"
                />
                <span className="text-slate-700 font-medium">Processo em Segredo de Justiça</span>
              </label>
            </div>
          </div>

          {/* 3. Destinatários */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-amber-600" />
                3. Destinatário(s) da Ordem Judicial
              </h3>
              <button
                type="button"
                onClick={handleAddDestinatario}
                className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Outro Destinatário
              </button>
            </div>

            {destinatarios.map((dest, idx) => (
              <div key={dest.id || idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Destinatário #{idx + 1} {idx === 0 && '(Principal)'}
                  </span>
                  {destinatarios.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveDestinatario(idx)}
                      className="text-rose-600 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nome do citado / intimado"
                      value={dest.nome}
                      onChange={(e) => handleUpdateDestinatario(idx, 'nome', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">CPF / CNPJ</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      value={dest.cpfCnpj || ''}
                      onChange={(e) => handleUpdateDestinatario(idx, 'cpfCnpj', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Logradouro (Rua, Av, etc) *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Av. Paulista"
                      value={dest.logradouro}
                      onChange={(e) => handleUpdateDestinatario(idx, 'logradouro', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Número *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: 1578"
                      value={dest.numero}
                      onChange={(e) => handleUpdateDestinatario(idx, 'numero', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Complemento</label>
                    <input
                      type="text"
                      placeholder="Apto, Bloco, Sala"
                      value={dest.complemento || ''}
                      onChange={(e) => handleUpdateDestinatario(idx, 'complemento', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Bairro *</label>
                    <input
                      type="text"
                      required
                      placeholder="Bela Vista"
                      value={dest.bairro}
                      onChange={(e) => handleUpdateDestinatario(idx, 'bairro', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">CEP</label>
                    <input
                      type="text"
                      placeholder="01310-100"
                      value={dest.cep || ''}
                      onChange={(e) => handleUpdateDestinatario(idx, 'cep', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Ponto de Referência</label>
                    <input
                      type="text"
                      placeholder="Próximo ao metrô / padaria"
                      value={dest.pontoReferencia || ''}
                      onChange={(e) => handleUpdateDestinatario(idx, 'pontoReferencia', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Telefone</label>
                    <input
                      type="text"
                      placeholder="(11) 90000-0000"
                      value={dest.telefone || ''}
                      onChange={(e) => handleUpdateDestinatario(idx, 'telefone', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">E-mail</label>
                    <input
                      type="email"
                      placeholder="destinatario@email.com"
                      value={dest.email || ''}
                      onChange={(e) => handleUpdateDestinatario(idx, 'email', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 4. Distribuição ao Oficial de Justiça & Oficial Auxiliar */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Building className="w-4 h-4 text-amber-600" />
                4. Atribuição do Oficial de Justiça (Titular e Auxiliar)
              </h3>
              <span className="text-[11px] text-slate-500 font-medium">Distribuição CEMAN</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Oficial Titular Responsável
                </label>
                <select
                  value={oficialId}
                  onChange={(e) => setOficialId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Não distribuir agora (Manter na CEMAN) --</option>
                  {oficiaisTitulares.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.nome} (Matrícula: {o.matricula}) {o.role === 'admin' ? '[Admin]' : ''} - {o.zonaAtuacao || 'Central'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Despacho / Instruções do Juízo</label>
                <input
                  type="text"
                  placeholder="Instruções para o oficial (ex: horário especial)"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5"
                />
              </div>
            </div>

            {/* Oficial Auxiliar Option */}
            <div className="bg-indigo-50/50 p-3.5 rounded-xl border border-indigo-200/80 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  <span className="font-bold text-slate-800">Designar Oficial Auxiliar (Cumprimento Conjunto)</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cumprimentoConjunto}
                    onChange={(e) => {
                      setCumprimentoConjunto(e.target.checked);
                      if (!e.target.checked) setOficialAuxiliarId('');
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {cumprimentoConjunto && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Oficial Auxiliar Designado *
                    </label>
                    <select
                      value={oficialAuxiliarId}
                      onChange={(e) => setOficialAuxiliarId(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5 font-medium focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">-- Selecione o Oficial Auxiliar --</option>
                      {oficiaisAuxiliares
                        .filter(a => a.id !== oficialId)
                        .map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.nome} (Matrícula: {o.matricula}) {o.role === 'oficial_auxiliar' ? '[Oficial Auxiliar]' : ''}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Motivo do Cumprimento Conjunto
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Art. 846 CPC (Penhora e Avaliação), Apoio em Área de Risco..."
                      value={motivoCumprimentoConjunto}
                      onChange={(e) => setMotivoCumprimentoConjunto(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg p-2.5"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 text-xs font-bold rounded-xl shadow-md transition-all"
            >
              {loading ? 'Salvando Mandado...' : 'Cadastrar e Salvar Mandado'}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
