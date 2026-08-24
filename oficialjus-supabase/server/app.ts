import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { db } from './db';
import { gerarMinutaCertidao } from './certidaoGenerator';
import { User } from '../src/types';

// Lazy initialized Gemini client
let aiClient: GoogleGenAI | null = null;
function getAi(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return aiClient;
}

// Wraps an async route handler so rejected promises become proper 500s
// instead of unhandled rejections (Express 4 does not do this for you).
function ah(fn: (req: express.Request, res: express.Response) => Promise<any>) {
  return (req: express.Request, res: express.Response) => {
    fn(req, res).catch((err: any) => {
      console.error('[app] Unhandled route error:', err);
      if (!res.headersSent) res.status(err.statusCode || 500).json({ error: err.message || 'Erro interno do servidor.' });
    });
  };
}

// Builds the Express app with all API routes (no listen, no vite, no static).
// Shared between local dev (server.ts) and Vercel Serverless (api/index.ts).
export function createApp(): express.Express {
  const app = express();

  app.use(express.json({ limit: '15mb' }));

  // Request logger & security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // Resolves the real Supabase Auth session behind the request's Bearer token.
  // No fallbacks, no defaults — an invalid/missing token means "not authenticated".
  const getActorFromRequest = async (req: express.Request): Promise<User | null> => {
    const authHeader = req.headers['authorization'] as string | undefined;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) return null;
    return db.getUserFromToken(token);
  };

  // Use inside route handlers: throws (as a 401) if there's no valid session.
  const requireActor = async (req: express.Request): Promise<User> => {
    const actor = await getActorFromRequest(req);
    if (!actor) {
      const err: any = new Error('Sessão inválida ou expirada. Faça login novamente.');
      err.statusCode = 401;
      throw err;
    }
    return actor;
  };

  // --- API Endpoints ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'OficialJus Judicial Officer Management API', timestamp: new Date().toISOString() });
  });

  // --- Auth & Users API ---
  app.get('/api/users', ah(async (req, res) => {
    const actor = await requireActor(req);
    const users = await db.getUsers(actor);
    res.json(users);
  }));

  app.post('/api/users', ah(async (req, res) => {
    const actor = await requireActor(req);
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      return res.status(403).json({ error: 'Apenas Administradores do Tribunal/CEMAN podem cadastrar novos oficiais e usuários.' });
    }
    const { password, ...userData } = req.body;
    const newUser = await db.createUser(userData, password, actor);
    res.status(201).json(newUser);
  }));

  app.put('/api/users/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    if (actor.role !== 'admin' && actor.id !== req.params.id && !actor.isSuperAdmin) {
      return res.status(403).json({ error: 'Permissão negada para editar dados deste usuário.' });
    }
    const updated = await db.updateUser(req.params.id, req.body, actor);
    if (!updated) return res.status(404).json({ error: 'Usuário não encontrado.' });
    res.json(updated);
  }));

  app.delete('/api/users/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      return res.status(403).json({ error: 'Apenas Administradores podem excluir oficiais e usuários do sistema.' });
    }
    const success = await db.deleteUser(req.params.id, actor);
    if (!success) return res.status(404).json({ error: 'Usuário não encontrado.' });
    res.json({ success: true, message: 'Oficial/Usuário removido com sucesso.' });
  }));

  // Auth: Current session
  app.get('/api/auth/me', ah(async (req, res) => {
    const actor = await getActorFromRequest(req);
    if (!actor) return res.status(401).json({ error: 'Não autenticado.' });
    res.json(actor);
  }));

  // Auth: Login (delegates real credential verification to Supabase Auth)
  app.post('/api/auth/login', ah(async (req, res) => {
    const { login, username, email, password } = req.body;
    const loginIdentifier = login || username || email;

    if (!loginIdentifier || !password) {
      return res.status(400).json({ error: 'Informe o login (usuário, matrícula ou e-mail) e a senha.' });
    }

    const authResult = await db.authenticate(loginIdentifier, password);
    if (!authResult) {
      return res.status(401).json({ error: 'Credenciais inválidas. Verifique seu login e senha.' });
    }

    res.json(authResult);
  }));

  // Auth: Change Password
  app.post('/api/auth/change-password', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { userId, currentPassword, newPassword } = req.body;
    const targetUserId = userId || actor.id;

    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'A nova senha deve ter no mínimo 8 caracteres.' });
    }

    const success = await db.changeUserPassword(targetUserId, currentPassword || '', newPassword, actor);
    if (!success) return res.status(400).json({ error: 'Senha atual incorreta ou permissão negada.' });

    res.json({ success: true, message: 'Senha alterada com sucesso!' });
  }));

  // --- SaaS Master & Accounts Management Endpoints ---
  app.get('/api/saas/accounts', ah(async (req, res) => {
    const actor = await requireActor(req);
    const accounts = await db.getAccounts(actor);
    res.json(accounts);
  }));

  app.get('/api/saas/accounts/:id', ah(async (req, res) => {
    await requireActor(req);
    const account = await db.getAccountById(req.params.id);
    if (!account) return res.status(404).json({ error: 'Conta SaaS não encontrada.' });
    res.json(account);
  }));

  app.post('/api/saas/accounts', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { accountData, initialUserData, initialPassword } = req.body;
    const result = await db.createAccount(accountData || req.body, initialUserData, initialPassword, actor);
    res.status(201).json(result);
  }));

  app.put('/api/saas/accounts/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const updated = await db.updateAccount(req.params.id, req.body, actor);
    if (!updated) return res.status(404).json({ error: 'Conta SaaS não encontrada.' });
    res.json(updated);
  }));

  app.delete('/api/saas/accounts/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const success = await db.deleteAccount(req.params.id, actor);
    if (!success) return res.status(404).json({ error: 'Conta SaaS não encontrada.' });
    res.json({ success: true, message: 'Conta SaaS e dados vinculados removidos com sucesso.' });
  }));

  app.post('/api/saas/accounts/:id/pay', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { faturaId } = req.body;
    const fatura = await db.confirmPayment(req.params.id, faturaId, actor);
    res.json({ success: true, message: 'Pagamento confirmado e assinatura renovada com sucesso.', fatura });
  }));

  app.post('/api/saas/accounts/:id/invoice', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { valor, mesReferencia, formaPagamento } = req.body;
    const fatura = await db.createInvoice(req.params.id, { valor, mesReferencia, formaPagamento }, actor);
    res.status(201).json(fatura);
  }));

  app.post('/api/saas/accounts/:id/status', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { status } = req.body;
    const updated = await db.toggleAccountStatus(req.params.id, status, actor);
    if (!updated) return res.status(404).json({ error: 'Conta SaaS não encontrada.' });
    res.json(updated);
  }));

  app.post('/api/saas/master/impersonate', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { targetUserId } = req.body;
    if (!targetUserId) return res.status(400).json({ error: 'Informe o ID do usuário ou conta destino.' });
    try {
      const session = await db.impersonateUser(targetUserId, actor);
      res.json(session);
    } catch (err: any) {
      res.status(403).json({ error: err.message });
    }
  }));

  app.get('/api/saas/master/config', ah(async (req, res) => {
    const actor = await requireActor(req);
    if (actor.role !== 'admin' && !actor.isSuperAdmin) {
      return res.status(403).json({ error: 'Acesso restrito ao Super Administrador.' });
    }
    const config = await db.getMasterConfig();
    const accounts = await db.getAccounts(actor);
    res.json({
      senhaMasterConfigurada: config.configurada,
      permiteImpersonacaoDireta: config.permiteImpersonacaoDireta,
      totalContas: accounts.length
    });
  }));

  app.post('/api/saas/master/change-password', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { currentMasterPassword, newMasterPassword } = req.body;
    await db.setMasterPassword(newMasterPassword, currentMasterPassword, actor);
    res.json({ success: true, message: 'Senha Master do SaaS atualizada com sucesso!' });
  }));

  // --- Modalidades de Mandados & Atos Judiciais ---
  app.get('/api/modalidades', ah(async (req, res) => {
    const actor = await getActorFromRequest(req);
    const modalidades = await db.getModalidades(actor || undefined);
    res.json(modalidades);
  }));

  app.post('/api/modalidades', ah(async (req, res) => {
    const actor = await requireActor(req);
    const newModalidade = await db.createModalidade(req.body, actor);
    res.status(201).json(newModalidade);
  }));

  app.put('/api/modalidades/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const updated = await db.updateModalidade(req.params.id, req.body, actor);
    if (!updated) return res.status(404).json({ error: 'Modalidade não encontrada.' });
    res.json(updated);
  }));

  app.delete('/api/modalidades/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const success = await db.deleteModalidade(req.params.id, actor);
    if (!success) return res.status(404).json({ error: 'Modalidade não encontrada.' });
    res.json({ success: true, message: 'Modalidade removida com sucesso.' });
  }));

  // --- Configurações do Sistema ---
  app.get('/api/config', ah(async (req, res) => {
    const actor = await getActorFromRequest(req);
    const config = await db.getConfig(actor || undefined);
    res.json(config);
  }));

  app.put('/api/config', ah(async (req, res) => {
    const actor = await requireActor(req);
    const updated = await db.updateConfig(req.body, actor);
    res.json(updated);
  }));

  // --- Mandados (com Isolamento de Dados por Oficial e por Conta) ---
  app.get('/api/mandados', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { search, oficialId, status, tipo, vara, prioridade, prazoStatus } = req.query as Record<string, string>;
    const mandados = await db.getMandados(actor, { search, oficialId, status, tipo, vara, prioridade, prazoStatus });
    res.json(mandados);
  }));

  app.get('/api/mandados/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const mandado = await db.getMandadoById(req.params.id, actor);
    if (!mandado) return res.status(404).json({ error: 'Mandado não encontrado ou acesso restrito a este usuário.' });
    res.json(mandado);
  }));

  app.post('/api/mandados', ah(async (req, res) => {
    const actor = await requireActor(req);
    const newMandado = await db.createMandado(req.body, actor);
    res.status(201).json(newMandado);
  }));

  app.put('/api/mandados/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const updated = await db.updateMandado(req.params.id, req.body, actor);
    if (!updated) return res.status(404).json({ error: 'Mandado não encontrado.' });
    res.json(updated);
  }));

  // Distribuição com Suporte a Oficial Titular E Oficial Auxiliar (Cumprimento Conjunto)
  app.post('/api/mandados/:id/distribuir', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { oficialId, oficialAuxiliarId, cumprimentoConjunto, motivoCumprimentoConjunto, observacoes } = req.body;

    const targetOficial = oficialId ? await db.getUserById(oficialId) : undefined;
    const targetAuxiliar = oficialAuxiliarId ? await db.getUserById(oficialAuxiliarId) : undefined;

    const updatePayload: Partial<any> = {
      dataDistribuicao: new Date().toISOString().split('T')[0],
      status: 'distribuido',
      cumprimentoConjunto: !!cumprimentoConjunto || !!oficialAuxiliarId,
      motivoCumprimentoConjunto: motivoCumprimentoConjunto || undefined,
      observacoes: observacoes ? `${observacoes}\n(Distribuído por ${actor.nome})` : undefined
    };

    if (targetOficial) {
      updatePayload.oficialId = targetOficial.id;
      updatePayload.oficialNome = targetOficial.nome;
    }
    if (targetAuxiliar) {
      updatePayload.oficialAuxiliarId = targetAuxiliar.id;
      updatePayload.oficialAuxiliarNome = targetAuxiliar.nome;
    }

    const updated = await db.updateMandado(req.params.id, updatePayload, actor);
    if (!updated) return res.status(404).json({ error: 'Mandado não encontrado.' });
    res.json(updated);
  }));

  app.delete('/api/mandados/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const success = await db.deleteMandado(req.params.id, actor);
    if (!success) return res.status(404).json({ error: 'Mandado não encontrado para exclusão.' });
    res.json({ success: true, message: 'Mandado excluído com sucesso.' });
  }));

  // --- Diligências ---
  app.get('/api/diligencias', ah(async (req, res) => {
    const actor = await requireActor(req);
    const mandadoId = req.query.mandadoId as string | undefined;
    const diligencias = await db.getDiligencias(actor, mandadoId);
    res.json(diligencias);
  }));

  app.post('/api/diligencias', ah(async (req, res) => {
    const actor = await requireActor(req);
    const newDiligencia = await db.createDiligencia(req.body, actor);
    res.status(201).json(newDiligencia);
  }));

  // --- Cartas Precatórias ---
  app.get('/api/cartas-precatorias', ah(async (req, res) => {
    const actor = await requireActor(req);
    const cartas = await db.getCartasPrecatorias(actor);
    res.json(cartas);
  }));

  app.post('/api/cartas-precatorias', ah(async (req, res) => {
    const actor = await requireActor(req);
    const novaCarta = await db.createCartaPrecatoria(req.body, actor);
    res.status(201).json(novaCarta);
  }));

  app.put('/api/cartas-precatorias/:id', ah(async (req, res) => {
    const actor = await requireActor(req);
    const updated = await db.updateCartaPrecatoria(req.params.id, req.body, actor);
    if (!updated) return res.status(404).json({ error: 'Carta Precatória não encontrada.' });
    res.json(updated);
  }));

  // --- Audiências ---
  app.get('/api/audiencias', ah(async (req, res) => {
    const actor = await requireActor(req);
    const audiencias = await db.getAudiencias(actor);
    res.json(audiencias);
  }));

  app.post('/api/audiencias', ah(async (req, res) => {
    const actor = await requireActor(req);
    const novaAudiencia = await db.createAudiencia(req.body, actor);
    res.status(201).json(novaAudiencia);
  }));

  // --- Certidões ---
  app.get('/api/certidoes', ah(async (req, res) => {
    const actor = await requireActor(req);
    const mandadoId = req.query.mandadoId as string | undefined;
    const certidoes = await db.getCertidoes(actor, mandadoId);
    res.json(certidoes);
  }));

  app.post('/api/certidoes/gerar-minuta', ah(async (req, res) => {
    const { mandadoId, diligenciaId } = req.body;
    const actor = await requireActor(req);
    const mandado = await db.getMandadoById(mandadoId, actor);
    if (!mandado) return res.status(404).json({ error: 'Mandado não encontrado.' });

    const diligencias = await db.getDiligencias(actor, mandadoId);
    const diligencia = diligencias.find(d => d.id === diligenciaId) || diligencias[0];
    if (!diligencia) return res.status(400).json({ error: 'Nenhuma diligência encontrada para gerar certidão.' });

    const minuta = gerarMinutaCertidao(mandado, diligencia, actor);
    res.json(minuta);
  }));

  app.post('/api/certidoes', ah(async (req, res) => {
    const actor = await requireActor(req);
    const certidao = await db.createCertidao(req.body, actor);
    res.status(201).json(certidao);
  }));

  // --- Notificações ---
  app.get('/api/notificacoes', ah(async (req, res) => {
    const actor = await requireActor(req);
    const notificacoes = await db.getNotificacoes(actor);
    res.json(notificacoes);
  }));

  app.post('/api/notificacoes/:id/lida', ah(async (req, res) => {
    const actor = await requireActor(req);
    const ok = await db.markNotificationAsRead(req.params.id, actor);
    res.json({ success: ok });
  }));

  app.post('/api/notificacoes/ler-todas', ah(async (req, res) => {
    const actor = await requireActor(req);
    await db.markAllNotificationsAsRead(actor);
    res.json({ success: true });
  }));

  // --- Histórico & Auditoria ---
  app.get('/api/historico', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { mandadoId, cartaId, userId } = req.query as Record<string, string>;
    const logs = await db.getHistorico(actor, { mandadoId, cartaId, userId });
    res.json(logs);
  }));

  // --- Relatórios e Produtividade ---
  app.get('/api/relatorios/metricas', ah(async (req, res) => {
    const actor = await requireActor(req);
    const metricas = await db.getRelatorioMetricas(actor);
    res.json(metricas);
  }));

  // --- IA Digital Inteligente para Oficiais de Justiça ---
  app.post('/api/ai/chat', ah(async (req, res) => {
    const { prompt, context, mandadoId } = req.body;
    const actor = await requireActor(req);

    let mandadoContext = '';
    if (mandadoId) {
      const m = await db.getMandadoById(mandadoId, actor);
      if (m) {
        mandadoContext = `\nContexto do Mandado Atual:
- Nº Mandado: ${m.numeroMandado}
- Processo: ${m.numeroProcesso}
- Tipo: ${m.tipo}
- Vara/Comarca: ${m.vara}, ${m.comarca}
- Destinatário: ${m.destinatarios.map(d => `${d.nome} (${d.logradouro}, ${d.bairro})`).join('; ')}
- Prazo Limite: ${m.dataLimite} (Status: ${m.statusPrazo})`;
      }
    }

    const systemInstruction = `Você é a IA Digital OficialJus, uma inteligência artificial jurídica especializada de alta precisão para Oficiais de Justiça do Brasil (Tribunais de Justiça Estaduais, TRTs e TRFs).
Seu papel é orientar o Oficial de Justiça com base nas leis brasileiras (Código de Processo Civil - CPC/2015, Código de Processo Penal - CPP, Lei 6.830/80 - Execução Fiscal, Provimento da Corregedoria Geral da Justiça).
Diretrizes:
1. Seja claro, conciso, direto e cite sempre os artigos relevantes (ex: art. 212, 252, 253, 846, 836 do CPC).
2. Destaque orientações de segurança pessoal e formalidades necessárias para evitar nulidade da certidão.
3. Formate a resposta em Markdown com tópicos objetivos e destaques em negrito.`;

    const ai = getAi();
    if (ai) {
      const fullPrompt = `${systemInstruction}\n\nOficial solicitante: ${actor.nome} (${actor.matricula} - ${actor.role})\n${mandadoContext}\n${context ? `Contexto adicional: ${context}\n` : ''}\nPergunta do Oficial: ${prompt}`;
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: fullPrompt
      });
      return res.json({
        reply: response.text || 'Não foi possível obter resposta no momento.',
        provider: 'gemini-3.7-flash'
      });
    }

    // High quality fallback knowledge engine if GEMINI_API_KEY is not set
    let fallbackReply = '';
    const p = (prompt || '').toLowerCase();
    if (p.includes('hora certa') || p.includes('art 252') || p.includes('ocultar') || p.includes('ocultação')) {
      fallbackReply = `### ⚖️ Citação com Hora Certa (Arts. 252 a 254 do CPC)

**Requisitos e Procedimento Obrigatório:**
1. **2 Tentativas Anteriores com Suspeita Fundada de Ocultação:** O Oficial deve ter procurado o réu em seu domicílio ou residência por pelo menos **duas vezes** em dias/horários distintos e ter fundada suspeita de que ele está se ocultando (Art. 252, CPC).
2. **Notificação Prévia:** Avise qualquer pessoa da família, vizinho ou funcionário da portaria de que no **dia útil seguinte**, em **horário pré-determinado**, retornará para efetuar a citação.
3. **Comparecimento e Realização:** No dia e hora designados, compareça ao local:
   - Se o réu estiver presente: realize a citação pessoal e colha a nota de ciente.
   - Se o réu não estiver: declare a citação por hora certa realizada perante a pessoa da família ou vizinho, entregando a contrafé.
4. **Certidão Minuciosa:** Certifique detalhadamente os horários, as tentativas anteriores, a suspeita fundamentada e o nome/documento da pessoa notificada (Art. 253, § 1º).
5. **Comunicação pelo Escrivão (Art. 254):** Registre na certidão o cumprimento para que a serventia expeça carta de confirmação em 10 dias.`;
    } else if (p.includes('arrombamento') || p.includes('força policial') || p.includes('policial') || p.includes('846')) {
      fallbackReply = `### 🛡️ Cumprimento com Arrombamento e Força Policial (Art. 846 do CPC)

**Diretrizes Legais de Cumprimento:**
1. **Necessidade de Autorização Judicial Expressa:** Verifique se o mandado contém expressamente autorização para uso de força policial e arrombamento (Art. 846, *caput* do CPC).
2. **Cumprimento Conjunto (2 Oficiais):** Nos termos do Art. 846, § 1º, a diligência de arrombamento **deve ser cumprida por 2 Oficiais de Justiça** (Oficial Titular e Oficial Auxiliar).
3. **Presença de 2 Testemunhas:** Lavre o auto circunstanciado com a qualificação e assinatura de duas testemunhas que presenciaram a abertura forçada.
4. **Requisição de Apoio:** Em caso de risco iminente, contate a central de apoio ou o batalhão da Polícia Militar antes de adentrar o imóvel.
5. **Auto de Arrombamento e Imissão:** Descreva o estado do imóvel, bens inventariados e trancas substituídas.`;
    } else if (p.includes('feriado') || p.includes('domingo') || p.includes('noite') || p.includes('212') || p.includes('horário')) {
      fallbackReply = `### ⏰ Horários e Dias de Realização de Atos (Art. 212 do CPC)

- **Regra Geral:** Os atos processuais realizam-se em dias úteis, das **6h às 20h** (Art. 212, *caput*).
- **Exceções Legais sem necessidade de autorização prévia (Art. 212, § 2º):**
  - Citações, intimações e penhoras podem ser realizadas no período de férias forenses, feriados ou fora do horário regulamentar (das 20h às 6h) **independentemente de autorização judicial**, desde que haja risco de adiamento ou prejuízo.
- **Respeito ao Domicílio Noturno (CF/88, art. 5º, XI):** A entrada em domicílio sem consentimento durante o período noturno somente é admitida em caso de flagrante delito ou socorro. Cumprimento forçado de mandado somente **durante o dia**.`;
    } else {
      fallbackReply = `### 🤖 Resposta da IA Digital OficialJus

**Análise Operacional:**
Para a questão formulada (*"${prompt}"*), observe as melhores práticas do cumprimento de mandados:

1. **Fé Pública e Precaução:** Todos os atos praticados pelo Oficial gozam de presunção relativa de veracidade (fé pública). Registre horários precisos, características do local e eventuais recusas de assinatura com a nota de ciente.
2. **Prevenção de Nulidades:** Certifique sempre quem recebeu a ordem, documento exibido (RG/CPF) e data/hora. Se houver recusa, leia o teor do mandado perante a pessoa e declare-a intimada (Art. 251 CPC).
3. **Diligência em Campo:** Se necessitar de apoio operacional, designe um **Oficial Auxiliar** na aba de Mandados para cumprimento conjunto.`;
    }

    res.json({ reply: fallbackReply, provider: 'oficialjus-legal-engine' });
  }));

  // --- Offline Sync Batch ---
  app.post('/api/offline/sync', ah(async (req, res) => {
    const actor = await requireActor(req);
    const { pendingDiligencias = [], pendingMandados = [] } = req.body;

    const syncedDiligencias = [];
    for (const d of pendingDiligencias) syncedDiligencias.push(await db.createDiligencia(d, actor));
    const syncedMandados = [];
    for (const m of pendingMandados) syncedMandados.push(await db.createMandado(m, actor));

    res.json({
      success: true,
      syncedDiligenciasCount: syncedDiligencias.length,
      syncedMandadosCount: syncedMandados.length,
      timestamp: new Date().toISOString()
    });
  }));

  return app;
}
