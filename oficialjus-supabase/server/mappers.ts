import {
  User, Mandado, Destinatario, Diligencia, CartaPrecatoria, Audiencia, Certidao,
  NotificacaoAlerta, HistoricoAuditoria, ModalidadeMandado, UserConfig, SaasAccount, SaasFatura
} from '../src/types';

const iso = (v: any) => (v ? new Date(v).toISOString() : v);
const dateOnly = (v: any) => (v ? new Date(v).toISOString().split('T')[0] : v);

export function mapUser(row: any): User {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    isSuperAdmin: row.is_super_admin ?? undefined,
    nome: row.nome,
    username: row.username ?? undefined,
    email: row.email,
    role: row.role,
    tipoCargo: row.tipo_cargo ?? undefined,
    matricula: row.matricula,
    comarca: row.comarca,
    vara: row.vara ?? undefined,
    telefone: row.telefone ?? undefined,
    avatar: row.avatar ?? undefined,
    ativo: row.ativo,
    zonaAtuacao: row.zona_atuacao ?? undefined,
    cnh: row.cnh ?? undefined,
    veiculo: row.veiculo ?? undefined,
    contatoEmergencia: row.contato_emergencia ?? undefined,
    observacoes: row.observacoes ?? undefined,
    createdAt: iso(row.created_at)
  };
}

export function mapDestinatario(row: any): Destinatario {
  return {
    id: row.id,
    mandadoId: row.mandado_id ?? undefined,
    nome: row.nome,
    cpfCnpj: row.cpf_cnpj ?? undefined,
    telefone: row.telefone ?? undefined,
    email: row.email ?? undefined,
    cep: row.cep ?? undefined,
    logradouro: row.logradouro,
    numero: row.numero,
    complemento: row.complemento ?? undefined,
    bairro: row.bairro,
    municipio: row.municipio,
    uf: row.uf,
    pontoReferencia: row.ponto_referencia ?? undefined,
    observacoes: row.observacoes ?? undefined,
    principal: row.principal ?? undefined
  };
}

export function mapMandado(row: any, destinatarios: Destinatario[] = [], diligencias: Diligencia[] = []): Mandado {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    numeroMandado: row.numero_mandado,
    numeroProcesso: row.numero_processo,
    tipo: row.tipo,
    customTipo: row.custom_tipo ?? undefined,
    vara: row.vara,
    comarca: row.comarca,
    tribunal: row.tribunal,
    unidadeJudicial: row.unidade_judicial,
    dataExpedicao: dateOnly(row.data_expedicao),
    dataRecebimento: dateOnly(row.data_recebimento),
    dataDistribuicao: row.data_distribuicao ? dateOnly(row.data_distribuicao) : undefined,
    prazoDias: row.prazo_dias,
    contagemDiasUteis: row.contagem_dias_uteis ?? undefined,
    dataLimite: dateOnly(row.data_limite),
    prioridade: row.prioridade,
    status: row.status,
    oficialId: row.oficial_id ?? undefined,
    oficialNome: row.oficial_nome ?? undefined,
    oficialAuxiliarId: row.oficial_auxiliar_id ?? undefined,
    oficialAuxiliarNome: row.oficial_auxiliar_nome ?? undefined,
    cumprimentoConjunto: row.cumprimento_conjunto ?? undefined,
    motivoCumprimentoConjunto: row.motivo_cumprimento_conjunto ?? undefined,
    distribuidoPorId: row.distribuido_por_id ?? undefined,
    distribuidoPorNome: row.distribuido_por_nome ?? undefined,
    destinatarios,
    diligencias,
    observacoes: row.observacoes ?? undefined,
    segredoJustica: row.segredo_justica ?? undefined,
    justicaGratuita: row.justica_gratuita ?? undefined,
    createdById: row.created_by_id ?? undefined,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at)
  };
}

