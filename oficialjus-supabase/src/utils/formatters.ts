import { PrioridadeMandado, StatusMandado, StatusPrazo, TipoMandado } from '../types';

export function formatCNJ(value: string): string {
  const clean = value.replace(/\D/g, '');
  if (clean.length === 20) {
    return `${clean.slice(0, 7)}-${clean.slice(7, 9)}.${clean.slice(9, 13)}.${clean.slice(13, 14)}.${clean.slice(14, 16)}.${clean.slice(16, 20)}`;
  }
  return value;
}

export function formatCPFCNPJ(value: string): string {
  const clean = value.replace(/\D/g, '');
  if (clean.length === 11) {
    return `${clean.slice(0, 3)}.${clean.slice(3, 6)}.${clean.slice(6, 9)}-${clean.slice(9, 11)}`;
  }
  if (clean.length === 14) {
    return `${clean.slice(0, 2)}.${clean.slice(2, 5)}.${clean.slice(5, 8)}/${clean.slice(8, 12)}-${clean.slice(12, 14)}`;
  }
  return value;
}

export function formatCEP(value: string): string {
  const clean = value.replace(/\D/g, '');
  if (clean.length === 8) {
    return `${clean.slice(0, 5)}-${clean.slice(5, 8)}`;
  }
  return value;
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const parts = dateStr.split('T')[0].split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR');
  } catch {
    return dateStr;
  }
}

export function formatDateTimeBR(dateStr: string): string {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
}

export function getTipoMandadoLabel(tipo: TipoMandado, customTipo?: string): string {
  if (tipo === 'outro' && customTipo) return customTipo;
  const map: Record<TipoMandado, string> = {
    citacao: 'Citação',
    intimacao: 'Intimação',
    notificacao: 'Notificação',
    penhora: 'Penhora e Avaliação',
    busca_apreensao: 'Busca e Apreensão',
    avaliacao: 'Avaliação Judicial',
    constatacao: 'Constatação',
    imissao_posse: 'Imissão na Posse',
    despejo: 'Despejo',
    prisao: 'Mandado de Prisão',
    carta_precatoria: 'Carta Precatória',
    outro: 'Outro'
  };
  return map[tipo] || tipo;
}

export function getStatusMandadoBadge(status: StatusMandado): { label: string; bg: string; text: string; border: string } {
  const map: Record<StatusMandado, { label: string; bg: string; text: string; border: string }> = {
    recebido: { label: 'Recebido / Não Distribuído', bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
    distribuido: { label: 'Distribuído ao Oficial', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200' },
    em_diligencia: { label: 'Em Diligência', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    cumprido: { label: 'Cumprido (Positivo)', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
    negativo: { label: 'Diligência Negativa', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
    vencido: { label: 'Prazo Vencido', bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300' },
    devolvido: { label: 'Devolvido ao Cartório', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    arquivado: { label: 'Arquivado', bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-300' }
  };
  return map[status] || { label: status, bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' };
}

export function getPrioridadeBadge(prioridade: PrioridadeMandado): { label: string; bg: string; text: string } {
  const map: Record<PrioridadeMandado, { label: string; bg: string; text: string }> = {
    baixa: { label: 'Baixa', bg: 'bg-slate-100', text: 'text-slate-700' },
    media: { label: 'Média', bg: 'bg-blue-100', text: 'text-blue-700' },
    alta: { label: 'Alta', bg: 'bg-amber-100', text: 'text-amber-800' },
    urgente: { label: 'Urgente (Plantão)', bg: 'bg-rose-100', text: 'text-rose-800' }
  };
  return map[prioridade] || { label: prioridade, bg: 'bg-slate-100', text: 'text-slate-700' };
}

export function getPrazoBadge(statusPrazo: StatusPrazo = 'confortavel', diasRestantes: number = 0): { label: string; bg: string; text: string; icon: string } {
  if (statusPrazo === 'vencido') {
    return {
      label: `Vencido há ${Math.abs(diasRestantes)} dia(s)`,
      bg: 'bg-red-50',
      text: 'text-red-700',
      icon: '🔴'
    };
  }
  if (statusPrazo === 'urgente') {
    return {
      label: diasRestantes === 0 ? 'Vence HOJE!' : `Vence em ${diasRestantes} dia(s)`,
      bg: 'bg-orange-50',
      text: 'text-orange-700',
      icon: '🟠'
    };
  }
  if (statusPrazo === 'atencao') {
    return {
      label: `Prazo: ${diasRestantes} dias restantes`,
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      icon: '🟡'
    };
  }
  return {
    label: `Prazo regular (${diasRestantes} dias)`,
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    icon: '🟢'
  };
}
