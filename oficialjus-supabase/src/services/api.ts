import { 
  User, 
  Mandado, 
  Diligencia, 
  CartaPrecatoria, 
  Audiencia, 
  Certidao, 
  NotificacaoAlerta, 
  HistoricoAuditoria, 
  RelatorioMetricas,
  ModalidadeMandado,
  UserConfig
} from '../types';

const API_BASE = '/api';

// Current session management with strict Exit-To-Lock security:
// Using sessionStorage exclusively so closing or leaving the browser tab immediately clears the active authenticated session
let currentUserId = typeof window !== 'undefined' ? sessionStorage.getItem('oficialjus_active_user_id') || '' : '';

export function setCurrentUser(user: User, token?: string) {
  currentUserId = user.id;
  sessionStorage.setItem('oficialjus_active_user_id', user.id);
  sessionStorage.setItem('oficialjus_active_user_data', JSON.stringify(user));
  if (token) {
    sessionStorage.setItem('oficialjus_auth_token', token);
  }
  // Clear any residual localStorage auth data to ensure login is strictly required every time the app/tab is closed
  if (typeof window !== 'undefined') {
    localStorage.removeItem('oficialjus_user_id');
    localStorage.removeItem('oficialjus_user_data');
    localStorage.removeItem('oficialjus_auth_token');
    localStorage.removeItem('oficialjus_quick_access_user');
  }
}

export function getCurrentUserId(): string {
  return currentUserId || (typeof window !== 'undefined' ? sessionStorage.getItem('oficialjus_active_user_id') || '' : '');
}

export function logout() {
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem('oficialjus_active_user_id');
    sessionStorage.removeItem('oficialjus_active_user_data');
    sessionStorage.removeItem('oficialjus_auth_token');
    localStorage.removeItem('oficialjus_user_id');
    localStorage.removeItem('oficialjus_user_data');
    localStorage.removeItem('oficialjus_auth_token');
    localStorage.removeItem('oficialjus_quick_access_user');
  }
  currentUserId = '';
}

export function isUserAuthenticated(): boolean {
  // Session must be actively valid in sessionStorage (forces re-login every time the app or browser is closed)
  if (typeof window === 'undefined') return false;
  return !!sessionStorage.getItem('oficialjus_auth_token') || !!sessionStorage.getItem('oficialjus_active_user_id');
}

export function getQuickAccessUser(): Partial<User> | null {
  return null;
}

export function getCurrentUser(): User {
  try {
    if (typeof window !== 'undefined') {
      const active = sessionStorage.getItem('oficialjus_active_user_data');
      if (active) return JSON.parse(active);
    }
  } catch {}
  return {
    id: 'usr_admin',
    nome: 'Dra. Cláudia Vasconcelos',
    username: 'Admin',
    email: 'admin@tjsp.jus.br',
    role: 'admin',
    matricula: 'TJ-88491',
    comarca: 'Comarca de São Paulo - Central',
    vara: 'Central de Mandados (CEMAN)',
    telefone: '(11) 98765-4321',
    ativo: true,
    createdAt: new Date().toISOString()
  };
}

// Request helper
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  const uid = getCurrentUserId();
  if (uid) {
    headers.set('x-user-id', uid);
  }
  const token = typeof window !== 'undefined' ? sessionStorage.getItem('oficialjus_auth_token') : null;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(errorData.error || `Erro na requisição (${res.status})`);
    }

    return await res.json();
  } catch (err: any) {
    console.error(`API Error on [${endpoint}]:`, err);
    throw err;
  }
}

// Offline queue helpers
const OFFLINE_DILIGENCIAS_KEY = 'oficialjus_offline_diligencias';