export function mapDiligencia(row: any): Diligencia {
  return {
    id: row.id,
    mandadoId: row.mandado_id,
    numeroMandado: row.numero_mandado ?? undefined,
    numeroProcesso: row.numero_processo ?? undefined,
    dataHora: iso(row.data_hora),
    oficialId: row.oficial_id,
    oficialNome: row.oficial_nome,
    oficialAuxiliarId: row.oficial_auxiliar_id ?? undefined,
    oficialAuxiliarNome: row.oficial_auxiliar_nome ?? undefined,
    acompanhadoPor: row.acompanhado_por ?? undefined,
    tipoDiligencia: row.tipo_diligencia,
    resultado: row.resultado,
    motivoPositivo: row.motivo_positivo ?? undefined,
    motivoNegativo: row.motivo_negativo ?? undefined,
    detalheMotivo: row.detalhe_motivo ?? undefined,
    pessoaEncontrada: row.pessoa_encontrada ?? undefined,
    pessoaRecebeu: row.pessoa_recebeu ?? undefined,
    docApresentado: row.doc_apresentado ?? undefined,
    observacoes: row.observacoes,
    geolocalizacao: row.geolocalizacao ?? undefined,
    fotos: row.fotos ?? [],
    anexos: row.anexos ?? [],
    assinaturaDigital: row.assinatura_digital ?? undefined,
    certidaoGeradaId: row.certidao_gerada_id ?? undefined,
    createdAt: iso(row.created_at)
  };
}

export function mapCarta(row: any): CartaPrecatoria {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    numeroCarta: row.numero_carta,
    processoOrigem: row.processo_origem,
    juizoDeprecante: row.juizo_deprecante,
    juizoDeprecado: row.juizo_deprecado,
    comarcaOrigem: row.comarca_origem,
    comarcaDestino: row.comarca_destino,
    dataRecebimento: dateOnly(row.data_recebimento),
    prazoDias: row.prazo_dias,
    dataLimite: dateOnly(row.data_limite),
    objeto: row.objeto,
    destinatarioNome: row.destinatario_nome,
    destinatarioEndereco: row.destinatario_endereco,
    oficialId: row.oficial_id ?? undefined,
    oficialNome: row.oficial_nome ?? undefined,
    oficialAuxiliarId: row.oficial_auxiliar_id ?? undefined,
    oficialAuxiliarNome: row.oficial_auxiliar_nome ?? undefined,
    status: row.status,
    dataCumprimento: row.data_cumprimento ? dateOnly(row.data_cumprimento) : undefined,
    resultado: row.resultado ?? undefined,
    observacoes: row.observacoes ?? undefined,
    anexos: row.anexos ?? [],
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at)
  };
}

export function mapAudiencia(row: any): Audiencia {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    processo: row.processo,
    numeroMandadoRelacionado: row.numero_mandado_relacionado ?? undefined,
    mandadoId: row.mandado_id ?? undefined,
    dataHora: iso(row.data_hora),
    local: row.local,
    vara: row.vara,
    comarca: row.comarca,
    tipoAudiencia: row.tipo_audiencia,
    oficialId: row.oficial_id ?? undefined,
    oficialNome: row.oficial_nome ?? undefined,
    observacoes: row.observacoes ?? undefined,
    alertDays: row.alert_days ?? [7, 3, 1],
    status: row.status,
    createdAt: iso(row.created_at)
  };
}

export function mapCertidao(row: any): Certidao {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    mandadoId: row.mandado_id,
    numeroMandado: row.numero_mandado ?? '',
    numeroProcesso: row.numero_processo ?? '',
    diligenciaId: row.diligencia_id ?? undefined,
    tipo: row.tipo ?? undefined,
    tipoCertidao: row.tipo_certidao ?? undefined,
    titulo: row.titulo,
    conteudoHtml: row.conteudo_html,
    conteudoTexto: row.conteudo_texto,
    dataEmissao: iso(row.data_emissao),
    oficialId: row.oficial_id,
    oficialNome: row.oficial_nome,
    matricula: row.matricula,
    comarca: row.comarca ?? undefined,
    vara: row.vara ?? undefined,
    status: row.status,
    assinaturaHash: row.assinatura_hash ?? undefined
  };
}

export function mapNotificacao(row: any): NotificacaoAlerta {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    userId: row.user_id ?? undefined,
    tipo: row.tipo,
    titulo: row.titulo,
    mensagem: row.mensagem,
    mandadoId: row.mandado_id ?? undefined,
    cartaId: row.carta_id ?? undefined,
    audienciaId: row.audiencia_id ?? undefined,
    lida: row.lida,
    prioridade: row.prioridade,
    dataCriacao: iso(row.data_criacao)
  };
}

