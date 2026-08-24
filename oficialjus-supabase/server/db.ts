import { supabaseAdmin, supabaseAnon } from './supabaseAdmin';
import bcrypt from 'bcryptjs';
import {
  User, Mandado, Destinatario, Diligencia, CartaPrecatoria, Audiencia, Certidao,
  NotificacaoAlerta, HistoricoAuditoria, RelatorioMetricas, StatusPrazo,
  ModalidadeMandado, UserConfig, SaasAccount, SaasFatura, StatusPagamento,
  PlanoAssinatura, FormaPagamento
} from '../src/types';
import {
  mapUser, mapDestinatario, mapMandado, mapDiligencia, mapCarta, mapAudiencia,
  mapCertidao, mapNotificacao, mapHistorico, mapModalidade, mapUserConfig,
  mapFatura, mapAccount
} from './mappers';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v?: string) => !!v && UUID_RE.test(v);

export function computePrazoStatus(dataLimite: string): { statusPrazo: StatusPrazo; diasRestantes: number } {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const deadline = new Date(dataLimite + 'T23:59:59');
  const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  let statusPrazo: StatusPrazo = 'confortavel';
  if (diffDays < 0) statusPrazo = 'vencido';
  else if (diffDays <= 2) statusPrazo = 'urgente';
  else if (diffDays <= 5) statusPrazo = 'atencao';

  return { statusPrazo, diasRestantes: diffDays };
}

function assertOk(error: any, context: string) {
  if (error) {
    console.error(`[db] ${context}:`, error.message || error);
    throw new Error(`${context}: ${error.message || 'erro desconhecido no banco de dados'}`);
  }
}

class DatabaseService {
  // Every query MUST go through this — it's the single choke point that
  // guarantees tenant isolation. Super admins (SaaS master) see everything.
  private scopeToAccount(query: any, actor?: User) {
    if (actor?.isSuperAdmin) return query;
    if (actor?.accountId) return query.eq('account_id', actor.accountId);
    // No account context and not super admin: never return anything.
    return query.eq('account_id', '00000000-0000-0000-0000-000000000000');
  }

  // ================= AUTH =================
  public async authenticate(login: string, pass: string): Promise<{ user: User; token: string; refreshToken: string; account?: SaasAccount } | null> {
    if (!login || !pass) return null;
    const cleanLogin = login.trim().toLowerCase();

    // Resolve the identifier (username / matrícula / email / nome) to an email address.
    const { data: candidates, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('ativo', true);
    assertOk(error, 'Falha ao consultar usuários para autenticação');

    const match = (candidates || []).find((u: any) =>
      (u.username && u.username.toLowerCase() === cleanLogin) ||
      (u.email && u.email.toLowerCase() === cleanLogin) ||
      (u.matricula && u.matricula.toLowerCase() === cleanLogin) ||
      (u.nome && u.nome.toLowerCase() === cleanLogin)
    );

    if (!match) return null;

    const client = supabaseAnon || supabaseAdmin;
    const { data: signInData, error: signInError } = await client.auth.signInWithPassword({
      email: match.email,
      password: pass
    });

    if (signInError || !signInData.session) return null;

    const user = mapUser(match);
    const account = user.accountId ? await this.getAccountById(user.accountId) : undefined;

    await this.addAuditLog({
      accountId: user.accountId,
      userId: user.id,
      usuarioNome: user.nome,
      usuarioRole: user.role,
      acao: 'Login realizado',
      detalhes: `Login efetuado por ${user.nome} (${user.email}).`
    });

    return {
      user,
      token: signInData.session.access_token,
      refreshToken: signInData.session.refresh_token,
      account
    };
  }

  // Resolves a Supabase Auth access token (Bearer <token>) into our app User.
  public async getUserFromToken(accessToken: string): Promise<User | null> {
    if (!accessToken) return null;
    const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
    if (error || !data.user) return null;

    const { data: row, error: rowError } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();
    if (rowError || !row) return null;

    return mapUser(row);
  }

  public async changeUserPassword(userId: string, currentPass: string, newPass: string, actor: User): Promise<boolean> {
    const target = await this.getUserById(userId);
    if (!target) return false;

    const isSelf = actor.id === userId;
    const isAccountAdmin = actor.role === 'admin' && actor.accountId === target.accountId;
    if (!isSelf && !isAccountAdmin && !actor.isSuperAdmin) return false;

    if (isSelf) {
      const client = supabaseAnon || supabaseAdmin;
      const { error: verifyError } = await client.auth.signInWithPassword({ email: target.email, password: currentPass });
      if (verifyError) return false;
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: newPass });
    if (error) return false;

    await this.addAuditLog({
      accountId: actor.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Alterou Senha de Acesso',
      detalhes: `Senha do usuário ${target.nome} (${target.email}) atualizada com sucesso.`
    });

    return true;
  }

  // SaaS Master: opens a real session for a target user/account without knowing their password.
  // Uses Supabase's documented admin-impersonation pattern (magic link redeemed server-side).
  public async impersonateUser(targetUserIdOrAccountId: string, actor: User): Promise<{ user: User; token: string; refreshToken: string; account?: SaasAccount }> {
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      throw new Error('Apenas Administradores podem acessar contas em modo Master.');
    }
    if (!supabaseAnon) {
      throw new Error('SUPABASE_ANON_KEY não configurada — necessária para o modo de acesso Master.');
    }

    let targetUser = await this.getUserById(targetUserIdOrAccountId);
    let account: SaasAccount | undefined;