export function getOfflineDiligencias(): any[] {
  try {
    const raw = localStorage.getItem(OFFLINE_DILIGENCIAS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveOfflineDiligencia(diligencia: any) {
  const list = getOfflineDiligencias();
  list.push(diligencia);
  localStorage.setItem(OFFLINE_DILIGENCIAS_KEY, JSON.stringify(list));
}

export function clearOfflineDiligencias() {
  localStorage.removeItem(OFFLINE_DILIGENCIAS_KEY);
}

// API Methods
export const api = {
  // Users & Auth
  getUsers: () => request<User[]>('/users'),
  getMe: () => request<User>('/auth/me'),
  login: (credentials: { login?: string; username?: string; email?: string; password?: string; userId?: string } | string) => {
    const payload = typeof credentials === 'string' ? { userId: credentials } : credentials;
    return request<{ user: User; token: string; isMasterLogin?: boolean; account?: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  changePassword: (data: { userId?: string; currentPassword?: string; newPassword: string }) => 
    request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  createUser: (user: Partial<User> & { password?: string }) => request<User>('/users', {
    method: 'POST',
    body: JSON.stringify(user)
  }),
  updateUser: (id: string, data: Partial<User>) => request<User>(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteUser: (id: string) => request<{ success: boolean; message: string }>(`/users/${id}`, {
    method: 'DELETE'
  }),

  // Modalidades de Mandados & Atos
  getModalidades: () => request<ModalidadeMandado[]>('/modalidades'),
  createModalidade: (data: Partial<ModalidadeMandado>) => request<ModalidadeMandado>('/modalidades', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateModalidade: (id: string, data: Partial<ModalidadeMandado>) => request<ModalidadeMandado>(`/modalidades/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteModalidade: (id: string) => request<{ success: boolean; message: string }>(`/modalidades/${id}`, {
    method: 'DELETE'
  }),

  // Configurações do Sistema
  getConfig: () => request<UserConfig>('/config'),
  updateConfig: (data: Partial<UserConfig>) => request<UserConfig>('/config', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  // Mandados
  getMandados: (filters?: Record<string, string>) => {
    const query = filters ? '?' + new URLSearchParams(filters).toString() : '';
    return request<Mandado[]>(`/mandados${query}`);
  },
  getMandado: (id: string) => request<Mandado>(`/mandados/${id}`),
  createMandado: (data: Partial<Mandado>) => request<Mandado>('/mandados', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateMandado: (id: string, data: Partial<Mandado>) => request<Mandado>(`/mandados/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  distribuirMandado: (
    id: string, 
    distribuicao: { 
      oficialId?: string; 
      oficialAuxiliarId?: string; 
      cumprimentoConjunto?: boolean; 
      motivoCumprimentoConjunto?: string; 
      observacoes?: string 
    } | string,
    observacoes?: string
  ) => {
    const payload = typeof distribuicao === 'string'
      ? { oficialId: distribuicao, observacoes }
      : distribuicao;

    return request<Mandado>(`/mandados/${id}/distribuir`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  deleteMandado: (id: string) => request<{ success: boolean; message: string }>(`/mandados/${id}`, {
    method: 'DELETE'
  }),

  // Diligências
  getDiligencias: (mandadoId?: string) => {
    const query = mandadoId ? `?mandadoId=${encodeURIComponent(mandadoId)}` : '';
    return request<Diligencia[]>(`/diligencias${query}`);
  },
  createDiligencia: async (data: Partial<Diligencia>) => {
    if (!navigator.onLine) {
      saveOfflineDiligencia(data);
      // Return a simulated offline diligencia
      return {
        ...data,
        id: `offline_dil_${Date.now()}`,
        createdAt: new Date().toISOString()
      } as Diligencia;
    }
    return request<Diligencia>('/diligencias', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // Cartas Precatórias
  getCartasPrecatorias: () => request<CartaPrecatoria[]>('/cartas-precatorias'),
  createCarta: (data: Partial<CartaPrecatoria>) => request<CartaPrecatoria>('/cartas-precatorias', {
    method: 'POST',
    body: JSON.stringify(data)
  }),
  updateCarta: (id: string, data: Partial<CartaPrecatoria>) => request<CartaPrecatoria>(`/cartas-precatorias/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  // Audiências
  getAudiencias: () => request<Audiencia[]>('/audiencias'),
  createAudiencia: (data: Partial<Audiencia>) => request<Audiencia>('/audiencias', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  // Certidões
  getCertidoes: (mandadoId?: string) => {
    const query = mandadoId ? `?mandadoId=${encodeURIComponent(mandadoId)}` : '';
    return request<Certidao[]>(`/certidoes${query}`);
  },
  gerarMinutaCertidao: (params: { mandadoId: string; diligenciaId?: string; tipoCertidao?: string } | string, diligenciaId?: string) => {
    const payload = typeof params === 'string'
      ? { mandadoId: params, diligenciaId }
      : params;
    return request<{ titulo: string; conteudoHtml: string; conteudoTexto: string }>('/certidoes/gerar-minuta', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  createCertidao: (data: Partial<Certidao>) => request<Certidao>('/certidoes', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  // Notificações
  getNotificacoes: () => request<NotificacaoAlerta[]>('/notificacoes'),
  marcarNotificacaoLida: (id: string) => request<{ success: boolean }>(`/notificacoes/${id}/lida`, { method: 'POST' }),
  marcarTodasNotificacoesLidas: () => request<{ success: boolean }>('/notificacoes/ler-todas', { method: 'POST' }),

  // Histórico
  getHistorico: (filters?: Record<string, string>) => {
    const query = filters ? '?' + new URLSearchParams(filters).toString() : '';
    return request<HistoricoAuditoria[]>(`/historico${query}`);
  },

  // Relatórios e Métricas
  getRelatorioMetricas: () => request<RelatorioMetricas>('/relatorios/metricas'),

  // SaaS Multi-tenant & Master Administration
  getSaasAccounts: () => request<any[]>('/saas/accounts'),
  getSaasAccount: (id: string) => request<any>(`/saas/accounts/${id}`),
  createSaasAccount: (payload: { accountData: any; initialUserData?: any; initialPassword?: string }) => 
    request<{ account: any; user?: User }>('/saas/accounts', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateSaasAccount: (id: string, data: any) => request<any>(`/saas/accounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),
  deleteSaasAccount: (id: string) => request<{ success: boolean; message: string }>(`/saas/accounts/${id}`, {
    method: 'DELETE'
  }),
  confirmSaasPayment: (accountId: string, faturaId?: string) => 
    request<{ success: boolean; message: string; fatura: any }>(`/saas/accounts/${accountId}/pay`, {
      method: 'POST',
      body: JSON.stringify({ faturaId })
    }),
  createSaasInvoice: (accountId: string, data: { valor?: number; mesReferencia?: string; formaPagamento?: string }) =>
    request<any>(`/saas/accounts/${accountId}/invoice`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
  toggleSaasAccountStatus: (accountId: string, status: string) =>
    request<any>(`/saas/accounts/${accountId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    }),
  impersonateUser: (targetUserIdOrPayload: string | { targetUserId?: string; targetAccountId?: string }) => {
    const body = typeof targetUserIdOrPayload === 'string' 
      ? { targetUserId: targetUserIdOrPayload } 
      : targetUserIdOrPayload;
    return request<{ user: User; token: string; account?: any }>('/saas/master/impersonate', {
      method: 'POST',
      body: JSON.stringify(body)
    });
  },
  getSaasMasterConfig: () => request<any>('/saas/master/config'),
  changeMasterPassword: (data: { currentMasterPassword: string; newMasterPassword: string }) =>
    request<{ success: boolean; message: string }>('/saas/master/change-password', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  // Sync Offline
  syncOfflineQueue: async () => {
    const pendingDiligencias = getOfflineDiligencias();
    if (pendingDiligencias.length === 0) return { syncedDiligenciasCount: 0 };
    
    const result = await request<{ success: boolean; syncedDiligenciasCount: number }>('/offline/sync', {
      method: 'POST',
      body: JSON.stringify({ pendingDiligencias })
    });

    if (result.success) {
      clearOfflineDiligencias();
    }
    return result;
  }
};
