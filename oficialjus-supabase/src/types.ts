/**
 * OficialJus - Tipos e Interfaces do Sistema de Gestão para Oficiais de Justiça
 */

export type UserRole = 'admin' | 'oficial' | 'oficial_auxiliar' | 'servidor';

export interface User {
  id: string;
  accountId?: string;
  isSuperAdmin?: boolean;
  nome: string;
  username?: string;
  email: string;
  role: UserRole;
  tipoCargo?: 'titular' | 'auxiliar' | 'gestor' | 'servidor';
  matricula: string;
  comarca: string;
  vara?: string;
  telefone?: string;
  avatar?: string;
  ativo: boolean;
  token?: string;
  zonaAtuacao?: string;
  cnh?: string;
  veiculo?: string;
  contatoEmergencia?: string;
  observacoes?: string;
  createdAt?: string;
}

export type PlanoAssinatura = 'individual' | 'profissional' | 'ceman_tribunal' | 'corporativo';

export type StatusPagamento = 'ativo' | 'pendente' | 'bloqueado' | 'trial' | 'cancelado';

export type FormaPagamento = 'pix' | 'cartao' | 'boleto' | 'empenho_tribunal';

export interface SaasFatura {
  id: string;
  accountId: string;
  numeroFatura: string;
  valor: number;
  dataEmissao: string;
  dataVencimento: string;
  dataPagamento?: string;
  status: 'pago' | 'pendente' | 'vencido' | 'cancelado';
  formaPagamento: FormaPagamento;
  codigoPix?: string;
  codigoBarras?: string;
  comprovanteNumero?: string;
  mesReferencia: string;
}