export function mapHistorico(row: any): HistoricoAuditoria {
  return {
    id: row.id,
    accountId: row.account_id ?? undefined,
    mandadoId: row.mandado_id ?? undefined,
    cartaId: row.carta_id ?? undefined,
    userId: row.user_id,
    usuarioNome: row.usuario_nome,
    usuarioRole: row.usuario_role,
    dataHora: iso(row.data_hora),
    acao: row.acao,
    campoAlterado: row.campo_alterado ?? undefined,
    valorAnterior: row.valor_anterior ?? undefined,
    valorNovo: row.valor_novo ?? undefined,
    detalhes: row.detalhes ?? undefined,
    ip: row.ip ?? undefined
  };
}

export function mapModalidade(row: any): ModalidadeMandado {
  return {
    id: row.id,
    codigo: row.codigo,
    nome: row.nome,
    descricao: row.descricao ?? undefined,
    categoria: row.categoria,
    prazoPadraoDias: row.prazo_padrao_dias,
    prioridadeSugerida: row.prioridade_sugerida,
    corBadge: row.cor_badge ?? undefined,
    icone: row.icone ?? undefined,
    ativo: row.ativo,
    personalizada: row.personalizada ?? undefined,
    createdAt: iso(row.created_at)
  };
}

export function mapUserConfig(row: any): UserConfig {
  return {
    alertaDiasAntes: row.alerta_dias_antes,
    notificacaoSom: row.notificacao_som,
    notificacaoPush: row.notificacao_push,
    notificacaoEmail: row.notificacao_email,
    geolocalizacaoAutomatica: row.geolocalizacao_automatica,
    varaPadrao: row.vara_padrao ?? undefined,
    comarcaPadrao: row.comarca_padrao ?? undefined,
    tribunalPadrao: row.tribunal_padrao ?? undefined,
    juizTitularPadrao: row.juiz_titular_padrao ?? undefined,
    cemanPadrao: row.ceman_padrao ?? undefined,
    codigoUnidadeJudiciaria: row.codigo_unidade_judiciaria ?? undefined,
    enderecoForum: row.endereco_forum ?? undefined,
    telefoneVara: row.telefone_vara ?? undefined,
    emailVara: row.email_vara ?? undefined
  };
}

export function mapFatura(row: any): SaasFatura {
  return {
    id: row.id,
    accountId: row.account_id,
    numeroFatura: row.numero_fatura,
    valor: Number(row.valor),
    dataEmissao: iso(row.data_emissao),
    dataVencimento: iso(row.data_vencimento),
    dataPagamento: row.data_pagamento ? iso(row.data_pagamento) : undefined,
    status: row.status,
    formaPagamento: row.forma_pagamento,
    codigoPix: row.codigo_pix ?? undefined,
    codigoBarras: row.codigo_barras ?? undefined,
    comprovanteNumero: row.comprovante_numero ?? undefined,
    mesReferencia: row.mes_referencia
  };
}

export function mapAccount(row: any, faturas: SaasFatura[] = []): SaasAccount {
  return {
    id: row.id,
    nome: row.nome,
    razaoSocial: row.razao_social ?? undefined,
    documento: row.documento,
    responsavelNome: row.responsavel_nome,
    email: row.email,
    telefone: row.telefone,
    comarca: row.comarca,
    vara: row.vara ?? undefined,
    tribunal: row.tribunal ?? undefined,
    plano: row.plano,
    valorMensal: Number(row.valor_mensal),
    statusPagamento: row.status_pagamento,
    formaPagamento: row.forma_pagamento,
    dataAssinatura: iso(row.data_assinatura),
    dataVencimento: iso(row.data_vencimento),
    dataProximaFatura: iso(row.data_proxima_fatura),
    ultimoPagamento: row.ultimo_pagamento ? iso(row.ultimo_pagamento) : undefined,
    limiteMandados: row.limite_mandados,
    limiteUsuarios: row.limite_usuarios,
    observacoes: row.observacoes ?? undefined,
    isTrial: row.is_trial ?? undefined,
    diasTrialRestantes: row.dias_trial_restantes ?? undefined,
    faturas,
    ativo: row.ativo,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at)
  };
}
