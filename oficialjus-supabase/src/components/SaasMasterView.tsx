import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, 
  KeyRound, 
  Plus, 
  ShieldCheck, 
  CreditCard, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  DollarSign, 
  Users, 
  FileText, 
  ExternalLink, 
  RefreshCw, 
  Search, 
  Filter, 
  Check, 
  Copy, 
  QrCode, 
  Receipt, 
  Settings, 
  Trash2, 
  X, 
  Eye, 
  Sparkles,
  ChevronRight,
  TrendingUp,
  Landmark,
  FileSpreadsheet,
  Activity,
  MapPin,
  Camera,
  HardDrive,
  BarChart3,
  ShieldAlert,
  Flame,
  CheckCircle,
  FileCheck2,
  Lock,
  Download,
  Layers,
  ArrowUpRight,
  UserCheck,
  Calendar,
  Send,
  Zap,
  Globe,
  SlidersHorizontal,
  Server
} from 'lucide-react';
import { SaasAccount, SaasFatura, User, PlanoAssinatura, StatusPagamento, FormaPagamento } from '../types';
import { api, setCurrentUser } from '../services/api';

interface SaasMasterViewProps {
  currentUser: User;
  onImpersonateSuccess?: (user: User) => void;
  onRefreshGlobal?: () => void;
}

type TabType = 'todas_contas' | 'telemetria_ao_vivo' | 'faturamento_global' | 'bancos_dados';