export interface SaasAccount {
  id: string;
  nome: string;
  razaoSocial?: string;
  documento: string; // CPF ou CNPJ
  responsavelNome: string;
  email: string;
  telefone: string;
  comarca: string;
  vara?: string;
  tribunal?: string;
  plano: PlanoAssinatura;
  valorMensal: number;
  statusPagamento: StatusPagamento;
  formaPagamento: FormaPagamento;
  dataAssinatura: string;
  dataVencimento: string;
  dataProximaFatura: string;
  ultimoPagamento?: string;
  limiteMandados: number;
  limiteUsuarios: number;
  totalMandadosAtivos?: number;
  totalUsuariosAtivos?: number;
  // Métricas Operacionais Detalhadas em Tempo Real
  mandadosCumpridos?: number;
  mandadosPendentes?: number;
  mandadosUrgentes?: number;
  mandadosNegativos?: number;
  taxaCumprimento?: number; // Percentual 0 - 100
  totalDiligencias?: number;
  certidoesEmitidas?: number;
  fotosAnexadas?: number;
  armazenamentoEstimadoMB?: number;
  ultimaAtividade?: string;
  observacoes?: string;
  faturas: SaasFatura[];
  isTrial?: boolean;
  diasTrialRestantes?: number;
  ativo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SaasMasterConfig {
  senhaMasterPadrao: string;
  ultimaAlteracaoSenhaMaster?: string;
  permiteImpersonacaoDireta: boolean;
  notificarAcessosMaster: boolean;
}

export interface ModalidadeMandado {
  id: string;
  codigo: string;
  nome: string;
  descricao?: string;
  categoria: 'Cível' | 'Família' | 'Criminal' | 'Fazenda Pública' | 'Execução Fiscal' | 'Juizados Especiais' | 'Urgência / Plantão' | 'Outro';
  prazoPadraoDias: number;
  prioridadeSugerida: PrioridadeMandado;
  corBadge?: string;
  icone?: string;
  ativo: boolean;
  personalizada?: boolean;
  createdAt?: string;
}

export type TipoMandado = 
  | 'citacao'
  | 'intimacao'
  | 'notificacao'
  | 'penhora'
  | 'busca_apreensao'
  | 'avaliacao'
  | 'constatacao'
  | 'imissao_posse'
  | 'despejo'
  | 'prisao'
  | 'carta_precatoria'
  | 'outro';

export type PrioridadeMandado = 'baixa' | 'media' | 'alta' | 'urgente';

export type StatusMandado = 
  | 'recebido'
  | 'distribuido'
  | 'em_diligencia'
  | 'cumprido'
  | 'negativo'
  | 'vencido'
  | 'devolvido'
  | 'arquivado';

export type StatusPrazo = 'confortavel' | 'atencao' | 'urgente' | 'vencido';

export interface Destinatario {
  id: string;
  mandadoId?: string;
  nome: string;
  cpfCnpj?: string;
  telefone?: string;
  email?: string;
  cep?: string;
  logradouro: string;
  numero: string;
  complemento?: string;
  bairro: string;
  municipio: string;
  uf: string;
  pontoReferencia?: string;
  observacoes?: string;
  principal?: boolean;
}

export type ResultadoDiligencia = 'positiva' | 'negativa';

export type MotivoPositivo = 
  | 'cumprida'
  | 'citado'
  | 'intimado'
  | 'notificado'
  | 'bem_localizado'
  | 'bem_apreendido'
  | 'pessoa_localizada'
  | 'outro';

export type MotivoNegativo = 
  | 'destinatario_ausente'
  | 'endereco_inexistente'
  | 'endereco_incompleto'
  | 'mudou_se'
  | 'recusou_receber'
  | 'pessoa_desconhecida'
  | 'local_fechado'
  | 'impossibilidade_acesso'
  | 'bem_nao_localizado'
  | 'pessoa_nao_localizada'
  | 'outro';

export interface Geolocalizacao {
  latitude: number;
  longitude: number;
  accuracy?: number;
  timestamp?: number;
  enderecoEstimado?: string;
}

export interface Diligencia {
  id: string;
  mandadoId: string;
  numeroMandado?: string;
  numeroProcesso?: string;
  dataHora: string;
  oficialId: string;
  oficialNome: string;
  oficialAuxiliarId?: string;
  oficialAuxiliarNome?: string;
  acompanhadoPor?: string;
  tipoDiligencia: string;
  resultado: ResultadoDiligencia;
  motivoPositivo?: MotivoPositivo;
  motivoNegativo?: MotivoNegativo;
  detalheMotivo?: string;
  pessoaEncontrada?: string;
  pessoaRecebeu?: string;
  docApresentado?: string;
  observacoes: string;
  geolocalizacao?: Geolocalizacao;
  fotos: string[];
  anexos: string[];
  assinaturaDigital?: string; // base64
  certidaoGeradaId?: string;
  createdAt: string;
}

export interface Mandado {
  id: string;
  accountId?: string;
  numeroMandado: string;
  numeroProcesso: string;
  tipo: TipoMandado;
  customTipo?: string;
  vara: string;
  comarca: string;
  tribunal: string;
  unidadeJudicial: string;
  dataExpedicao: string;
  dataRecebimento: string;
  dataDistribuicao?: string;
  prazoDias: number;
  contagemDiasUteis?: boolean;
  dataLimite: string;
  prioridade: PrioridadeMandado;
  status: StatusMandado;
  statusPrazo?: StatusPrazo;
  diasRestantes?: number;
  oficialId?: string;
  oficialNome?: string;
  oficialAuxiliarId?: string;
  oficialAuxiliarNome?: string;
  cumprimentoConjunto?: boolean;
  motivoCumprimentoConjunto?: string;
  distribuidoPorId?: string;
  distribuidoPorNome?: string;
  destinatarios: Destinatario[];
  diligencias?: Diligencia[];
  observacoes?: string;
  segredoJustica?: boolean;
  justicaGratuita?: boolean;
  createdById?: string;
  createdAt: string;
  updatedAt: string;
}

export type StatusCartaPrecatoria = 
  | 'recebida'
  | 'distribuida'
  | 'em_diligencia'
  | 'cumprida'
  | 'negativa'
  | 'devolvida'
  | 'vencida';

export interface CartaPrecatoria {
  id: string;
  accountId?: string;
  numeroCarta: string;
  processoOrigem: string;
  juizoDeprecante: string;
  juizoDeprecado: string;
  comarcaOrigem: string;
  comarcaDestino: string;
  dataRecebimento: string;
  prazoDias: number;
  dataLimite: string;
  objeto: string;
  destinatarioNome: string;
  destinatarioEndereco: string;
  oficialId?: string;
  oficialNome?: string;
  oficialAuxiliarId?: string;
  oficialAuxiliarNome?: string;
  status: StatusCartaPrecatoria;
  dataCumprimento?: string;
  resultado?: 'positiva' | 'negativa' | 'parcial';
  observacoes?: string;
  anexos: string[];
  createdAt: string;
  updatedAt: string;
}

export type TipoAudiencia = 'conciliacao' | 'instrucao' | 'custodia' | 'juri' | 'outra';

export interface Audiencia {
  id: string;
  accountId?: string;
  processo: string;
  numeroMandadoRelacionado?: string;
  mandadoId?: string;
  dataHora: string;
  local: string;
  vara: string;
  comarca: string;
  tipoAudiencia: TipoAudiencia;
  oficialId?: string;
  oficialNome?: string;
  observacoes?: string;
  alertDays: number[]; // e.g. [7, 3, 1, 0.08] (0.08 = 2h)
  status: 'agendada' | 'realizada' | 'cancelada';
  createdAt: string;
}

export type TipoCertidao = 
  | 'cumprimento_positivo'
  | 'cumprimento_negativo'
  | 'penhora'
  | 'busca_apreensao'
  | 'constatacao'
  | 'imissao_posse'
  | 'generica';

export interface Certidao {
  id: string;
  accountId?: string;
  mandadoId: string;
  numeroMandado: string;
  numeroProcesso: string;
  diligenciaId?: string;
  tipo?: 'cumprimento' | 'nao_cumprimento' | 'generica';
  tipoCertidao?: TipoCertidao;
  titulo: string;
  conteudoHtml: string;
  conteudoTexto: string;
  dataEmissao: string;
  oficialId: string;
  oficialNome: string;
  matricula: string;
  comarca?: string;
  vara?: string;
  status: 'minuta' | 'assinada' | 'juntada' | 'lavrada';
  assinaturaHash?: string;
}

export type TipoAlerta = 
  | 'prazo_vencido'
  | 'prazo_urgente'
  | 'prazo_proximo'
  | 'audiencia_proxima'
  | 'novo_mandado'
  | 'nova_distribuicao'
  | 'sem_diligencia'
  | 'carta_vencendo'
  | 'pagamento_pendente'
  | 'assinatura_vencendo';

export interface NotificacaoAlerta {
  id: string;
  accountId?: string;
  userId?: string;
  tipo: TipoAlerta;
  titulo: string;
  mensagem: string;
  mandadoId?: string;
  cartaId?: string;
  audienciaId?: string;
  lida: boolean;
  prioridade: 'critica' | 'alta' | 'media' | 'baixa';
  dataCriacao: string;
}

export interface HistoricoAuditoria {
  id: string;
  accountId?: string;
  mandadoId?: string;
  cartaId?: string;
  userId: string;
  usuarioNome: string;
  usuarioRole: UserRole;
  dataHora: string;
  acao: string;
  campoAlterado?: string;
  valorAnterior?: string;
  valorNovo?: string;
  detalhes?: string;
  ip?: string;
}

export interface RelatorioMetricas {
  totalMandados: number;
  totalPendentes: number;
  totalCumpridos: number;
  totalNegativos: number;
  totalVencidos: number;
  totalVencendoHojeOuAmanha: number;
  totalCartasPendentes: number;
  totalAudienciasProximas: number;
  totalDiligenciasMes: number;
  taxaSucessoPositivas: number; // percentual
  mandadosPorTipo: { tipo: string; count: number }[];
  mandadosPorStatus: { status: string; count: number }[];
  diligenciasPorDia: { data: string; positivas: number; negativas: number }[];
  produtividadePorOficial: { 
    oficialId: string; 
    oficialNome: string; 
    totalRecebidos: number; 
    cumpridos: number; 
    negativos: number; 
    pendentes: number;
    taxaCumprimento: number;
  }[];
  // SaaS Master Overview
  totalContasSaas?: number;
  mrrTotal?: number;
  contasAtivas?: number;
  contasPendentes?: number;
  contasBloqueadas?: number;
  contasTrial?: number;
}

export interface UserConfig {
  alertaDiasAntes: number;
  notificacaoSom: boolean;
  notificacaoPush: boolean;
  notificacaoEmail: boolean;
  geolocalizacaoAutomatica: boolean;
  // Informações Fixas da Vara Competente & Dados do Juízo
  varaPadrao?: string;
  comarcaPadrao?: string;
  tribunalPadrao?: string;
  juizTitularPadrao?: string;
  cemanPadrao?: string;
  codigoUnidadeJudiciaria?: string;
  enderecoForum?: string;
  telefoneVara?: string;
  emailVara?: string;
}