    if (!targetUser) {
      account = await this.getAccountById(targetUserIdOrAccountId);
      if (!account) throw new Error('Usuário ou Conta destino não encontrado.');
      const { data: usersInAccount } = await supabaseAdmin.from('users').select('*').eq('account_id', account.id).limit(1);
      if (!usersInAccount || usersInAccount.length === 0) {
        throw new Error('Esta conta ainda não possui nenhum usuário cadastrado para acessar.');
      }
      targetUser = mapUser(usersInAccount[0]);
    } else {
      account = targetUser.accountId ? await this.getAccountById(targetUser.accountId) : undefined;
    }

    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: targetUser.email
    });
    assertOk(linkError, 'Falha ao gerar sessão de acesso Master');

    const hashedToken = (linkData as any)?.properties?.hashed_token;
    if (!hashedToken) throw new Error('Não foi possível gerar a sessão de acesso Master.');

    const { data: verifyData, error: verifyError } = await supabaseAnon.auth.verifyOtp({
      type: 'magiclink',
      token_hash: hashedToken
    });
    assertOk(verifyError, 'Falha ao validar sessão de acesso Master');
    if (!verifyData.session) throw new Error('Sessão de acesso Master não pôde ser criada.');

    await this.addAuditLog({
      accountId: targetUser.accountId,
      userId: targetUser.id,
      usuarioNome: targetUser.nome,
      usuarioRole: targetUser.role,
      acao: 'Acesso Direto Master Impersonate',
      detalhes: `Administrador ${actor.nome} iniciou sessão de acesso direto na conta de ${targetUser.nome} (${targetUser.matricula}).`
    });

    return {
      user: targetUser,
      token: verifyData.session.access_token,
      refreshToken: verifyData.session.refresh_token,
      account
    };
  }

  public async getMasterConfig(): Promise<{ configurada: boolean; permiteImpersonacaoDireta: boolean; notificarAcessosMaster: boolean }> {
    const { data } = await supabaseAdmin.from('saas_master_config').select('*').eq('id', true).maybeSingle();
    return {
      configurada: !!data,
      permiteImpersonacaoDireta: data?.permite_impersonacao_direta ?? true,
      notificarAcessosMaster: data?.notificar_acessos_master ?? true
    };
  }

  public async setMasterPassword(newPass: string, currentMasterPass: string, actor: User): Promise<boolean> {
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      throw new Error('Apenas o Administrador Geral pode alterar a Senha Master do SaaS.');
    }
    if (!newPass || newPass.trim().length < 8) {
      throw new Error('A nova senha master deve ter pelo menos 8 caracteres.');
    }

    const { data: existing } = await supabaseAdmin.from('saas_master_config').select('*').eq('id', true).maybeSingle();
    if (existing) {
      const valid = await bcrypt.compare(currentMasterPass || '', existing.senha_master_hash);
      if (!valid) throw new Error('Senha master atual incorreta.');
    }

    const hash = await bcrypt.hash(newPass.trim(), 12);
    const { error } = await supabaseAdmin.from('saas_master_config').upsert({
      id: true,
      senha_master_hash: hash,
      ultima_alteracao: new Date().toISOString()
    });
    assertOk(error, 'Falha ao atualizar a senha master');

    await this.addAuditLog({
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Atualizou Senha Master do Sistema',
      detalhes: `Senha Master do SaaS OficialJus foi atualizada com sucesso por ${actor.nome}.`
    });

    return true;
  }

  // ================= USERS =================
  public async getUsers(actor?: User): Promise<User[]> {
    let q = supabaseAdmin.from('users').select('*').order('nome');
    q = this.scopeToAccount(q, actor);
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar usuários');
    return (data || []).map(mapUser);
  }

  public async getUserById(id: string): Promise<User | undefined> {
    if (!isUuid(id)) return undefined;
    const { data, error } = await supabaseAdmin.from('users').select('*').eq('id', id).maybeSingle();
    if (error || !data) return undefined;
    return mapUser(data);
  }

  public async createUser(user: Omit<User, 'id'>, password: string | undefined, actor: User): Promise<User> {
    if (!user.email) throw new Error('E-mail é obrigatório para criar um usuário.');
    const accountId = user.accountId || actor.accountId;
    if (!accountId) throw new Error('Não foi possível determinar a conta (accountId) para o novo usuário.');

    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: user.email,
      password: password || undefined,
      email_confirm: true
    });
    assertOk(createError, 'Falha ao criar usuário de autenticação');
    const authId = created.user!.id;

    const row = {
      id: authId,
      account_id: accountId,
      is_super_admin: false,
      nome: user.nome,
      username: user.username || user.email.split('@')[0],
      email: user.email,
      role: user.role || 'oficial',
      tipo_cargo: user.tipoCargo || null,
      matricula: user.matricula,
      comarca: user.comarca,
      vara: user.vara || null,
      telefone: user.telefone || null,
      ativo: user.ativo ?? true,
      zona_atuacao: user.zonaAtuacao || null,
      cnh: user.cnh || null,
      veiculo: user.veiculo || null,
      contato_emergencia: user.contatoEmergencia || null,
      observacoes: user.observacoes || null
    };
    const { data: inserted, error: insertError } = await supabaseAdmin.from('users').insert(row).select().single();
    if (insertError) {
      await supabaseAdmin.auth.admin.deleteUser(authId).catch(() => {});
      assertOk(insertError, 'Falha ao salvar o perfil do usuário');
    }

    await this.addAuditLog({
      accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Cadastrou Novo Usuário',
      detalhes: `Usuário ${inserted.nome} (${(inserted.role || '').toUpperCase()}) cadastrado no sistema.`
    });

    return mapUser(inserted);
  }

  public async updateUser(id: string, updates: Partial<User>, actor: User): Promise<User | undefined> {
    const existing = await this.getUserById(id);
    if (!existing) return undefined;
    if (!actor.isSuperAdmin && existing.accountId !== actor.accountId) {
      throw new Error('Você não tem permissão para editar usuários de outra conta.');
    }

    const row: Record<string, any> = {};
    const map: Record<string, string> = {
      nome: 'nome', username: 'username', email: 'email', role: 'role', tipoCargo: 'tipo_cargo',
      matricula: 'matricula', comarca: 'comarca', vara: 'vara', telefone: 'telefone', avatar: 'avatar',
      ativo: 'ativo', zonaAtuacao: 'zona_atuacao', cnh: 'cnh', veiculo: 'veiculo',
      contatoEmergencia: 'contato_emergencia', observacoes: 'observacoes'
    };
    for (const [k, col] of Object.entries(map)) {
      if ((updates as any)[k] !== undefined) row[col] = (updates as any)[k];
    }

    const { data, error } = await supabaseAdmin.from('users').update(row).eq('id', id).select().single();
    assertOk(error, 'Falha ao atualizar usuário');

    if (updates.email && updates.email !== existing.email) {
      await supabaseAdmin.auth.admin.updateUserById(id, { email: updates.email }).catch(() => {});
    }

    await this.addAuditLog({
      accountId: existing.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Atualizou Perfil de Usuário',
      detalhes: `Dados de ${data.nome} atualizados. Modificações: ${Object.keys(updates).join(', ')}.`
    });

    return mapUser(data);
  }

  public async deleteUser(id: string, actor: User): Promise<boolean> {
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      throw new Error('Apenas administradores podem excluir oficiais e usuários do sistema.');
    }
    if (id === actor.id) {
      throw new Error('Não é permitido excluir sua própria conta de administrador.');
    }
    const target = await this.getUserById(id);
    if (!target) return false;
    if (!actor.isSuperAdmin && target.accountId !== actor.accountId) {
      throw new Error('Você não tem permissão para excluir usuários de outra conta.');
    }

    // Unassign this user from any mandados currently pending
    await supabaseAdmin.from('mandados').update({ oficial_id: null, oficial_nome: null, status: 'recebido' })
      .eq('oficial_id', id).in('status', ['distribuido', 'em_diligencia']);
    await supabaseAdmin.from('mandados').update({ oficial_auxiliar_id: null, oficial_auxiliar_nome: null })
      .eq('oficial_auxiliar_id', id);

    const { error } = await supabaseAdmin.auth.admin.deleteUser(id); // cascades to public.users
    assertOk(error, 'Falha ao excluir usuário');

    await this.addAuditLog({
      accountId: target.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Removeu Usuário/Oficial do Sistema',
      detalhes: `Oficial/Usuário ${target.nome} (${target.matricula} - ${target.role.toUpperCase()}) foi excluído definitivamente por ${actor.nome}.`
    });

    return true;
  }

  // ================= SAAS ACCOUNTS =================
  public async getAccounts(actor?: User): Promise<SaasAccount[]> {
    if (!actor?.isSuperAdmin && actor?.role !== 'admin') {
      throw new Error('Apenas administradores podem visualizar contas SaaS.');
    }
    let q = supabaseAdmin.from('accounts').select('*').order('created_at', { ascending: false });
    if (!actor?.isSuperAdmin) q = q.eq('id', actor!.accountId);
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar contas SaaS');

    const accounts = data || [];
    const ids = accounts.map((a: any) => a.id);
    const { data: faturas } = ids.length
      ? await supabaseAdmin.from('saas_faturas').select('*').in('account_id', ids)
      : { data: [] as any[] };

    return accounts.map((a: any) => mapAccount(a, (faturas || []).filter((f: any) => f.account_id === a.id).map(mapFatura)));
  }

  public async getAccountById(id: string): Promise<SaasAccount | undefined> {
    if (!isUuid(id)) return undefined;
    const { data, error } = await supabaseAdmin.from('accounts').select('*').eq('id', id).maybeSingle();
    if (error || !data) return undefined;
    const { data: faturas } = await supabaseAdmin.from('saas_faturas').select('*').eq('account_id', id);
    return mapAccount(data, (faturas || []).map(mapFatura));
  }

  public async createAccount(
    data: Partial<SaasAccount>,
    initialUserData?: Partial<User>,
    initialPassword?: string,
    actor?: User
  ): Promise<{ account: SaasAccount; user?: User }> {
    if (actor && actor.role !== 'admin' && !actor.isSuperAdmin) {
      throw new Error('Apenas o Administrador Geral pode cadastrar novas contas SaaS no sistema.');
    }

    const now = new Date();
    const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const plano: PlanoAssinatura = data.plano || 'individual';

    const defaults: Record<PlanoAssinatura, { valor: number; mandados: number; usuarios: number }> = {
      individual: { valor: 149, mandados: 500, usuarios: 2 },
      profissional: { valor: 389, mandados: 1500, usuarios: 10 },
      ceman_tribunal: { valor: 890, mandados: 5000, usuarios: 50 },
      corporativo: { valor: 1490, mandados: 20000, usuarios: 200 }
    };
    const d = defaults[plano];

    const statusPagamento: StatusPagamento = data.statusPagamento || 'ativo';
    const formaPagamento: FormaPagamento = data.formaPagamento || 'pix';
    const valorMensal = data.valorMensal ?? d.valor;

    const accountRow = {
      nome: data.nome || 'Nova Conta OficialJus',
      razao_social: data.razaoSocial || data.nome || 'Oficial de Justiça Autônomo',
      documento: data.documento || '000.000.000-00',
      responsavel_nome: data.responsavelNome || initialUserData?.nome || 'Responsável',
      email: data.email || initialUserData?.email || 'contato@oficialjus.com.br',
      telefone: data.telefone || '(11) 99999-0000',
      comarca: data.comarca || 'Comarca Central',
      vara: data.vara || 'Central de Mandados',
      tribunal: data.tribunal || 'TJSP',
      plano,
      valor_mensal: valorMensal,
      status_pagamento: statusPagamento,
      forma_pagamento: formaPagamento,
      data_assinatura: data.dataAssinatura || now.toISOString(),
      data_vencimento: data.dataVencimento || nextMonth.toISOString(),
      data_proxima_fatura: data.dataProximaFatura || nextMonth.toISOString(),
      ultimo_pagamento: statusPagamento === 'ativo' ? now.toISOString() : null,
      limite_mandados: data.limiteMandados || d.mandados,
      limite_usuarios: data.limiteUsuarios || d.usuarios,
      observacoes: data.observacoes || 'Conta provisionada pelo Administrador Master.',
      is_trial: statusPagamento === 'trial',
      dias_trial_restantes: statusPagamento === 'trial' ? 15 : null,
      ativo: true
    };

    const { data: account, error } = await supabaseAdmin.from('accounts').insert(accountRow).select().single();
    assertOk(error, 'Falha ao criar conta SaaS');

    if (statusPagamento === 'ativo' || statusPagamento === 'pendente') {
      await supabaseAdmin.from('saas_faturas').insert({
        account_id: account.id,
        numero_fatura: `FAT-${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}-001`,
        valor: valorMensal,
        data_emissao: now.toISOString(),
        data_vencimento: accountRow.data_vencimento,
        data_pagamento: statusPagamento === 'ativo' ? now.toISOString() : null,
        status: statusPagamento === 'ativo' ? 'pago' : 'pendente',
        forma_pagamento: formaPagamento,
        comprovante_numero: statusPagamento === 'ativo' ? `PAG-${Date.now().toString().slice(-6)}` : null,
        mes_referencia: `${now.toLocaleString('pt-BR', { month: 'long' })}/${now.getFullYear()}`
      });
    }

    let createdUser: User | undefined;
    if (initialUserData?.nome && initialUserData?.email) {
      createdUser = await this.createUser(
        {
          accountId: account.id,
          nome: initialUserData.nome,
          username: initialUserData.username,
          email: initialUserData.email,
          role: initialUserData.role || 'admin',
          tipoCargo: initialUserData.tipoCargo || 'titular',
          matricula: initialUserData.matricula || `OJ-${Math.floor(10000 + Math.random() * 90000)}`,
          comarca: accountRow.comarca,
          vara: accountRow.vara,
          telefone: accountRow.telefone,
          ativo: true,
          zonaAtuacao: initialUserData.zonaAtuacao || 'Central'
        },
        initialPassword,
        actor || ({ id: 'system', nome: 'Sistema', role: 'admin' } as User)
      );
    }

    if (actor) {
      await this.addAuditLog({
        accountId: account.id,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Provisionou Nova Conta SaaS',
        detalhes: `Conta "${account.nome}" (Plano ${plano.toUpperCase()} - R$ ${valorMensal.toFixed(2)}) cadastrada com status ${statusPagamento.toUpperCase()} por ${actor.nome}.`
      });
    }

    return { account: mapAccount(account), user: createdUser };
  }

  public async updateAccount(id: string, updates: Partial<SaasAccount>, actor?: User): Promise<SaasAccount | undefined> {
    const row: Record<string, any> = {};
    const map: Record<string, string> = {
      nome: 'nome', razaoSocial: 'razao_social', documento: 'documento', responsavelNome: 'responsavel_nome',
      email: 'email', telefone: 'telefone', comarca: 'comarca', vara: 'vara', tribunal: 'tribunal',
      plano: 'plano', valorMensal: 'valor_mensal', statusPagamento: 'status_pagamento', formaPagamento: 'forma_pagamento',
      dataVencimento: 'data_vencimento', dataProximaFatura: 'data_proxima_fatura', limiteMandados: 'limite_mandados',
      limiteUsuarios: 'limite_usuarios', observacoes: 'observacoes', isTrial: 'is_trial',
      diasTrialRestantes: 'dias_trial_restantes', ativo: 'ativo'
    };
    for (const [k, col] of Object.entries(map)) {
      if ((updates as any)[k] !== undefined) row[col] = (updates as any)[k];
    }
    row.updated_at = new Date().toISOString();

    const { data, error } = await supabaseAdmin.from('accounts').update(row).eq('id', id).select().single();
    if (error) return undefined;

    if (actor) {
      await this.addAuditLog({
        accountId: id,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Atualizou Dados da Conta SaaS',
        detalhes: `Conta "${data.nome}" modificada por ${actor.nome}. Campos: ${Object.keys(updates).join(', ')}.`
      });
    }

    const { data: faturas } = await supabaseAdmin.from('saas_faturas').select('*').eq('account_id', id);
    return mapAccount(data, (faturas || []).map(mapFatura));
  }

  public async deleteAccount(id: string, actor: User): Promise<boolean> {
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      throw new Error('Apenas o Administrador Geral pode excluir contas SaaS do sistema.');
    }
    const account = await this.getAccountById(id);
    if (!account) return false;

    const { data: usersInAccount } = await supabaseAdmin.from('users').select('id').eq('account_id', id);
    for (const u of usersInAccount || []) {
      await supabaseAdmin.auth.admin.deleteUser(u.id).catch(() => {});
    }
    const { error } = await supabaseAdmin.from('accounts').delete().eq('id', id);
    assertOk(error, 'Falha ao excluir conta SaaS');

    await this.addAuditLog({
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Excluiu Conta SaaS',
      detalhes: `Conta "${account.nome}" e todos os seus dados e oficiais foram excluídos definitivamente por ${actor.nome}.`
    });

    return true;
  }

  public async toggleAccountStatus(accountId: string, status: StatusPagamento, actor?: User): Promise<SaasAccount | undefined> {
    return this.updateAccount(accountId, { statusPagamento: status }, actor);
  }

  public async createInvoice(accountId: string, data: Partial<SaasFatura>, actor?: User): Promise<SaasFatura> {
    const now = new Date();
    const row = {
      account_id: accountId,
      numero_fatura: data.numeroFatura || `FAT-${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(Math.random() * 900 + 100)}`,
      valor: data.valor ?? 0,
      data_emissao: data.dataEmissao || now.toISOString(),
      data_vencimento: data.dataVencimento || now.toISOString(),
      data_pagamento: data.dataPagamento || null,
      status: data.status || 'pendente',
      forma_pagamento: data.formaPagamento || 'pix',
      codigo_pix: data.codigoPix || null,
      codigo_barras: data.codigoBarras || null,
      comprovante_numero: data.comprovanteNumero || null,
      mes_referencia: data.mesReferencia || `${now.toLocaleString('pt-BR', { month: 'long' })}/${now.getFullYear()}`
    };
    const { data: inserted, error } = await supabaseAdmin.from('saas_faturas').insert(row).select().single();
    assertOk(error, 'Falha ao gerar fatura');

    if (actor) {
      await this.addAuditLog({
        accountId,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Gerou Nova Fatura',
        detalhes: `Fatura ${inserted.numero_fatura} no valor de R$ ${Number(inserted.valor).toFixed(2)} gerada.`
      });
    }
    return mapFatura(inserted);
  }

  public async confirmPayment(accountId: string, faturaId?: string, actor?: User): Promise<SaasFatura> {
    const account = await this.getAccountById(accountId);
    if (!account) throw new Error('Conta não encontrada.');

    let query = supabaseAdmin.from('saas_faturas').select('*').eq('account_id', accountId);
    query = faturaId ? query.eq('id', faturaId) : query.eq('status', 'pendente').order('data_vencimento', { ascending: true }).limit(1);
    const { data: faturas } = await query;
    const fatura = (faturas || [])[0];
    if (!fatura) throw new Error('Fatura não encontrada.');

    const now = new Date();
    const { data: updated, error } = await supabaseAdmin.from('saas_faturas')
      .update({ status: 'pago', data_pagamento: now.toISOString(), comprovante_numero: `PAG-${Date.now().toString().slice(-6)}` })
      .eq('id', fatura.id).select().single();
    assertOk(error, 'Falha ao confirmar pagamento');

    await supabaseAdmin.from('accounts').update({
      status_pagamento: 'ativo',
      ultimo_pagamento: now.toISOString(),
      updated_at: now.toISOString()
    }).eq('id', accountId);

    if (actor) {
      await this.addAuditLog({
        accountId,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Confirmou Pagamento de Fatura',
        detalhes: `Fatura ${updated.numero_fatura} confirmada como paga. Conta "${account.nome}" reativada.`
      });
    }

    return mapFatura(updated);
  }

  // ================= MODALIDADES =================
  public async getModalidades(actor?: User): Promise<ModalidadeMandado[]> {
    let q = supabaseAdmin.from('modalidades').select('*').order('nome');
    if (actor?.accountId && !actor.isSuperAdmin) {
      q = q.or(`account_id.is.null,account_id.eq.${actor.accountId}`);
    }
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar modalidades');
    return (data || []).map(mapModalidade);
  }

  public async createModalidade(data: Omit<ModalidadeMandado, 'id' | 'createdAt'>, actor: User): Promise<ModalidadeMandado> {
    const codigo = (data.codigo || '').toLowerCase().trim().replace(/[^a-z0-9_]/g, '_') || `mod_${Date.now()}`;
    const row = {
      account_id: actor.accountId || null,
      codigo,
      nome: data.nome,
      descricao: data.descricao || null,
      categoria: data.categoria,
      prazo_padrao_dias: data.prazoPadraoDias,
      prioridade_sugerida: data.prioridadeSugerida,
      cor_badge: data.corBadge || null,
      icone: data.icone || null,
      ativo: data.ativo ?? true,
      personalizada: true
    };
    const { data: inserted, error } = await supabaseAdmin.from('modalidades').insert(row).select().single();
    assertOk(error, 'Falha ao criar modalidade');

    await this.addAuditLog({
      accountId: actor.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Adicionou Nova Modalidade de Mandado',
      campoAlterado: 'modalidades',
      valorNovo: inserted.nome,
      detalhes: `Modalidade "${inserted.nome}" (Cód: ${inserted.codigo}) cadastrada com prazo de ${inserted.prazo_padrao_dias} dias.`
    });

    return mapModalidade(inserted);
  }

  public async updateModalidade(id: string, updates: Partial<ModalidadeMandado>, actor: User): Promise<ModalidadeMandado | undefined> {
    const row: Record<string, any> = {};
    const map: Record<string, string> = {
      nome: 'nome', descricao: 'descricao', categoria: 'categoria', prazoPadraoDias: 'prazo_padrao_dias',
      prioridadeSugerida: 'prioridade_sugerida', corBadge: 'cor_badge', icone: 'icone', ativo: 'ativo'
    };
    for (const [k, col] of Object.entries(map)) {
      if ((updates as any)[k] !== undefined) row[col] = (updates as any)[k];
    }
    const { data, error } = await supabaseAdmin.from('modalidades').update(row).or(`id.eq.${id},codigo.eq.${id}`).select().maybeSingle();
    if (error || !data) return undefined;

    await this.addAuditLog({
      accountId: actor.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Atualizou Modalidade de Mandado',
      detalhes: `Modalidade "${data.nome}" atualizada.`
    });

    return mapModalidade(data);
  }

  public async deleteModalidade(id: string, actor: User): Promise<boolean> {
    const { data } = await supabaseAdmin.from('modalidades').select('*').or(`id.eq.${id},codigo.eq.${id}`).maybeSingle();
    if (!data) return false;
    const { error } = await supabaseAdmin.from('modalidades').delete().eq('id', data.id);
    assertOk(error, 'Falha ao excluir modalidade');

    await this.addAuditLog({
      accountId: actor.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Excluiu Modalidade de Mandado',
      detalhes: `Modalidade "${data.nome}" (Cód: ${data.codigo}) removida do sistema.`
    });
    return true;
  }

  // ================= CONFIG =================
  public async getConfig(actor?: User): Promise<UserConfig> {
    const accountId = actor?.accountId;
    if (!accountId) {
      return {
        alertaDiasAntes: 3, notificacaoSom: true, notificacaoPush: true, notificacaoEmail: true,
        geolocalizacaoAutomatica: true
      };
    }
    const { data } = await supabaseAdmin.from('user_config').select('*').eq('account_id', accountId).maybeSingle();
    if (!data) {
      const { data: created } = await supabaseAdmin.from('user_config').insert({ account_id: accountId }).select().single();
      return mapUserConfig(created);
    }
    return mapUserConfig(data);
  }

  public async updateConfig(updates: Partial<UserConfig>, actor: User): Promise<UserConfig> {
    if (!actor.accountId) throw new Error('Usuário sem conta associada.');
    const row: Record<string, any> = {};
    const map: Record<string, string> = {
      alertaDiasAntes: 'alerta_dias_antes', notificacaoSom: 'notificacao_som', notificacaoPush: 'notificacao_push',
      notificacaoEmail: 'notificacao_email', geolocalizacaoAutomatica: 'geolocalizacao_automatica',
      varaPadrao: 'vara_padrao', comarcaPadrao: 'comarca_padrao', tribunalPadrao: 'tribunal_padrao',
      juizTitularPadrao: 'juiz_titular_padrao', cemanPadrao: 'ceman_padrao',
      codigoUnidadeJudiciaria: 'codigo_unidade_judiciaria', enderecoForum: 'endereco_forum',
      telefoneVara: 'telefone_vara', emailVara: 'email_vara'
    };
    for (const [k, col] of Object.entries(map)) {
      if ((updates as any)[k] !== undefined) row[col] = (updates as any)[k];
    }
    row.account_id = actor.accountId;

    const { data, error } = await supabaseAdmin.from('user_config').upsert(row, { onConflict: 'account_id' }).select().single();
    assertOk(error, 'Falha ao atualizar configurações');

    await this.addAuditLog({
      accountId: actor.accountId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Atualizou Configurações Globais do Sistema',
      detalhes: `Configurações atualizadas: ${Object.keys(updates).join(', ')}.`
    });

    return mapUserConfig(data);
  }

  // ================= MANDADOS =================
  public async getMandados(actor?: User, filters?: {
    search?: string; oficialId?: string; status?: string; tipo?: string;
    prioridade?: string; prazoStatus?: string; vara?: string;
  }): Promise<Mandado[]> {
    let q = supabaseAdmin.from('mandados').select('*, destinatarios(*)').order('created_at', { ascending: false });
    q = this.scopeToAccount(q, actor);

    if (actor && (actor.role === 'oficial' || actor.role === 'oficial_auxiliar')) {
      q = q.or(`oficial_id.eq.${actor.id},oficial_auxiliar_id.eq.${actor.id}`);
    }
    if (filters?.oficialId) q = q.eq('oficial_id', filters.oficialId);
    if (filters?.status && filters.status !== 'todos') q = q.eq('status', filters.status);
    if (filters?.tipo && filters.tipo !== 'todos') q = q.eq('tipo', filters.tipo);
    if (filters?.prioridade && filters.prioridade !== 'todos') q = q.eq('prioridade', filters.prioridade);
    if (filters?.vara) q = q.ilike('vara', `%${filters.vara}%`);

    const { data, error } = await q;
    assertOk(error, 'Falha ao listar mandados');

    const ids = (data || []).map((m: any) => m.id);
    const { data: allDiligencias } = ids.length
      ? await supabaseAdmin.from('diligencias').select('*').in('mandado_id', ids)
      : { data: [] as any[] };

    let result = (data || []).map((m: any) => {
      const { statusPrazo, diasRestantes } = computePrazoStatus(m.data_limite);
      const mandado = mapMandado(
        m,
        (m.destinatarios || []).map(mapDestinatario),
        (allDiligencias || []).filter((d: any) => d.mandado_id === m.id).map(mapDiligencia)
      );
      return { ...mandado, statusPrazo, diasRestantes };
    });

    if (filters?.prazoStatus && filters.prazoStatus !== 'todos') {
      result = result.filter((m: any) => m.statusPrazo === filters.prazoStatus);
    }
    if (filters?.search) {
      const s = filters.search.toLowerCase();
      result = result.filter((m: any) =>
        m.numeroMandado.toLowerCase().includes(s) ||
        m.numeroProcesso.toLowerCase().includes(s) ||
        m.destinatarios.some((d: Destinatario) => d.nome.toLowerCase().includes(s))
      );
    }

    return result;
  }

  public async getMandadoById(id: string, actor?: User): Promise<Mandado | undefined> {
    if (!id) return undefined;
    const rawId = id.trim();
    let decodedId = rawId;
    try { decodedId = decodeURIComponent(rawId); } catch {}

    let q = supabaseAdmin.from('mandados').select('*, destinatarios(*)');
    q = this.scopeToAccount(q, actor);
    q = isUuid(rawId)
      ? q.or(`id.eq.${rawId},numero_mandado.eq.${decodedId},numero_processo.eq.${decodedId}`)
      : q.or(`numero_mandado.eq.${decodedId},numero_processo.eq.${decodedId}`);

    const { data, error } = await q.maybeSingle();
    if (error || !data) return undefined;

    if (actor && (actor.role === 'oficial' || actor.role === 'oficial_auxiliar')) {
      if (data.oficial_id !== actor.id && data.oficial_auxiliar_id !== actor.id) return undefined;
    }

    const { data: diligencias } = await supabaseAdmin.from('diligencias').select('*').eq('mandado_id', data.id);
    const { statusPrazo, diasRestantes } = computePrazoStatus(data.data_limite);
    const mandado = mapMandado(data, (data.destinatarios || []).map(mapDestinatario), (diligencias || []).map(mapDiligencia));
    return { ...mandado, statusPrazo, diasRestantes };
  }

  public async createMandado(data: Omit<Mandado, 'id' | 'createdAt' | 'updatedAt'>, actor: User): Promise<Mandado> {
    if (!actor.accountId) throw new Error('Usuário sem conta associada.');

    const row = {
      account_id: actor.accountId,
      numero_mandado: data.numeroMandado,
      numero_processo: data.numeroProcesso,
      tipo: data.tipo,
      custom_tipo: data.customTipo || null,
      vara: data.vara,
      comarca: data.comarca,
      tribunal: data.tribunal,
      unidade_judicial: data.unidadeJudicial || null,
      data_expedicao: data.dataExpedicao,
      data_recebimento: data.dataRecebimento,
      data_distribuicao: data.dataDistribuicao || (data.oficialId ? new Date().toISOString() : null),
      prazo_dias: data.prazoDias,
      contagem_dias_uteis: data.contagemDiasUteis ?? true,
      data_limite: data.dataLimite,
      prioridade: data.prioridade,
      status: data.oficialId ? 'distribuido' : (data.status || 'recebido'),
      oficial_id: data.oficialId || null,
      oficial_nome: data.oficialNome || null,
      oficial_auxiliar_id: data.oficialAuxiliarId || null,
      oficial_auxiliar_nome: data.oficialAuxiliarNome || null,
      cumprimento_conjunto: data.cumprimentoConjunto ?? false,
      motivo_cumprimento_conjunto: data.motivoCumprimentoConjunto || null,
      distribuido_por_id: data.oficialId ? actor.id : null,
      distribuido_por_nome: data.oficialId ? actor.nome : null,
      observacoes: data.observacoes || null,
      segredo_justica: data.segredoJustica ?? false,
      justica_gratuita: data.justicaGratuita ?? false,
      created_by_id: actor.id
    };

    const { data: inserted, error } = await supabaseAdmin.from('mandados').insert(row).select().single();
    assertOk(error, 'Falha ao criar mandado');

    const destinatarios = (data.destinatarios || []).map((d, index) => ({
      mandado_id: inserted.id,
      nome: d.nome,
      cpf_cnpj: d.cpfCnpj || null,
      telefone: d.telefone || null,
      email: d.email || null,
      cep: d.cep || null,
      logradouro: d.logradouro,
      numero: d.numero,
      complemento: d.complemento || null,
      bairro: d.bairro,
      municipio: d.municipio,
      uf: d.uf,
      ponto_referencia: d.pontoReferencia || null,
      observacoes: d.observacoes || null,
      principal: index === 0
    }));
    let insertedDestinatarios: any[] = [];
    if (destinatarios.length) {
      const { data: destData, error: destError } = await supabaseAdmin.from('destinatarios').insert(destinatarios).select();
      assertOk(destError, 'Falha ao salvar destinatários do mandado');
      insertedDestinatarios = destData || [];
    }

    await this.addAuditLog({
      accountId: actor.accountId,
      mandadoId: inserted.id,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Cadastrou novo mandado',
      campoAlterado: 'mandado',
      valorNovo: inserted.numero_mandado,
      detalhes: `Mandado ${inserted.numero_mandado} do processo ${inserted.numero_processo} cadastrado.`
    });

    if (inserted.oficial_id) {
      await this.addAuditLog({
        accountId: actor.accountId,
        mandadoId: inserted.id,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Distribuiu mandado ao Oficial',
        campoAlterado: 'oficialId',
        valorNovo: inserted.oficial_nome || inserted.oficial_id,
        detalhes: `Distribuído por ${actor.nome} para ${inserted.oficial_nome}`
      });

      await this.addNotification({
        accountId: actor.accountId,
        userId: inserted.oficial_id,
        tipo: 'nova_distribuicao',
        titulo: '🟣 NOVO MANDADO DISTRIBUÍDO',
        mensagem: `Mandado nº ${inserted.numero_mandado} distribuído para cumprimento. Prazo até ${inserted.data_limite}.`,
        mandadoId: inserted.id,
        lida: false,
        prioridade: inserted.prioridade === 'urgente' ? 'critica' : 'alta'
      });
    }

    const { statusPrazo, diasRestantes } = computePrazoStatus(inserted.data_limite);
    return { ...mapMandado(inserted, insertedDestinatarios.map(mapDestinatario), []), statusPrazo, diasRestantes };
  }

  public async updateMandado(id: string, updates: Partial<Mandado>, actor: User): Promise<Mandado | undefined> {
    const existing = await this.getMandadoById(id, actor);
    if (!existing) return undefined;

    const row: Record<string, any> = {};
    const map: Record<string, string> = {
      numeroMandado: 'numero_mandado', numeroProcesso: 'numero_processo', tipo: 'tipo', customTipo: 'custom_tipo',
      vara: 'vara', comarca: 'comarca', tribunal: 'tribunal', unidadeJudicial: 'unidade_judicial',
      dataExpedicao: 'data_expedicao', dataRecebimento: 'data_recebimento', dataDistribuicao: 'data_distribuicao',
      prazoDias: 'prazo_dias', contagemDiasUteis: 'contagem_dias_uteis', dataLimite: 'data_limite',
      prioridade: 'prioridade', status: 'status', oficialId: 'oficial_id', oficialNome: 'oficial_nome',
      oficialAuxiliarId: 'oficial_auxiliar_id', oficialAuxiliarNome: 'oficial_auxiliar_nome',
      cumprimentoConjunto: 'cumprimento_conjunto', motivoCumprimentoConjunto: 'motivo_cumprimento_conjunto',
      observacoes: 'observacoes', segredoJustica: 'segredo_justica', justicaGratuita: 'justica_gratuita'
    };
    for (const [k, col] of Object.entries(map)) {
      if ((updates as any)[k] !== undefined) row[col] = (updates as any)[k];
    }
    if (updates.oficialId && updates.oficialId !== existing.oficialId) {
      row.distribuido_por_id = actor.id;
      row.distribuido_por_nome = actor.nome;
      if (!row.data_distribuicao) row.data_distribuicao = new Date().toISOString();
    }
    row.updated_at = new Date().toISOString();

    let q = supabaseAdmin.from('mandados').update(row).eq('id', id);
    q = this.scopeToAccount(q, actor);
    const { data: updated, error } = await q.select().single();
    assertOk(error, 'Falha ao atualizar mandado');

    if (updates.oficialId && updates.oficialId !== existing.oficialId) {
      await this.addAuditLog({
        accountId: actor.accountId,
        mandadoId: id,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Redistribuiu mandado',
        campoAlterado: 'oficialId',
        valorAnterior: existing.oficialNome || existing.oficialId,
        valorNovo: updated.oficial_nome || updated.oficial_id,
        detalhes: `Mandado redistribuído de ${existing.oficialNome || 'Nenhum'} para ${updated.oficial_nome}`
      });

      await this.addNotification({
        accountId: actor.accountId,
        userId: updated.oficial_id,
        tipo: 'nova_distribuicao',
        titulo: '🟣 NOVO MANDADO ATRIBUÍDO',
        mensagem: `Mandado nº ${updated.numero_mandado} distribuído para seu cumprimento.`,
        mandadoId: id,
        lida: false,
        prioridade: updated.prioridade === 'urgente' ? 'critica' : 'alta'
      });
    }

    if (updates.status && updates.status !== existing.status) {
      await this.addAuditLog({
        accountId: actor.accountId,
        mandadoId: id,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: 'Alterou status do mandado',
        campoAlterado: 'status',
        valorAnterior: existing.status,
        valorNovo: updates.status,
        detalhes: `Status alterado de "${existing.status}" para "${updates.status}".`
      });
    }

    return this.getMandadoById(id, actor);
  }

  public async deleteMandado(id: string, actor: User): Promise<boolean> {
    const existing = await this.getMandadoById(id, actor);
    if (!existing) return false;

    let q = supabaseAdmin.from('mandados').delete().eq('id', id);
    q = this.scopeToAccount(q, actor);
    const { error } = await q;
    assertOk(error, 'Falha ao excluir mandado');

    await this.addAuditLog({
      accountId: actor.accountId,
      mandadoId: id,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Excluiu Mandado Judicial',
      campoAlterado: 'mandado',
      valorAnterior: existing.numeroMandado,
      detalhes: `Mandado nº ${existing.numeroMandado} (Processo: ${existing.numeroProcesso}, ${existing.vara}) foi excluído definitivamente por ${actor.nome} (${actor.role.toUpperCase()}).`
    });

    return true;
  }

  // ================= DILIGENCIAS =================
  public async getDiligencias(actor?: User, mandadoId?: string): Promise<Diligencia[]> {
    let q = supabaseAdmin.from('diligencias').select('*').order('data_hora', { ascending: false });
    q = this.scopeToAccount(q, actor);
    if (actor && (actor.role === 'oficial' || actor.role === 'oficial_auxiliar')) {
      q = q.or(`oficial_id.eq.${actor.id},oficial_auxiliar_id.eq.${actor.id}`);
    }
    if (mandadoId) q = q.eq('mandado_id', mandadoId);
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar diligências');
    return (data || []).map(mapDiligencia);
  }

  public async createDiligencia(data: Omit<Diligencia, 'id' | 'createdAt'>, actor: User): Promise<Diligencia> {
    if (!actor.accountId) throw new Error('Usuário sem conta associada.');

    const row = {
      account_id: actor.accountId,
      mandado_id: data.mandadoId,
      numero_mandado: data.numeroMandado || null,
      numero_processo: data.numeroProcesso || null,
      data_hora: data.dataHora,
      oficial_id: data.oficialId,
      oficial_nome: data.oficialNome,
      oficial_auxiliar_id: data.oficialAuxiliarId || null,
      oficial_auxiliar_nome: data.oficialAuxiliarNome || null,
      acompanhado_por: data.acompanhadoPor || null,
      tipo_diligencia: data.tipoDiligencia,
      resultado: data.resultado,
      motivo_positivo: data.motivoPositivo || null,
      motivo_negativo: data.motivoNegativo || null,
      detalhe_motivo: data.detalheMotivo || null,
      pessoa_encontrada: data.pessoaEncontrada || null,
      pessoa_recebeu: data.pessoaRecebeu || null,
      doc_apresentado: data.docApresentado || null,
      observacoes: data.observacoes,
      geolocalizacao: data.geolocalizacao || null,
      fotos: data.fotos || [],
      anexos: data.anexos || [],
      assinatura_digital: data.assinaturaDigital || null
    };

    const { data: inserted, error } = await supabaseAdmin.from('diligencias').insert(row).select().single();
    assertOk(error, 'Falha ao registrar diligência');

    const mandado = await this.getMandadoById(data.mandadoId, actor);
    if (mandado) {
      const previousStatus = mandado.status;
      let nextStatus = mandado.status;
      if (data.resultado === 'positiva') nextStatus = 'cumprido';
      else if (data.resultado === 'negativa') nextStatus = 'negativo';
      else nextStatus = 'em_diligencia';

      await supabaseAdmin.from('mandados').update({ status: nextStatus, updated_at: new Date().toISOString() }).eq('id', data.mandadoId);

      await this.addAuditLog({
        accountId: actor.accountId,
        mandadoId: data.mandadoId,
        userId: actor.id,
        usuarioNome: actor.nome,
        usuarioRole: actor.role,
        acao: `Registrou diligência ${data.resultado.toUpperCase()}`,
        campoAlterado: 'status',
        valorAnterior: previousStatus,
        valorNovo: nextStatus,
        detalhes: `Diligência realizada em ${data.dataHora}. Resultado: ${data.resultado}. Motivo: ${data.motivoPositivo || data.motivoNegativo || 'N/A'}. Obs: ${data.observacoes}`
      });
    }

    return mapDiligencia(inserted);
  }

  // ================= CARTAS PRECATORIAS =================
  public async getCartasPrecatorias(actor?: User): Promise<CartaPrecatoria[]> {
    let q = supabaseAdmin.from('cartas_precatorias').select('*').order('created_at', { ascending: false });
    q = this.scopeToAccount(q, actor);
    if (actor && (actor.role === 'oficial' || actor.role === 'oficial_auxiliar')) {
      q = q.or(`oficial_id.eq.${actor.id},oficial_auxiliar_id.eq.${actor.id}`);
    }
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar cartas precatórias');
    return (data || []).map(mapCarta);
  }

  public async createCartaPrecatoria(data: Omit<CartaPrecatoria, 'id' | 'createdAt' | 'updatedAt'>, actor: User): Promise<CartaPrecatoria> {
    if (!actor.accountId) throw new Error('Usuário sem conta associada.');
    const row = {
      account_id: actor.accountId,
      numero_carta: data.numeroCarta,
      processo_origem: data.processoOrigem,
      juizo_deprecante: data.juizoDeprecante,
      juizo_deprecado: data.juizoDeprecado,
      comarca_origem: data.comarcaOrigem,
      comarca_destino: data.comarcaDestino,
      data_recebimento: data.dataRecebimento,
      prazo_dias: data.prazoDias,
      data_limite: data.dataLimite,
      objeto: data.objeto,
      destinatario_nome: data.destinatarioNome,
      destinatario_endereco: data.destinatarioEndereco,
      oficial_id: data.oficialId || null,
      oficial_nome: data.oficialNome || null,
      oficial_auxiliar_id: data.oficialAuxiliarId || null,
      oficial_auxiliar_nome: data.oficialAuxiliarNome || null,
      status: data.status || 'recebida',
      observacoes: data.observacoes || null,
      anexos: data.anexos || []
    };
    const { data: inserted, error } = await supabaseAdmin.from('cartas_precatorias').insert(row).select().single();
    assertOk(error, 'Falha ao criar carta precatória');

    await this.addAuditLog({
      accountId: actor.accountId,
      cartaId: inserted.id,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Cadastrou Carta Precatória',
      campoAlterado: 'carta',
      valorNovo: inserted.numero_carta,
      detalhes: `Carta Precatória ${inserted.numero_carta} recebida de ${inserted.comarca_origem}.`
    });

    return mapCarta(inserted);
  }

  public async updateCartaPrecatoria(id: string, updates: Partial<CartaPrecatoria>, actor: User): Promise<CartaPrecatoria | undefined> {
    const row: Record<string, any> = {};
    const map: Record<string, string> = {
      status: 'status', dataCumprimento: 'data_cumprimento', resultado: 'resultado', observacoes: 'observacoes',
      oficialId: 'oficial_id', oficialNome: 'oficial_nome', oficialAuxiliarId: 'oficial_auxiliar_id',
      oficialAuxiliarNome: 'oficial_auxiliar_nome', anexos: 'anexos'
    };
    for (const [k, col] of Object.entries(map)) {
      if ((updates as any)[k] !== undefined) row[col] = (updates as any)[k];
    }
    row.updated_at = new Date().toISOString();

    let q = supabaseAdmin.from('cartas_precatorias').select('status').eq('id', id);
    q = this.scopeToAccount(q, actor);
    const { data: old } = await q.maybeSingle();
    if (!old) return undefined;

    const { data: updated, error } = await supabaseAdmin.from('cartas_precatorias').update(row).eq('id', id).select().single();
    assertOk(error, 'Falha ao atualizar carta precatória');

    await this.addAuditLog({
      accountId: actor.accountId,
      cartaId: id,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Atualizou Carta Precatória',
      campoAlterado: 'status',
      valorAnterior: old.status,
      valorNovo: updated.status,
      detalhes: `Status atualizado para ${updated.status}.`
    });

    return mapCarta(updated);
  }

  // ================= AUDIENCIAS =================
  public async getAudiencias(actor?: User): Promise<Audiencia[]> {
    let q = supabaseAdmin.from('audiencias').select('*').order('data_hora', { ascending: true });
    q = this.scopeToAccount(q, actor);
    if (actor && (actor.role === 'oficial' || actor.role === 'oficial_auxiliar')) {
      q = q.eq('oficial_id', actor.id);
    }
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar audiências');
    return (data || []).map(mapAudiencia);
  }

  public async createAudiencia(data: Omit<Audiencia, 'id' | 'createdAt'>, actor: User): Promise<Audiencia> {
    if (!actor.accountId) throw new Error('Usuário sem conta associada.');
    const row = {
      account_id: actor.accountId,
      processo: data.processo,
      numero_mandado_relacionado: data.numeroMandadoRelacionado || null,
      mandado_id: data.mandadoId || null,
      data_hora: data.dataHora,
      local: data.local,
      vara: data.vara,
      comarca: data.comarca,
      tipo_audiencia: data.tipoAudiencia,
      oficial_id: data.oficialId || null,
      oficial_nome: data.oficialNome || null,
      observacoes: data.observacoes || null,
      alert_days: data.alertDays || [7, 3, 1],
      status: data.status || 'agendada'
    };
    const { data: inserted, error } = await supabaseAdmin.from('audiencias').insert(row).select().single();
    assertOk(error, 'Falha ao agendar audiência');

    await this.addAuditLog({
      accountId: actor.accountId,
      mandadoId: data.mandadoId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Agendou Audiência',
      detalhes: `Audiência de ${data.tipoAudiencia} no processo ${data.processo} em ${data.dataHora}.`
    });

    return mapAudiencia(inserted);
  }

  // ================= CERTIDOES =================
  public async getCertidoes(actor?: User, mandadoId?: string): Promise<Certidao[]> {
    let q = supabaseAdmin.from('certidoes').select('*').order('data_emissao', { ascending: false });
    q = this.scopeToAccount(q, actor);
    if (actor && (actor.role === 'oficial' || actor.role === 'oficial_auxiliar')) {
      q = q.eq('oficial_id', actor.id);
    }
    if (mandadoId) q = q.eq('mandado_id', mandadoId);
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar certidões');
    return (data || []).map(mapCertidao);
  }

  public async createCertidao(data: Omit<Certidao, 'id'>, actor: User): Promise<Certidao> {
    if (!actor.accountId) throw new Error('Usuário sem conta associada.');
    const row = {
      account_id: actor.accountId,
      mandado_id: data.mandadoId,
      numero_mandado: data.numeroMandado || null,
      numero_processo: data.numeroProcesso || null,
      diligencia_id: data.diligenciaId || null,
      tipo: data.tipo || null,
      tipo_certidao: data.tipoCertidao || null,
      titulo: data.titulo,
      conteudo_html: data.conteudoHtml,
      conteudo_texto: data.conteudoTexto,
      data_emissao: data.dataEmissao || new Date().toISOString(),
      oficial_id: data.oficialId,
      oficial_nome: data.oficialNome,
      matricula: data.matricula,
      comarca: data.comarca || null,
      vara: data.vara || null,
      status: data.status || 'minuta',
      assinatura_hash: `SHA256:${Math.random().toString(16).slice(2)}${Date.now()}`
    };
    const { data: inserted, error } = await supabaseAdmin.from('certidoes').insert(row).select().single();
    assertOk(error, 'Falha ao gerar certidão');

    await this.addAuditLog({
      accountId: actor.accountId,
      mandadoId: data.mandadoId,
      userId: actor.id,
      usuarioNome: actor.nome,
      usuarioRole: actor.role,
      acao: 'Gerou Certidão Judicial',
      campoAlterado: 'certidao',
      valorNovo: inserted.titulo,
      detalhes: `Certidão "${inserted.titulo}" emitida com status ${inserted.status}.`
    });

    return mapCertidao(inserted);
  }

  // ================= NOTIFICACOES =================
  public async getNotificacoes(actor?: User): Promise<NotificacaoAlerta[]> {
    let q = supabaseAdmin.from('notificacoes').select('*').order('data_criacao', { ascending: false }).limit(200);
    q = this.scopeToAccount(q, actor);
    if (actor?.id) q = q.or(`user_id.is.null,user_id.eq.${actor.id}`);
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar notificações');
    return (data || []).map(mapNotificacao);
  }

  public async addNotification(data: Omit<NotificacaoAlerta, 'id' | 'dataCriacao'>): Promise<NotificacaoAlerta> {
    const row = {
      account_id: data.accountId || null,
      user_id: data.userId || null,
      tipo: data.tipo,
      titulo: data.titulo,
      mensagem: data.mensagem,
      mandado_id: data.mandadoId || null,
      carta_id: data.cartaId || null,
      audiencia_id: data.audienciaId || null,
      lida: data.lida ?? false,
      prioridade: data.prioridade || 'media'
    };
    const { data: inserted, error } = await supabaseAdmin.from('notificacoes').insert(row).select().single();
    assertOk(error, 'Falha ao criar notificação');
    return mapNotificacao(inserted);
  }

  public async markNotificationAsRead(id: string, actor?: User): Promise<boolean> {
    let q = supabaseAdmin.from('notificacoes').update({ lida: true }).eq('id', id);
    q = this.scopeToAccount(q, actor);
    const { error } = await q;
    return !error;
  }

  public async markAllNotificationsAsRead(actor?: User): Promise<void> {
    let q = supabaseAdmin.from('notificacoes').update({ lida: true });
    q = this.scopeToAccount(q, actor);
    if (actor?.id) q = q.or(`user_id.is.null,user_id.eq.${actor.id}`);
    await q;
  }

  // ================= HISTORICO =================
  public async getHistorico(actor?: User, filters?: { mandadoId?: string; cartaId?: string; userId?: string }): Promise<HistoricoAuditoria[]> {
    let q = supabaseAdmin.from('historico_auditoria').select('*').order('data_hora', { ascending: false }).limit(500);
    q = this.scopeToAccount(q, actor);
    if (filters?.mandadoId) q = q.eq('mandado_id', filters.mandadoId);
    if (filters?.cartaId) q = q.eq('carta_id', filters.cartaId);
    if (filters?.userId) q = q.eq('user_id', filters.userId);
    const { data, error } = await q;
    assertOk(error, 'Falha ao listar histórico de auditoria');
    return (data || []).map(mapHistorico);
  }

  public async addAuditLog(data: Omit<HistoricoAuditoria, 'id' | 'dataHora'>): Promise<void> {
    const row = {
      account_id: data.accountId || null,
      mandado_id: data.mandadoId || null,
      carta_id: data.cartaId || null,
      user_id: isUuid(data.userId) ? data.userId : null,
      usuario_nome: data.usuarioNome,
      usuario_role: data.usuarioRole,
      acao: data.acao,
      campo_alterado: data.campoAlterado || null,
      valor_anterior: data.valorAnterior || null,
      valor_novo: data.valorNovo || null,
      detalhes: data.detalhes || null,
      ip: data.ip || null
    };
    const { error } = await supabaseAdmin.from('historico_auditoria').insert(row);
    if (error) console.error('[db] Falha ao registrar log de auditoria:', error.message);
  }

  // ================= RELATORIOS =================
  public async getRelatorioMetricas(actor?: User): Promise<RelatorioMetricas> {
    const [mandados, diligencias, cartas, audiencias, users] = await Promise.all([
      this.getMandados(actor),
      this.getDiligencias(actor),
      this.getCartasPrecatorias(actor),
      this.getAudiencias(actor),
      this.getUsers(actor)
    ]);

    const totalMandados = mandados.length;
    const totalPendentes = mandados.filter(m => ['recebido', 'distribuido', 'em_diligencia'].includes(m.status)).length;
    const totalCumpridos = mandados.filter(m => m.status === 'cumprido').length;
    const totalNegativos = mandados.filter(m => m.status === 'negativo').length;
    const totalVencidos = mandados.filter(m => m.statusPrazo === 'vencido' && m.status !== 'cumprido').length;
    const totalVencendoHojeOuAmanha = mandados.filter(m => m.statusPrazo === 'urgente' && m.status !== 'cumprido').length;
    const totalCartasPendentes = cartas.filter(c => ['recebida', 'distribuida', 'em_diligencia'].includes(c.status)).length;
    const totalAudienciasProximas = audiencias.filter(a => a.status === 'agendada').length;
    const totalDiligenciasMes = diligencias.length;

    const totalConcluidos = totalCumpridos + totalNegativos;
    const taxaSucessoPositivas = totalConcluidos > 0 ? Math.round((totalCumpridos / totalConcluidos) * 100) : 100;

    const tiposMap: Record<string, number> = {};
    mandados.forEach(m => { tiposMap[m.tipo] = (tiposMap[m.tipo] || 0) + 1; });
    const mandadosPorTipo = Object.entries(tiposMap).map(([tipo, count]) => ({ tipo, count }));

    const statusMap: Record<string, number> = {};
    mandados.forEach(m => { statusMap[m.status] = (statusMap[m.status] || 0) + 1; });
    const mandadosPorStatus = Object.entries(statusMap).map(([status, count]) => ({ status, count }));

    const diasMap = new Map<string, { positivas: number; negativas: number }>();
    diligencias.forEach(d => {
      const key = new Date(d.dataHora).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      const entry = diasMap.get(key) || { positivas: 0, negativas: 0 };
      if (d.resultado === 'positiva') entry.positivas++; else entry.negativas++;
      diasMap.set(key, entry);
    });
    const diligenciasPorDia = Array.from(diasMap.entries()).map(([data, v]) => ({ data, ...v })).slice(-14);

    const oficiais = users.filter(u => u.role === 'oficial' || u.role === 'oficial_auxiliar');
    const produtividadePorOficial = oficiais
      .filter(o => !actor || actor.role === 'admin' || actor.role === 'servidor' || o.id === actor.id)
      .map(oficial => {
        const oficialMandados = mandados.filter(m => m.oficialId === oficial.id || m.oficialAuxiliarId === oficial.id);
        const cumpridos = oficialMandados.filter(m => m.status === 'cumprido').length;
        const negativos = oficialMandados.filter(m => m.status === 'negativo').length;
        const pendentes = oficialMandados.filter(m => ['recebido', 'distribuido', 'em_diligencia'].includes(m.status)).length;
        const total = oficialMandados.length;
        const taxa = total > 0 ? Math.round(((cumpridos + negativos) / total) * 100) : 0;
        return { oficialId: oficial.id, oficialNome: oficial.nome, totalRecebidos: total, cumpridos, negativos, pendentes, taxaCumprimento: taxa };
      });

    const metrics: RelatorioMetricas = {
      totalMandados, totalPendentes, totalCumpridos, totalNegativos, totalVencidos, totalVencendoHojeOuAmanha,
      totalCartasPendentes, totalAudienciasProximas, totalDiligenciasMes, taxaSucessoPositivas,
      mandadosPorTipo, mandadosPorStatus, diligenciasPorDia, produtividadePorOficial
    };

    if (actor?.isSuperAdmin) {
      const { data: accountsData } = await supabaseAdmin.from('accounts').select('status_pagamento, valor_mensal, is_trial');
      const accs = accountsData || [];
      metrics.totalContasSaas = accs.length;
      metrics.contasAtivas = accs.filter((a: any) => a.status_pagamento === 'ativo').length;
      metrics.contasPendentes = accs.filter((a: any) => a.status_pagamento === 'pendente').length;
      metrics.contasBloqueadas = accs.filter((a: any) => a.status_pagamento === 'bloqueado' || a.status_pagamento === 'cancelado').length;
      metrics.contasTrial = accs.filter((a: any) => a.status_pagamento === 'trial' || a.is_trial).length;
      metrics.mrrTotal = accs.filter((a: any) => a.status_pagamento === 'ativo').reduce((sum: number, a: any) => sum + Number(a.valor_mensal || 0), 0);
    }

    return metrics;
  }
}

export const db = new DatabaseService();