export function SaasMasterView({ currentUser, onImpersonateSuccess, onRefreshGlobal }: SaasMasterViewProps) {
  const [accounts, setAccounts] = useState<SaasAccount[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<TabType>('todas_contas');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [planoFilter, setPlanoFilter] = useState<string>('todos');
  const [viewMode, setViewMode] = useState<'cards' | 'tabela'>('cards');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [isMasterPassModalOpen, setIsMasterPassModalOpen] = useState<boolean>(false);
  const [selectedAccountForFinance, setSelectedAccountForFinance] = useState<SaasAccount | null>(null);
  const [selectedAccountForAudit, setSelectedAccountForAudit] = useState<SaasAccount | null>(null);
  const [accountToEdit, setAccountToEdit] = useState<SaasAccount | null>(null);

  // Form State: New Account
  const [formAccount, setFormAccount] = useState({
    nome: '',
    razaoSocial: '',
    documento: '',
    responsavelNome: '',
    email: '',
    telefone: '',
    comarca: 'Comarca de São Paulo',
    vara: 'Central de Mandados (CEMAN)',
    tribunal: 'TJSP',
    plano: 'individual' as PlanoAssinatura,
    valorMensal: 149,
    statusPagamento: 'ativo' as StatusPagamento,
    formaPagamento: 'pix' as FormaPagamento,
    limiteMandados: 500,
    limiteUsuarios: 2,
    observacoes: '',
    // Initial User
    createInitialUser: true,
    userNome: '',
    userEmail: '',
    userMatricula: '',
    userCargo: 'titular' as any,
    userPassword: 'admin'
  });

  // Edit Account Form State
  const [editFormData, setEditFormData] = useState<Partial<SaasAccount>>({});

  // Master Password Form State
  const [currentMasterPassInput, setCurrentMasterPassInput] = useState<string>('');
  const [newMasterPassInput, setNewMasterPassInput] = useState<string>('');
  const [masterPassSuccessMsg, setMasterPassSuccessMsg] = useState<string | null>(null);
  const [masterPassErrorMsg, setMasterPassErrorMsg] = useState<string | null>(null);

  // Quick Action Feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const data = await api.getSaasAccounts();
      setAccounts(data);
    } catch (err: any) {
      showToast('Erro ao carregar contas SaaS: ' + (err.message || 'Falha de conexão'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  // Update calculated plan defaults when plan changes in form
  const handlePlanChange = (plano: PlanoAssinatura) => {
    let valor = 149;
    let mandados = 500;
    let usuarios = 2;

    if (plano === 'profissional') {
      valor = 389;
      mandados = 1500;
      usuarios = 10;
    } else if (plano === 'ceman_tribunal') {
      valor = 890;
      mandados = 5000;
      usuarios = 50;
    } else if (plano === 'corporativo') {
      valor = 1490;
      mandados = 20000;
      usuarios = 200;
    }

    setFormAccount(prev => ({
      ...prev,
      plano,
      valorMensal: valor,
      limiteMandados: mandados,
      limiteUsuarios: usuarios
    }));
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAccount.nome.trim() || !formAccount.email.trim()) {
      showToast('Preencha o nome da conta e o e-mail de contato.');
      return;
    }

    try {
      const payload = {
        accountData: {
          nome: formAccount.nome,
          razaoSocial: formAccount.razaoSocial || formAccount.nome,
          documento: formAccount.documento,
          responsavelNome: formAccount.responsavelNome || formAccount.userNome,
          email: formAccount.email,
          telefone: formAccount.telefone,
          comarca: formAccount.comarca,
          vara: formAccount.vara,
          tribunal: formAccount.tribunal,
          plano: formAccount.plano,
          valorMensal: Number(formAccount.valorMensal),
          statusPagamento: formAccount.statusPagamento,
          formaPagamento: formAccount.formaPagamento,
          limiteMandados: Number(formAccount.limiteMandados),
          limiteUsuarios: Number(formAccount.limiteUsuarios),
          observacoes: formAccount.observacoes
        },
        initialUserData: formAccount.createInitialUser ? {
          nome: formAccount.userNome || formAccount.responsavelNome || 'Oficial Responsável',
          email: formAccount.userEmail || formAccount.email,
          matricula: formAccount.userMatricula || `OJ-${Math.floor(10000 + Math.random() * 90000)}`,
          role: 'oficial',
          tipoCargo: formAccount.userCargo
        } : undefined,
        initialPassword: formAccount.userPassword || 'admin'
      };

      await api.createSaasAccount(payload);
      showToast(`Conta SaaS "${formAccount.nome}" provisionada com sucesso!`);
      setIsCreateModalOpen(false);
      loadAccounts();
      if (onRefreshGlobal) onRefreshGlobal();
    } catch (err: any) {
      showToast('Erro ao criar conta: ' + (err.message || 'Falha'));
    }
  };

  const handleOpenEdit = (acc: SaasAccount) => {
    setAccountToEdit(acc);
    setEditFormData({
      nome: acc.nome,
      razaoSocial: acc.razaoSocial,
      responsavelNome: acc.responsavelNome,
      email: acc.email,
      telefone: acc.telefone,
      comarca: acc.comarca,
      vara: acc.vara,
      tribunal: acc.tribunal,
      plano: acc.plano,
      valorMensal: acc.valorMensal,
      statusPagamento: acc.statusPagamento,
      formaPagamento: acc.formaPagamento,
      limiteMandados: acc.limiteMandados,
      limiteUsuarios: acc.limiteUsuarios
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountToEdit) return;

    try {
      await api.updateSaasAccount(accountToEdit.id, editFormData);
      showToast(`Dados da conta "${accountToEdit.nome}" atualizados com sucesso!`);
      setAccountToEdit(null);
      loadAccounts();
      if (onRefreshGlobal) onRefreshGlobal();
    } catch (err: any) {
      showToast('Erro ao atualizar conta: ' + err.message);
    }
  };

  const handleConfirmPayment = async (accountId: string, faturaId?: string) => {
    try {
      await api.confirmSaasPayment(accountId, faturaId);
      showToast('Pagamento confirmado e assinatura renovada por 30 dias!');
      loadAccounts();
      if (selectedAccountForFinance && selectedAccountForFinance.id === accountId) {
        const updatedAcc = await api.getSaasAccount(accountId);
        setSelectedAccountForFinance(updatedAcc);
      }
      if (onRefreshGlobal) onRefreshGlobal();
    } catch (err: any) {
      showToast('Erro ao confirmar pagamento: ' + err.message);
    }
  };

  const handleToggleStatus = async (accountId: string, newStatus: StatusPagamento) => {
    try {
      await api.toggleSaasAccountStatus(accountId, newStatus);
      showToast(`Status da conta alterado para ${newStatus.toUpperCase()}`);
      loadAccounts();
    } catch (err: any) {
      showToast('Erro ao alterar status: ' + err.message);
    }
  };

  const handleDeleteAccount = async (account: SaasAccount) => {
    if (account.id === 'acc_tjsp_central') {
      alert('A conta matriz institucional não pode ser removida.');
      return;
    }
    if (!window.confirm(`Tem certeza que deseja excluir definitivamente a conta "${account.nome}" e todo o seu banco de dados de mandados e oficiais?`)) {
      return;
    }

    try {
      await api.deleteSaasAccount(account.id);
      showToast(`Conta "${account.nome}" excluída com sucesso.`);
      loadAccounts();
    } catch (err: any) {
      showToast('Erro ao excluir conta: ' + err.message);
    }
  };

  const handleImpersonate = async (account: SaasAccount) => {
    try {
      const res = await api.impersonateUser(account.id);
      if (res && res.user) {
        setCurrentUser(res.user, res.token);
        showToast(`Acesso Master ativado na conta "${account.nome}"!`);
        if (onImpersonateSuccess) {
          onImpersonateSuccess(res.user);
        }
      }
    } catch (err: any) {
      showToast('Erro ao iniciar Acesso Master: ' + err.message);
    }
  };

  const handleChangeMasterPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMasterPassErrorMsg(null);
    setMasterPassSuccessMsg(null);

    try {
      await api.changeMasterPassword({
        currentMasterPassword: currentMasterPassInput,
        newMasterPassword: newMasterPassInput
      });
      setMasterPassSuccessMsg('Senha Master do SaaS atualizada com sucesso!');
      setCurrentMasterPassInput('');
      setNewMasterPassInput('');
      setTimeout(() => {
        setIsMasterPassModalOpen(false);
        setMasterPassSuccessMsg(null);
      }, 2000);
    } catch (err: any) {
      setMasterPassErrorMsg(err.message || 'Senha master atual incorreta.');
    }
  };

  const handleGenerateInvoice = async (accountId: string) => {
    try {
      await api.createSaasInvoice(accountId, {
        mesReferencia: `Mensalidade ${new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`
      });
      showToast('Nova fatura PIX / Boleto gerada com sucesso!');
      loadAccounts();
      if (selectedAccountForFinance && selectedAccountForFinance.id === accountId) {
        const updatedAcc = await api.getSaasAccount(accountId);
        setSelectedAccountForFinance(updatedAcc);
      }
    } catch (err: any) {
      showToast('Erro ao gerar fatura: ' + err.message);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    showToast(`${label} copiado para a área de transferência!`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const exportMasterReportCSV = () => {
    const headers = [
      'ID Conta', 'Nome da Conta', 'Tribunal', 'Comarca', 'Responsável', 'Documento',
      'Plano', 'Status Pagamento', 'Mensalidade R$', 'Vencimento',
      'Mandados Ativos', 'Mandados Cumpridos', 'Mandados Pendentes', 'Mandados Urgentes', 'Mandados Negativos',
      'Taxa Cumprimento (%)', 'Diligências Totais', 'Certidões Emitidas', 'Fotos Anexadas', 'Espaço MB',
      'Oficiais Ativos', 'Limite Oficiais', 'Última Atividade'
    ];

    const rows = accounts.map(a => [
      a.id,
      `"${a.nome.replace(/"/g, '""')}"`,
      a.tribunal,
      `"${a.comarca}"`,
      `"${a.responsavelNome}"`,
      a.documento,
      a.plano,
      a.statusPagamento,
      a.valorMensal.toFixed(2),
      a.dataVencimento ? a.dataVencimento.slice(0, 10) : 'N/A',
      a.totalMandadosAtivos || 0,
      a.mandadosCumpridos || 0,
      a.mandadosPendentes || 0,
      a.mandadosUrgentes || 0,
      a.mandadosNegativos || 0,
      `${a.taxaCumprimento || 0}%`,
      a.totalDiligencias || 0,
      a.certidoesEmitidas || 0,
      a.fotosAnexadas || 0,
      a.armazenamentoEstimadoMB || 0,
      a.totalUsuariosAtivos || 1,
      a.limiteUsuarios,
      `"${a.ultimaAtividade || 'Ativo recentemente'}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `relatorio_master_saas_operacoes_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Relatório Master exportado com sucesso em CSV!');
  };

  // Operational Global Consolidations
  const globalMetrics = useMemo(() => {
    const totalContas = accounts.length;
    const contasAtivas = accounts.filter(a => a.statusPagamento === 'ativo').length;
    const contasPendentes = accounts.filter(a => a.statusPagamento === 'pendente').length;
    const contasTrial = accounts.filter(a => a.statusPagamento === 'trial' || a.isTrial).length;
    const contasBloqueadas = accounts.filter(a => a.statusPagamento === 'bloqueado' || a.statusPagamento === 'cancelado').length;
    
    const mrrTotal = accounts
      .filter(a => a.statusPagamento === 'ativo')
      .reduce((acc, curr) => acc + (curr.valorMensal || 0), 0);

    const mandadosTotais = accounts.reduce((acc, curr) => acc + (curr.totalMandadosAtivos || 0), 0);
    const mandadosCumpridos = accounts.reduce((acc, curr) => acc + (curr.mandadosCumpridos || 0), 0);
    const mandadosPendentes = accounts.reduce((acc, curr) => acc + (curr.mandadosPendentes || 0), 0);
    const mandadosUrgentes = accounts.reduce((acc, curr) => acc + (curr.mandadosUrgentes || 0), 0);
    const mandadosNegativos = accounts.reduce((acc, curr) => acc + (curr.mandadosNegativos || 0), 0);

    const totalDiligencias = accounts.reduce((acc, curr) => acc + (curr.totalDiligencias || 0), 0);
    const certidoesEmitidas = accounts.reduce((acc, curr) => acc + (curr.certidoesEmitidas || 0), 0);
    const fotosAnexadas = accounts.reduce((acc, curr) => acc + (curr.fotosAnexadas || 0), 0);
    const espacoTotalMB = accounts.reduce((acc, curr) => acc + (curr.armazenamentoEstimadoMB || 0), 0);
    const totalOficiais = accounts.reduce((acc, curr) => acc + (curr.totalUsuariosAtivos || 1), 0);

    const totalResolvidos = mandadosCumpridos + mandadosNegativos;
    const taxaGlobalCumprimento = mandadosTotais > 0 
      ? Math.round((mandadosCumpridos / (mandadosCumpridos + mandadosPendentes || 1)) * 100)
      : 0;

    return {
      totalContas,
      contasAtivas,
      contasPendentes,
      contasTrial,
      contasBloqueadas,
      mrrTotal,
      mandadosTotais,
      mandadosCumpridos,
      mandadosPendentes,
      mandadosUrgentes,
      mandadosNegativos,
      totalResolvidos,
      totalDiligencias,
      certidoesEmitidas,
      fotosAnexadas,
      espacoTotalMB,
      totalOficiais,
      taxaGlobalCumprimento
    };
  }, [accounts]);

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    return accounts.filter(acc => {
      const matchesSearch = 
        acc.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.responsavelNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.documento.includes(searchTerm) ||
        acc.comarca.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acc.tribunal.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'todos' || acc.statusPagamento === statusFilter;
      const matchesPlano = planoFilter === 'todos' || acc.plano === planoFilter;

      return matchesSearch && matchesStatus && matchesPlano;
    });
  }, [accounts, searchTerm, statusFilter, planoFilter]);

  // All Invoices Consolidated
  const allInvoices = useMemo(() => {
    const list: (SaasFatura & { accountNome: string; comarca: string; tribunal: string })[] = [];
    accounts.forEach(acc => {
      if (acc.faturas) {
        acc.faturas.forEach(fat => {
          list.push({
            ...fat,
            accountNome: acc.nome,
            comarca: acc.comarca,
            tribunal: acc.tribunal
          });
        });
      }
    });
    return list.sort((a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime());
  }, [accounts]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-amber-300 border border-amber-500/40 px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 text-sm font-medium">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Banner: Master Access Status & Global Controls */}
      <div className="bg-gradient-to-r from-amber-500/20 via-slate-900 to-slate-950 border border-amber-500/40 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 relative z-10">
          
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 flex items-center justify-center shadow-xl shadow-amber-500/30 ring-2 ring-amber-400/50 shrink-0">
              <KeyRound className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  Painel de Controle do Administrador Master
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-400 text-slate-950 border border-amber-300 shadow-xs flex items-center gap-1">
                  <KeyRound className="w-3 h-3" />
                  <span>Acesso Master Universal</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Operação Multi-Tenant Ativa
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
                Visão consolidada de todas as contas ativas, telemetria em tempo real das diligências, mandados cumpridos, fé pública e faturamento recorrente.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full lg:w-auto">
            <button
              type="button"
              id="btn-export-master-report"
              onClick={exportMasterReportCSV}
              className="flex-1 lg:flex-initial flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-600 transition-all cursor-pointer shadow-xs"
              title="Exportar dados consolidados em planilha CSV"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Exportar CSV</span>
            </button>

            <button
              type="button"
              id="btn-master-config"
              onClick={() => setIsMasterPassModalOpen(true)}
              className="flex-1 lg:flex-initial flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 transition-all cursor-pointer shadow-xs"
            >
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>Senha Master Global</span>
            </button>

            <button
              type="button"
              id="btn-new-saas-account"
              onClick={() => setIsCreateModalOpen(true)}
              className="flex-1 lg:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 shadow-lg shadow-amber-500/30 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Nova Conta SaaS</span>
            </button>
          </div>

        </div>
      </div>

      {/* Global Telemetry KPI Ribbon (Operation + Financials) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        
        {/* Total Contas */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">
            <span>Contas Ativas</span>
            <Building2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {globalMetrics.contasAtivas} <span className="text-xs font-normal text-slate-400">/ {globalMetrics.totalContas}</span>
          </div>
          <div className="text-[10px] text-emerald-500 mt-1 flex items-center gap-1 font-bold">
            <CheckCircle2 className="w-3 h-3" />
            <span>{globalMetrics.contasTrial} em degustação</span>
          </div>
        </div>

        {/* MRR */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">
            <span>Receita Mensal (MRR)</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
            R$ {globalMetrics.mrrTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            Anual: R$ {(globalMetrics.mrrTotal * 12).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
          </div>
        </div>

        {/* Total Mandados em Campo */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">
            <span>Mandados Totais</span>
            <FileText className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {globalMetrics.mandadosTotais}
          </div>
          <div className="text-[10px] text-blue-500 mt-1 flex items-center gap-1 font-bold">
            <Activity className="w-3 h-3" />
            <span>{globalMetrics.mandadosPendentes} em andamento</span>
          </div>
        </div>

        {/* Taxa de Cumprimento Positivo */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">
            <span>Eficiência Global</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {globalMetrics.taxaGlobalCumprimento}%
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            {globalMetrics.mandadosCumpridos} cumpridos com sucesso
          </div>
        </div>

        {/* Total Diligências com GPS */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">
            <span>Diligências & GPS</span>
            <MapPin className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400">
            {globalMetrics.totalDiligencias}
          </div>
          <div className="text-[10px] text-purple-500 mt-1 flex items-center gap-1 font-bold">
            <Camera className="w-3 h-3" />
            <span>{globalMetrics.fotosAnexadas} fotos registradas</span>
          </div>
        </div>

        {/* Certidões com Fé Pública */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-1 font-medium">
            <span>Certidões Emitidas</span>
            <FileCheck2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">
            {globalMetrics.certidoesEmitidas}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">
            {globalMetrics.totalOficiais} oficiais operando
          </div>
        </div>

      </div>

      {/* Navigation Tabs for Master Operations */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          
          <button
            type="button"
            id="tab-todas-contas"
            onClick={() => setActiveTab('todas_contas')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'todas_contas'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Contas Ativas & Operações ({accounts.length})</span>
          </button>

          <button
            type="button"
            id="tab-telemetria-ao-vivo"
            onClick={() => setActiveTab('telemetria_ao_vivo')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'telemetria_ao_vivo'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Activity className="w-4 h-4 text-emerald-500" />
            <span>Telemetria em Tempo Real</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          </button>

          <button
            type="button"
            id="tab-faturamento-global"
            onClick={() => setActiveTab('faturamento_global')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'faturamento_global'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Receipt className="w-4 h-4 text-blue-500" />
            <span>Faturamento & Faturas PIX ({allInvoices.length})</span>
          </button>

          <button
            type="button"
            id="tab-bancos-dados"
            onClick={() => setActiveTab('bancos_dados')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'bancos_dados'
                ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Server className="w-4 h-4 text-purple-500" />
            <span>Bancos de Dados & Storage</span>
          </button>

        </div>

        {activeTab === 'todas_contas' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white bg-slate-900'
              }`}
              title="Visualização em Cartões Operacionais"
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tabela')}
              className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'tabela'
                  ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                  : 'text-slate-400 hover:text-white bg-slate-900'
              }`}
              title="Visualização em Tabela Consolidada"
            >
              <BarChart3 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* TAB 1: TODAS AS CONTAS E OPERAÇÕES */}
      {/* ======================================================== */}
      {activeTab === 'todas_contas' && (
        <div className="space-y-4">
          
          {/* Filters & Search Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por conta, comarca, tribunal, oficial..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9.5 pr-4 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-hidden focus:border-amber-400"
              />
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Filter className="w-3.5 h-3.5" />
                <span>Status:</span>
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 outline-hidden cursor-pointer font-medium"
              >
                <option value="todos">Todos os Status</option>
                <option value="ativo">Ativo / Pago</option>
                <option value="pendente">Pendente de Pagamento</option>
                <option value="trial">Trial / Degustação</option>
                <option value="bloqueado">Bloqueado</option>
              </select>

              <select
                value={planoFilter}
                onChange={(e) => setPlanoFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 outline-hidden cursor-pointer font-medium"
              >
                <option value="todos">Todos os Planos</option>
                <option value="individual">Individual (R$ 149)</option>
                <option value="profissional">Profissional (R$ 389)</option>
                <option value="ceman_tribunal">CEMAN Tribunal (R$ 890)</option>
                <option value="corporativo">Corporativo (R$ 1490)</option>
              </select>

              <button
                type="button"
                onClick={loadAccounts}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 transition-colors"
                title="Atualizar lista em tempo real"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Accounts List / Cards */}
          {filteredAccounts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-400">
              <Building2 className="w-12 h-12 mx-auto text-slate-500/50 mb-3" />
              <p className="text-sm font-semibold">Nenhuma conta encontrada com os filtros selecionados.</p>
              <button
                type="button"
                onClick={() => { setSearchTerm(''); setStatusFilter('todos'); setPlanoFilter('todos'); }}
                className="mt-3 text-xs text-amber-500 hover:underline font-bold"
              >
                Limpar filtros de busca
              </button>
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 gap-4">
              {filteredAccounts.map((acc) => {
                const isAtivo = acc.statusPagamento === 'ativo';
                const isPendente = acc.statusPagamento === 'pendente';
                const isTrial = acc.statusPagamento === 'trial' || acc.isTrial;
                const isBloqueado = acc.statusPagamento === 'bloqueado' || acc.statusPagamento === 'cancelado';

                const mandadosUrgentes = acc.mandadosUrgentes || 0;
                const taxa = acc.taxaCumprimento || 0;

                return (
                  <div 
                    key={acc.id}
                    className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-xs hover:shadow-md transition-all ${
                      acc.id === 'acc_tjsp_central' 
                        ? 'border-amber-500/40 ring-1 ring-amber-400/20' 
                        : isBloqueado
                        ? 'border-rose-500/30 opacity-75'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    
                    {/* Header Row of the Account Card */}
                    <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                      
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg shrink-0 ${
                          acc.id === 'acc_tjsp_central' 
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : isAtivo
                            ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                            : isPendente
                            ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          <Building2 className="w-6 h-6" />
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                              {acc.nome}
                            </h2>

                            {acc.id === 'acc_tjsp_central' && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 border border-amber-300">
                                Matriz CEMAN
                              </span>
                            )}

                            {/* Status Badge */}
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                              isAtivo
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30'
                                : isPendente
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                                : isTrial
                                ? 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/30'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30'
                            }`}>
                              {acc.statusPagamento === 'ativo' ? 'Ativo / Pago' : acc.statusPagamento.toUpperCase()}
                            </span>

                            {/* Plan Badge */}
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              PLANO {acc.plano.toUpperCase()}
                            </span>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1 flex-wrap">
                            <span><strong className="text-slate-700 dark:text-slate-300">Comarca:</strong> {acc.comarca} ({acc.tribunal})</span>
                            <span>•</span>
                            <span><strong className="text-slate-700 dark:text-slate-300">Responsável:</strong> {acc.responsavelNome}</span>
                            <span>•</span>
                            <span><strong className="text-slate-700 dark:text-slate-300">Doc:</strong> {acc.documento}</span>
                          </div>
                        </div>
                      </div>

                      {/* Primary Direct Impersonate Button */}
                      <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
                        <button
                          type="button"
                          id={`btn-impersonate-${acc.id}`}
                          onClick={() => handleImpersonate(acc)}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                          title="Acessar comarca com Acesso Master instantâneo"
                        >
                          <KeyRound className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Acessar como Master →</span>
                        </button>
                      </div>

                    </div>

                    {/* Operational Telemetry Grid for this Account */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 py-4 my-2 border-b border-slate-100 dark:border-slate-800/80">
                      
                      {/* Mandados em Andamento / Capacidade */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                          <span>Mandados / Limite</span>
                          <FileText className="w-3.5 h-3.5 text-blue-400" />
                        </div>
                        <div className="text-base font-extrabold text-slate-900 dark:text-white">
                          {acc.totalMandadosAtivos || 0} <span className="text-xs font-normal text-slate-400">/ {acc.limiteMandados}</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                          <div 
                            className="bg-blue-500 h-full rounded-full" 
                            style={{ width: `${Math.min(100, ((acc.totalMandadosAtivos || 0) / (acc.limiteMandados || 500)) * 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Mandados Cumpridos & Taxa */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                          <span>Cumprimento</span>
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                          {taxa}%
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {acc.mandadosCumpridos || 0} cumpridos com êxito
                        </div>
                      </div>

                      {/* Diligências & Fotos */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                          <span>Diligências / Fotos</span>
                          <Camera className="w-3.5 h-3.5 text-purple-400" />
                        </div>
                        <div className="text-base font-extrabold text-purple-600 dark:text-purple-400">
                          {acc.totalDiligencias || 0} <span className="text-xs font-normal text-slate-400">dil.</span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          {acc.fotosAnexadas || 0} fotos ({acc.armazenamentoEstimadoMB || 1} MB)
                        </div>
                      </div>

                      {/* Certidões com Fé Pública */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                          <span>Certidões Emitidas</span>
                          <FileCheck2 className="w-3.5 h-3.5 text-amber-400" />
                        </div>
                        <div className="text-base font-extrabold text-amber-600 dark:text-amber-400">
                          {acc.certidoesEmitidas || 0}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          ICP-Brasil com Fé Pública
                        </div>
                      </div>

                      {/* Oficiais Ativos */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                          <span>Oficiais Ativos</span>
                          <Users className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div className="text-base font-extrabold text-slate-900 dark:text-white">
                          {acc.totalUsuariosAtivos || 1} <span className="text-xs font-normal text-slate-400">/ {acc.limiteUsuarios}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          Oficiais autorizados
                        </div>
                      </div>

                      {/* Financeiro / Mensalidade */}
                      <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-1">
                          <span>Mensalidade</span>
                          <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                        </div>
                        <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                          R$ {acc.valorMensal.toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                          Venc: {acc.dataVencimento ? new Date(acc.dataVencimento).toLocaleDateString('pt-BR') : 'Indet.'}
                        </div>
                      </div>

                    </div>

                    {/* Footer Row: Quick Controls and Audits */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400">
                      
                      <div className="flex items-center gap-3 flex-wrap text-[11px]">
                        <span className="flex items-center gap-1">
                          <Activity className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Última Atividade: <strong className="text-slate-700 dark:text-slate-300">{acc.ultimaAtividade || 'Ativo hoje'}</strong></span>
                        </span>
                        <span>•</span>
                        <span>E-mail: <strong className="text-slate-700 dark:text-slate-300">{acc.email}</strong></span>
                        {acc.telefone && (
                          <>
                            <span>•</span>
                            <span>Tel: <strong className="text-slate-700 dark:text-slate-300">{acc.telefone}</strong></span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
                        
                        {/* Extrato Operacional Modal */}
                        <button
                          type="button"
                          id={`btn-audit-${acc.id}`}
                          onClick={() => setSelectedAccountForAudit(acc)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          title="Ver raio-x operacional da comarca"
                        >
                          <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
                          <span>Extrato Operacional</span>
                        </button>

                        {/* Faturas & PIX Modal */}
                        <button
                          type="button"
                          id={`btn-finance-${acc.id}`}
                          onClick={() => setSelectedAccountForFinance(acc)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          title="Ver faturas, gerar PIX e recibos"
                        >
                          <Receipt className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Faturas / PIX ({acc.faturas?.length || 0})</span>
                        </button>

                        {/* Quick Confirm Payment if pending */}
                        {isPendente && (
                          <button
                            type="button"
                            id={`btn-pay-${acc.id}`}
                            onClick={() => handleConfirmPayment(acc.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 transition-colors cursor-pointer shadow-xs"
                            title="Confirmar pagamento e renovar por 30 dias"
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span>Baixar Pagamento</span>
                          </button>
                        )}

                        {/* Edit Limits & Plan */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(acc)}
                          className="p-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Editar limites, plano e cadastro"
                        >
                          <Settings className="w-3.5 h-3.5" />
                        </button>

                        {/* Toggle Status (Block / Unblock) */}
                        {isAtivo ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(acc.id, 'bloqueado')}
                            className="p-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Bloquear conta por inadimplência"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(acc.id, 'ativo')}
                            className="p-2 rounded-lg text-xs text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                            title="Reativar conta"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete Account */}
                        {acc.id !== 'acc_tjsp_central' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAccount(acc)}
                            className="p-2 rounded-lg text-xs text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Excluir conta definitivamente"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                      </div>

                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            /* Table View */
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                  <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3.5">Comarca / Conta</th>
                      <th className="p-3.5">Responsável / Doc</th>
                      <th className="p-3.5">Plano / Valor</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-center">Mandados</th>
                      <th className="p-3.5 text-center">Cumprimento</th>
                      <th className="p-3.5 text-center">Diligências</th>
                      <th className="p-3.5 text-center">Oficiais</th>
                      <th className="p-3.5 text-right">Ações Master</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAccounts.map((acc) => (
                      <tr key={acc.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <span>{acc.nome}</span>
                            {acc.id === 'acc_tjsp_central' && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 font-black">MATRIZ</span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 font-normal">{acc.comarca} ({acc.tribunal})</div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-semibold">{acc.responsavelNome}</div>
                          <div className="text-[10px] text-slate-400">{acc.documento}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-bold text-amber-500 uppercase text-[11px]">{acc.plano}</div>
                          <div className="text-[10px] text-emerald-500 font-semibold">R$ {acc.valorMensal.toFixed(2)}/mês</div>
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            acc.statusPagamento === 'ativo' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {acc.statusPagamento}
                          </span>
                        </td>
                        <td className="p-3.5 text-center font-bold">
                          {acc.totalMandadosAtivos || 0} / {acc.limiteMandados}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className="font-extrabold text-emerald-500">{acc.taxaCumprimento || 0}%</span>
                          <div className="text-[9px] text-slate-400">{acc.mandadosCumpridos || 0} cumpridos</div>
                        </td>
                        <td className="p-3.5 text-center font-semibold">
                          {acc.totalDiligencias || 0} dil.
                        </td>
                        <td className="p-3.5 text-center font-semibold">
                          {acc.totalUsuariosAtivos || 1} / {acc.limiteUsuarios}
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleImpersonate(acc)}
                              className="px-2.5 py-1 rounded-lg text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300"
                              title="Acessar conta em Modo Master"
                            >
                              ⚡ Acessar
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedAccountForAudit(acc)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-slate-800"
                              title="Ver Extrato"
                            >
                              <BarChart3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedAccountForFinance(acc)}
                              className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 bg-slate-800"
                              title="Faturas / PIX"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: TELEMETRIA EM TEMPO REAL (CROSS-TENANT FEED) */}
      {/* ======================================================== */}
      {activeTab === 'telemetria_ao_vivo' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Activity className="w-5 h-5 text-emerald-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Feed de Eventos e Diligências em Campo (Todas as Comarcas)
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Atualização em tempo real de mandados, fotos e certidões
              </span>
            </div>

            <div className="space-y-3">
              {accounts.map((acc, idx) => (
                <div 
                  key={acc.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800/80 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                      {acc.tribunal}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs text-slate-900 dark:text-white">{acc.nome}</span>
                        <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-800 text-slate-300 font-mono">
                          {acc.comarca}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{acc.mandadosCumpridos || 0} cumpridos com êxito</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Responsável: <strong className="text-slate-700 dark:text-slate-300">{acc.responsavelNome}</strong> • {acc.totalDiligencias || 0} diligências realizadas com geolocalização e {acc.fotosAnexadas || 0} fotos registradas.
                      </p>
                      <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2">
                        <span>Última certidão emitida com fé pública: {acc.ultimaAtividade || 'Hoje'}</span>
                        <span>•</span>
                        <span>Espaço consumido: {acc.armazenamentoEstimadoMB || 1} MB</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleImpersonate(acc)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 shrink-0"
                  >
                    Inspecionar Comarca
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: CENTRO FINANCEIRO & FATURAS GLOBAIS */}
      {/* ======================================================== */}
      {activeTab === 'faturamento_global' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4 flex-wrap gap-2">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-5 h-5 text-emerald-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Controle Consolidado de Faturas e Recebimentos PIX/Boleto
                </h2>
              </div>
              <div className="text-xs text-slate-400">
                Receita Total Mapeada: <strong className="text-emerald-400 font-mono">R$ {globalMetrics.mrrTotal.toFixed(2)}/mês</strong>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-950 text-[11px] uppercase font-bold text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3.5">Fatura Nº</th>
                    <th className="p-3.5">Conta / Comarca</th>
                    <th className="p-3.5">Mês de Referência</th>
                    <th className="p-3.5">Valor (R$)</th>
                    <th className="p-3.5">Forma</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Ações de Cobrança</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        Nenhuma fatura gerada no momento.
                      </td>
                    </tr>
                  ) : (
                    allInvoices.map((fat) => (
                      <tr key={fat.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">
                          {fat.numeroFatura}
                        </td>
                        <td className="p-3.5">
                          <div className="font-bold">{fat.accountNome}</div>
                          <div className="text-[10px] text-slate-400">{fat.comarca} ({fat.tribunal})</div>
                        </td>
                        <td className="p-3.5 font-medium">
                          {fat.mesReferencia}
                        </td>
                        <td className="p-3.5 font-mono font-bold text-amber-500">
                          R$ {fat.valor.toFixed(2)}
                        </td>
                        <td className="p-3.5 uppercase text-[10px] font-bold">
                          {fat.formaPagamento}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            fat.status === 'pago' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                          }`}>
                            {fat.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {fat.codigoPix && (
                              <button
                                type="button"
                                onClick={() => copyToClipboard(fat.codigoPix || '', 'Chave PIX')}
                                className="px-2.5 py-1 rounded-lg text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 flex items-center gap-1"
                              >
                                <QrCode className="w-3 h-3" />
                                <span>Copiar PIX</span>
                              </button>
                            )}
                            {fat.status !== 'pago' && (
                              <button
                                type="button"
                                onClick={() => handleConfirmPayment(fat.accountId, fat.id)}
                                className="px-2.5 py-1 rounded-lg text-xs font-black text-slate-950 bg-emerald-400 hover:bg-emerald-300"
                              >
                                Baixar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: BANCOS DE DADOS & STORAGE */}
      {/* ======================================================== */}
      {activeTab === 'bancos_dados' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <Server className="w-5 h-5 text-purple-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Infraestrutura de Dados & Particionamento Multi-Tenant
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Isolamento lógico e criptografia de fé pública em repouso
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {accounts.map((acc) => (
                <div key={acc.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-white truncate">{acc.nome}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono">ONLINE</span>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-400">
                    <div className="flex justify-between">
                      <span>Tenant ID:</span>
                      <strong className="font-mono text-slate-300">{acc.id}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Comarca / Tribunal:</span>
                      <strong className="text-slate-300">{acc.comarca} ({acc.tribunal})</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Mandados no Banco:</span>
                      <strong className="text-slate-300">{acc.totalMandadosAtivos || 0} registros</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Fotos & Mídias:</span>
                      <strong className="text-slate-300">{acc.fotosAnexadas || 0} anexos</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Storage Estimado:</span>
                      <strong className="text-purple-400">{acc.armazenamentoEstimadoMB || 1} MB</strong>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleImpersonate(acc)}
                      className="text-xs font-bold text-amber-400 hover:underline flex items-center gap-1"
                    >
                      <span>Acessar Banco de Dados</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 1: Extrato Operacional Completo da Comarca --- */}
      {selectedAccountForAudit && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl my-8 text-white animate-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black">Extrato Operacional da Comarca</h3>
                  <p className="text-xs text-slate-400">{selectedAccountForAudit.nome} • {selectedAccountForAudit.comarca} ({selectedAccountForAudit.tribunal})</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedAccountForAudit(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Mandados Cumpridos</span>
                <span className="text-xl font-black text-emerald-400">{selectedAccountForAudit.mandadosCumpridos || 0}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Em Diligência</span>
                <span className="text-xl font-black text-blue-400">{selectedAccountForAudit.mandadosPendentes || 0}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Plantão / Urgentes</span>
                <span className="text-xl font-black text-rose-400">{selectedAccountForAudit.mandadosUrgentes || 0}</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Taxa de Eficiência</span>
                <span className="text-xl font-black text-amber-400">{selectedAccountForAudit.taxaCumprimento || 0}%</span>
              </div>
            </div>

            <div className="space-y-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs mb-5">
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Oficiais Cadastrados:</span>
                <strong className="text-white">{selectedAccountForAudit.totalUsuariosAtivos || 1} oficiais (Limite: {selectedAccountForAudit.limiteUsuarios})</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Diligências com GPS Registradas:</span>
                <strong className="text-white">{selectedAccountForAudit.totalDiligencias || 0} diligências</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Certidões Emitidas com Fé Pública:</span>
                <strong className="text-white">{selectedAccountForAudit.certidoesEmitidas || 0} certidões</strong>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-900">
                <span className="text-slate-400">Fotos e Mídias em Nuvem:</span>
                <strong className="text-white">{selectedAccountForAudit.fotosAnexadas || 0} fotos ({selectedAccountForAudit.armazenamentoEstimadoMB || 1} MB)</strong>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Plano Contratado:</span>
                <strong className="text-amber-300">PLANO {selectedAccountForAudit.plano.toUpperCase()} (R$ {selectedAccountForAudit.valorMensal.toFixed(2)}/mês)</strong>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setSelectedAccountForAudit(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800"
              >
                Fechar
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = selectedAccountForAudit;
                  setSelectedAccountForAudit(null);
                  handleImpersonate(target);
                }}
                className="px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Acessar esta Comarca em Modo Master →</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- MODAL 2: Editar Limites & Cadastro da Conta --- */}
      {accountToEdit && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl my-8 text-white animate-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black">Editar Limites & Cadastro</h3>
                  <p className="text-xs text-slate-400">{accountToEdit.nome}</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setAccountToEdit(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Nome da Conta</label>
                  <input
                    type="text"
                    required
                    value={editFormData.nome || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, nome: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Responsável</label>
                  <input
                    type="text"
                    required
                    value={editFormData.responsavelNome || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, responsavelNome: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">E-mail</label>
                  <input
                    type="email"
                    required
                    value={editFormData.email || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Telefone</label>
                  <input
                    type="text"
                    value={editFormData.telefone || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, telefone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-950 rounded-2xl border border-slate-800">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Limite de Mandados</label>
                  <input
                    type="number"
                    value={editFormData.limiteMandados || 500}
                    onChange={(e) => setEditFormData({ ...editFormData, limiteMandados: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Limite de Oficiais</label>
                  <input
                    type="number"
                    value={editFormData.limiteUsuarios || 2}
                    onChange={(e) => setEditFormData({ ...editFormData, limiteUsuarios: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Valor Mensal (R$)</label>
                  <input
                    type="number"
                    value={editFormData.valorMensal || 149}
                    onChange={(e) => setEditFormData({ ...editFormData, valorMensal: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setAccountToEdit(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* --- MODAL 3: Nova Conta SaaS (Provisionamento Completo) --- */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl my-8 text-white animate-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black">Provisionar Nova Conta SaaS</h3>
                  <p className="text-xs text-slate-400">Cadastre um tribunal, comarca ou oficial com banco de dados isolado</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-4">
              
              {/* Section 1: Dados da Conta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Nome da Conta / Tribunal / Vara *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAccount.nome}
                    onChange={(e) => setFormAccount({ ...formAccount, nome: e.target.value })}
                    placeholder="Ex: Central de Mandados de Campinas"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-hidden focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    CNPJ ou CPF do Contratante *
                  </label>
                  <input
                    type="text"
                    value={formAccount.documento}
                    onChange={(e) => setFormAccount({ ...formAccount, documento: e.target.value })}
                    placeholder="00.000.000/0001-00 ou CPF"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-hidden focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Nome do Responsável / Oficial Titular *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAccount.responsavelNome}
                    onChange={(e) => setFormAccount({ ...formAccount, responsavelNome: e.target.value, userNome: e.target.value })}
                    placeholder="Ex: Dr. Fernando Medeiros"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-hidden focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    E-mail para Cobrança e Acesso *
                  </label>
                  <input
                    type="email"
                    required
                    value={formAccount.email}
                    onChange={(e) => setFormAccount({ ...formAccount, email: e.target.value, userEmail: e.target.value })}
                    placeholder="contato@comarca.jus.br"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-hidden focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formAccount.telefone}
                    onChange={(e) => setFormAccount({ ...formAccount, telefone: e.target.value })}
                    placeholder="(11) 98888-7777"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-hidden focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                    Comarca & Tribunal
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formAccount.comarca}
                      onChange={(e) => setFormAccount({ ...formAccount, comarca: e.target.value })}
                      placeholder="Comarca"
                      className="w-2/3 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-hidden focus:border-amber-400"
                    />
                    <input
                      type="text"
                      value={formAccount.tribunal}
                      onChange={(e) => setFormAccount({ ...formAccount, tribunal: e.target.value })}
                      placeholder="TJSP"
                      className="w-1/3 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-hidden focus:border-amber-400 font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Plano & Pagamento */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                    <span>Plano e Condições de Pagamento</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['individual', 'profissional', 'ceman_tribunal', 'corporativo'] as PlanoAssinatura[]).map((plano) => (
                    <button
                      key={plano}
                      type="button"
                      onClick={() => handlePlanChange(plano)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        formAccount.plano === plano
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400 ring-1 ring-amber-400/30'
                          : 'bg-slate-900 hover:bg-slate-850 text-slate-300 border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-xs uppercase">{plano.replace('_', ' ')}</div>
                      <div className="text-[11px] font-black text-amber-400 mt-0.5">
                        {plano === 'individual' && 'R$ 149/mês'}
                        {plano === 'profissional' && 'R$ 389/mês'}
                        {plano === 'ceman_tribunal' && 'R$ 890/mês'}
                        {plano === 'corporativo' && 'R$ 1.490/mês'}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Status Inicial de Cobrança
                    </label>
                    <select
                      value={formAccount.statusPagamento}
                      onChange={(e) => setFormAccount({ ...formAccount, statusPagamento: e.target.value as StatusPagamento })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-hidden focus:border-amber-400"
                    >
                      <option value="ativo">Ativo / Pago na Adesão</option>
                      <option value="pendente">Pendente (Gerar Fatura PIX)</option>
                      <option value="trial">Trial (15 dias gratuitos)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Forma de Pagamento
                    </label>
                    <select
                      value={formAccount.formaPagamento}
                      onChange={(e) => setFormAccount({ ...formAccount, formaPagamento: e.target.value as FormaPagamento })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-hidden focus:border-amber-400"
                    >
                      <option value="pix">PIX Instantâneo</option>
                      <option value="boleto">Boleto Bancário</option>
                      <option value="cartao_credito">Cartão de Crédito</option>
                      <option value="empenho">Nota de Empenho Pública</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Valor Customizado (R$)
                    </label>
                    <input
                      type="number"
                      value={formAccount.valorMensal}
                      onChange={(e) => setFormAccount({ ...formAccount, valorMensal: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-hidden focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Primeiro Usuário / Oficial */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-400" />
                    <span>Primeiro Usuário Oficial de Justiça</span>
                  </span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formAccount.createInitialUser}
                      onChange={(e) => setFormAccount({ ...formAccount, createInitialUser: e.target.checked })}
                      className="rounded accent-amber-400"
                    />
                    <span>Criar usuário titular automaticamente</span>
                  </label>
                </div>

                {formAccount.createInitialUser && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Matrícula do Oficial
                      </label>
                      <input
                        type="text"
                        value={formAccount.userMatricula}
                        onChange={(e) => setFormAccount({ ...formAccount, userMatricula: e.target.value })}
                        placeholder="Ex: OJ-44821"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-hidden focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Cargo
                      </label>
                      <select
                        value={formAccount.userCargo}
                        onChange={(e) => setFormAccount({ ...formAccount, userCargo: e.target.value as any })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-hidden focus:border-amber-400"
                      >
                        <option value="titular">Oficial de Justiça Titular</option>
                        <option value="substituto">Oficial Substituto</option>
                        <option value="plantonista">Oficial Plantonista</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Senha Inicial (Padrão: admin)
                      </label>
                      <input
                        type="text"
                        value={formAccount.userPassword}
                        onChange={(e) => setFormAccount({ ...formAccount, userPassword: e.target.value })}
                        placeholder="admin"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-hidden focus:border-amber-400"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 shadow-lg shadow-amber-500/20 cursor-pointer"
                >
                  Provisionar Conta & Banco de Dados
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* --- MODAL 4: Senha Master Global --- */}
      {isMasterPassModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-white animate-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black">Senha Master Global do SaaS</h3>
                  <p className="text-xs text-slate-400">Acesso irrestrito a todos os bancos de dados</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsMasterPassModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 mb-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Poderes da Senha Master</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Com a senha master, o Administrador Geral pode entrar em <strong>qualquer conta ou oficial</strong> instantaneamente sem precisar saber a senha pessoal do cliente.
              </p>
              <div className="pt-1 flex items-center justify-between text-[10px] text-amber-400 font-mono">
                <span>Senha Master Padrão: <strong>OficialJus@Master2026</strong></span>
                <button
                  type="button"
                  onClick={() => copyToClipboard('OficialJus@Master2026', 'Senha Master')}
                  className="hover:underline flex items-center gap-1 font-bold cursor-pointer"
                >
                  <Copy className="w-3 h-3" /> Copiar
                </button>
              </div>
            </div>

            {masterPassSuccessMsg && (
              <div className="mb-4 p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs">
                {masterPassSuccessMsg}
              </div>
            )}

            {masterPassErrorMsg && (
              <div className="mb-4 p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
                {masterPassErrorMsg}
              </div>
            )}

            <form onSubmit={handleChangeMasterPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                  Senha Master Atual
                </label>
                <input
                  type="password"
                  required
                  value={currentMasterPassInput}
                  onChange={(e) => setCurrentMasterPassInput(e.target.value)}
                  placeholder="OficialJus@Master2026 ou admin"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-hidden focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 uppercase tracking-wider">
                  Nova Senha Master
                </label>
                <input
                  type="password"
                  required
                  value={newMasterPassInput}
                  onChange={(e) => setNewMasterPassInput(e.target.value)}
                  placeholder="Mínimo 6 caracteres seguros"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-hidden focus:border-amber-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsMasterPassModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800 cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 cursor-pointer"
                >
                  Salvar Nova Senha Master
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* --- MODAL 5: Faturas, Cobrança PIX & Financeiro da Conta --- */}
      {selectedAccountForFinance && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl my-8 text-white animate-in zoom-in-95">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black">Histórico Financeiro & Faturas PIX</h3>
                  <p className="text-xs text-slate-400">{selectedAccountForFinance.nome}</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedAccountForFinance(null)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions for this account */}
            <div className="flex items-center justify-between bg-slate-950 p-4 rounded-2xl border border-slate-800 mb-5">
              <div>
                <span className="text-xs text-slate-400">Plano Atual:</span>
                <div className="font-extrabold text-sm text-amber-300">
                  {selectedAccountForFinance.plano.toUpperCase()} (R$ {selectedAccountForFinance.valorMensal.toFixed(2)}/mês)
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateInvoice(selectedAccountForFinance.id)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Gerar Nova Cobrança PIX</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleConfirmPayment(selectedAccountForFinance.id)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Renovar +30 Dias</span>
                </button>
              </div>
            </div>

            {/* Invoices List */}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {(!selectedAccountForFinance.faturas || selectedAccountForFinance.faturas.length === 0) ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  Nenhuma fatura registrada para esta conta. Clique em "Gerar Nova Cobrança PIX".
                </div>
              ) : (
                selectedAccountForFinance.faturas.map((fat) => (
                  <div 
                    key={fat.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-white">{fat.numeroFatura}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          fat.status === 'pago' 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {fat.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Ref: {fat.mesReferencia} • Valor: <strong className="text-amber-400">R$ {fat.valor.toFixed(2)}</strong> ({fat.formaPagamento.toUpperCase()})
                      </div>
                      {fat.comprovanteNumero && (
                        <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                          Comprovante: {fat.comprovanteNumero} (Pago em {new Date(fat.dataPagamento || '').toLocaleDateString('pt-BR')})
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {fat.codigoPix && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(fat.codigoPix || '', 'Chave PIX Copia-e-Cola')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5 text-amber-400" />
                          <span>PIX Copia</span>
                        </button>
                      )}

                      {fat.status !== 'pago' && (
                        <button
                          type="button"
                          onClick={() => handleConfirmPayment(selectedAccountForFinance.id, fat.id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Baixar</span>
                        </button>
                      )}
                    </div>

                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setSelectedAccountForFinance(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-800 cursor-pointer"
              >
                Fechar
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
