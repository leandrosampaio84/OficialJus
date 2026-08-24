import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  ShieldCheck, 
  ShieldAlert, 
  UserCheck, 
  UserX, 
  Mail, 
  Phone, 
  MapPin, 
  FileText, 
  Check, 
  X, 
  AlertCircle, 
  RefreshCw, 
  KeyRound,
  Building2,
  Lock,
  Eye,
  EyeOff,
  User as UserIcon,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { User, Mandado } from '../types';
import { api, getCurrentUser } from '../services/api';

interface OficiaisViewProps {
  onNavigateToMandados?: (oficialId?: string) => void;
}

export const OficiaisView: React.FC<OficiaisViewProps> = ({ onNavigateToMandados }) => {
  const currentUser = getCurrentUser();
  const [users, setUsers] = useState<User[]>([]);
  const [mandados, setMandados] = useState<Mandado[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('todos');
  const [statusFilter, setStatusFilter] = useState<string>('todos');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    nome: '',
    username: '',
    email: '',
    matricula: '',
    role: 'oficial' as 'admin' | 'oficial' | 'oficial_auxiliar',
    comarca: 'Comarca de São Paulo - Central',
    vara: 'Central de Mandados (CEMAN)',
    zonaAtuacao: 'Zona Central',
    telefone: '',
    password: 'admin',
    ativo: true
  });

  const [newPasswordValue, setNewPasswordValue] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [modalLoading, setModalLoading] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersData, mandadosData] = await Promise.all([
        api.getUsers(),
        api.getMandados()
      ]);
      setUsers(usersData);
      setMandados(mandadosData);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar lista de oficiais.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showNotification = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4500);
  };

  // Helper counts
  const getWarrantCountForUser = (userId: string) => {
    return mandados.filter(m => 
      (m.oficialId === userId || m.oficialAuxiliarId === userId) && 
      m.status !== 'cumprido' && 
      m.status !== 'devolvido'
    ).length;
  };

  const getCompletedCountForUser = (userId: string) => {
    return mandados.filter(m => 
      (m.oficialId === userId || m.oficialAuxiliarId === userId) && 
      m.status === 'cumprido'
    ).length;
  };

  // Filtered List
  const filteredUsers = users.filter(user => {
    const term = searchTerm.toLowerCase();
    const matchesSearch = 
      user.nome.toLowerCase().includes(term) ||
      user.matricula.toLowerCase().includes(term) ||
      user.username.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      (user.zonaAtuacao && user.zonaAtuacao.toLowerCase().includes(term)) ||
      (user.comarca && user.comarca.toLowerCase().includes(term));

    const matchesRole = 
      roleFilter === 'todos' || 
      user.role === roleFilter;

    const matchesStatus = 
      statusFilter === 'todos' || 
      (statusFilter === 'ativos' && user.ativo) ||
      (statusFilter === 'inativos' && !user.ativo);

    return matchesSearch && matchesRole && matchesStatus;
  });

  // KPIs
  const totalOficiais = users.filter(u => u.role === 'oficial' || u.role === 'oficial_auxiliar').length;
  const titularesCount = users.filter(u => u.role === 'oficial' && u.ativo).length;
  const auxiliaresCount = users.filter(u => u.role === 'oficial_auxiliar' && u.ativo).length;
  const totalAtivos = users.filter(u => u.ativo).length;

  // Open Create Form
  const handleOpenCreate = (presetRole: 'oficial' | 'oficial_auxiliar' = 'oficial') => {
    setFormData({
      nome: '',
      username: '',
      email: '',
      matricula: `TJ-${Math.floor(10000 + Math.random() * 90000)}`,
      role: presetRole,
      comarca: 'Comarca de São Paulo - Central',
      vara: 'Central de Mandados (CEMAN)',
      zonaAtuacao: presetRole === 'oficial_auxiliar' ? 'Apoio Especial / Geral' : 'Zona Central',
      telefone: '(11) 9',
      password: 'admin',
      ativo: true
    });
    setModalError(null);
    setShowCreateModal(true);
  };

  // Submit Create
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.matricula.trim() || !formData.username.trim()) {
      setModalError('Nome completo, matrícula TJ e login de usuário são obrigatórios.');
      return;
    }

    setModalLoading(true);
    setModalError(null);

    try {
      const created = await api.createUser({
        ...formData,
        email: formData.email.trim() || `${formData.username.toLowerCase().trim()}@tjsp.jus.br`
      });

      setUsers(prev => [...prev, created]);
      setShowCreateModal(false);
      showNotification(`Oficial ${created.nome} cadastrado com sucesso.`);
    } catch (err: any) {
      setModalError(err.message || 'Erro ao cadastrar oficial.');
    } finally {
      setModalLoading(false);
    }
  };

  // Open Edit Form
  const handleOpenEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      nome: user.nome,
      username: user.username,
      email: user.email,
      matricula: user.matricula,
      role: user.role as any,
      comarca: user.comarca,
      vara: user.vara,
      zonaAtuacao: user.zonaAtuacao || 'Zona Central',
      telefone: user.telefone || '',
      password: '',
      ativo: user.ativo
    });
    setModalError(null);
  };

  // Submit Edit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (!formData.nome.trim() || !formData.matricula.trim()) {
      setModalError('Nome e matrícula são obrigatórios.');
      return;
    }

    setModalLoading(true);
    setModalError(null);

    try {
      const updated = await api.updateUser(editingUser.id, {
        nome: formData.nome,
        username: formData.username,
        email: formData.email,
        matricula: formData.matricula,
        role: formData.role,
        comarca: formData.comarca,
        vara: formData.vara,
        zonaAtuacao: formData.zonaAtuacao,
        telefone: formData.telefone,
        ativo: formData.ativo
      });

      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      setEditingUser(null);
      showNotification(`Dados do oficial ${updated.nome} atualizados com sucesso.`);
    } catch (err: any) {
      setModalError(err.message || 'Erro ao atualizar dados do oficial.');
    } finally {
      setModalLoading(false);
    }
  };

  // Toggle User Status Active/Inactive
  const handleToggleStatus = async (user: User) => {
    try {
      const updated = await api.updateUser(user.id, { ativo: !user.ativo });
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
      showNotification(`Oficial ${updated.nome} foi ${updated.ativo ? 'ativado' : 'desativado'}.`);
    } catch (err: any) {
      setError(err.message || 'Erro ao alterar status do oficial.');
    }
  };

  // Submit Delete
  const handleDeleteConfirm = async () => {
    if (!deletingUser) return;
    setModalLoading(true);
    setModalError(null);

    try {
      const res = await api.deleteUser(deletingUser.id);
      setUsers(prev => prev.filter(u => u.id !== deletingUser.id));
      setDeletingUser(null);
      // Reload mandados to update distribution badges
      const updatedMandados = await api.getMandados();
      setMandados(updatedMandados);
      showNotification(res.message || `Oficial ${deletingUser.nome} excluído.`);
    } catch (err: any) {
      setModalError(err.message || 'Erro ao excluir oficial.');
    } finally {
      setModalLoading(false);
    }
  };

  // Submit Password Reset
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordUser) return;
    if (!newPasswordValue.trim() || newPasswordValue.length < 4) {
      setModalError('A nova senha deve ter pelo menos 4 caracteres.');
      return;
    }

    setModalLoading(true);
    setModalError(null);

    try {
      await api.changePassword({
        userId: resetPasswordUser.id,
        newPassword: newPasswordValue.trim()
      });
      setResetPasswordUser(null);
      setNewPasswordValue('');
      showNotification(`Senha de ${resetPasswordUser.nome} redefinida com sucesso.`);
    } catch (err: any) {
      setModalError(err.message || 'Erro ao redefinir senha.');
    } finally {
      setModalLoading(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return { label: 'Admin CEMAN', bg: 'bg-amber-100 text-amber-900 border-amber-300', icon: ShieldCheck };
      case 'oficial_auxiliar':
        return { label: 'Oficial Auxiliar', bg: 'bg-indigo-100 text-indigo-900 border-indigo-300', icon: Users };
      case 'oficial':
      default:
        return { label: 'Oficial Titular', bg: 'bg-blue-100 text-blue-900 border-blue-300', icon: UserCheck };
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-900 text-white">
              CEMAN • Controle de Lotação
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Isolamento estrito por matrícula e credencial
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-500" />
            Manutenção de Oficiais de Justiça
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Cadastro, edição, exclusão e designação de Oficiais Titulares e Oficiais Auxiliares (Art. 846 CPC).
          </p>
        </div>

        {currentUser.role === 'admin' && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              id="btn-novo-oficial-auxiliar"
              onClick={() => handleOpenCreate('oficial_auxiliar')}
              className="px-3.5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold rounded-xl border border-indigo-200 shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Cadastrar Oficial Auxiliar para Cumprimento Conjunto e Apoio em Áreas de Risco"
            >
              <Users className="w-4 h-4 text-indigo-600" />
              <span>+ Oficial Auxiliar</span>
            </button>

            <button
              id="btn-novo-oficial"
              onClick={() => handleOpenCreate('oficial')}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:scale-[0.98] text-slate-950 text-xs font-black rounded-xl shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span>+ Novo Oficial Titular</span>
            </button>
          </div>
        )}
      </div>

      {/* Success Notification Alert */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 text-emerald-800 text-xs font-medium animate-in slide-in-from-top duration-200 shadow-xs">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="flex-1">{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-900 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Global Error Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-800 text-xs font-medium">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={loadData} className="px-3 py-1 bg-white border border-rose-200 rounded-lg text-rose-900 hover:bg-rose-50 flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Geral</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900">{users.length}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">
            {totalAtivos} ativos no sistema
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Oficiais Titulares</span>
            <UserCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-blue-900">{titularesCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">
            Comarcas e Zonas Atribuídas
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Oficiais Auxiliares</span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-indigo-900">{auxiliaresCount}</div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">
            Cumprimento Conjunto (Art. 846 CPC)
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Mandados em Campo</span>
            <FileText className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-900">
            {mandados.filter(m => m.status === 'distribuido' || m.status === 'em_cumprimento').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-medium">
            Distribuídos aos oficiais
          </div>
        </div>

      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, matrícula, zona, e-mail..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-xl border border-slate-200 text-xs shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
            
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-transparent border-0 text-xs font-bold text-slate-700 focus:ring-0 cursor-pointer pr-3"
            >
              <option value="todos">Todos os Cargos</option>
              <option value="oficial">Oficial Titular</option>
              <option value="oficial_auxiliar">Oficial Auxiliar</option>
              <option value="admin">Administrador CEMAN</option>
            </select>

            <span className="text-slate-300">|</span>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-0 text-xs font-bold text-slate-700 focus:ring-0 cursor-pointer pr-3"
            >
              <option value="todos">Todos os Status</option>
              <option value="ativos">Somente Ativos</option>
              <option value="inativos">Somente Inativos</option>
            </select>
          </div>

          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition-colors shrink-0"
            title="Atualizar lista"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-600' : ''}`} />
          </button>
        </div>

      </div>

      {/* Main Officials Table / Cards */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        
        {loading && users.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
            <span>Carregando oficiais cadastrados no OficialJus...</span>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-800 text-sm">Nenhum oficial encontrado</p>
            <p className="text-slate-400 mt-1">Tente ajustar seus termos de busca ou filtros.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Oficial / Matrícula</th>
                  <th className="py-3.5 px-4">Função / Cargo</th>
                  <th className="py-3.5 px-4">Comarca & Zona</th>
                  <th className="py-3.5 px-4">Contatos</th>
                  <th className="py-3.5 px-4 text-center">Carga de Mandados</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredUsers.map((user) => {
                  const roleInfo = getRoleBadge(user.role);
                  const RoleIcon = roleInfo.icon;
                  const openWarrants = getWarrantCountForUser(user.id);
                  const completedWarrants = getCompletedCountForUser(user.id);
                  const isCurrentLoggedUser = currentUser.id === user.id;

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                      
                      {/* Name & ID */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 shrink-0">
                            {user.nome.split(' ').map(n => n[0]).slice(0, 2).join('')}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              <span>{user.nome}</span>
                              {isCurrentLoggedUser && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200">
                                  Você
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                              <span>Matrícula: {user.matricula}</span>
                              <span>•</span>
                              <span>Login: @{user.username}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${roleInfo.bg}`}>
                          <RoleIcon className="w-3.5 h-3.5" />
                          <span>{roleInfo.label}</span>
                        </span>
                      </td>

                      {/* Comarca & Zona */}
                      <td className="py-3.5 px-4 text-slate-700">
                        <div className="font-semibold text-slate-900">{user.comarca}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{user.zonaAtuacao || user.vara}</span>
                        </div>
                      </td>

                      {/* Contacts */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-mono text-[11px]">{user.email}</span>
                        </div>
                        {user.telefone && (
                          <div className="flex items-center gap-1.5 text-slate-500 mt-0.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{user.telefone}</span>
                          </div>
                        )}
                      </td>

                      {/* Warrants */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => onNavigateToMandados?.(user.id)}
                          className="inline-flex flex-col items-center justify-center p-1.5 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer group"
                          title="Clique para ver os mandados deste oficial"
                        >
                          <span className="font-extrabold text-sm text-slate-900 group-hover:text-amber-600">
                            {openWarrants} pendentes
                          </span>
                          <span className="text-[10px] text-slate-400">
                            ({completedWarrants} cumpridos)
                          </span>
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => currentUser.role === 'admin' && handleToggleStatus(user)}
                          disabled={currentUser.role !== 'admin' || isCurrentLoggedUser}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
                            user.ativo 
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' 
                              : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                          } ${currentUser.role === 'admin' && !isCurrentLoggedUser ? 'cursor-pointer' : 'cursor-default'}`}
                          title={currentUser.role === 'admin' ? 'Clique para alternar ativo/inativo' : undefined}
                        >
                          {user.ativo ? <UserCheck className="w-3 h-3 text-emerald-600" /> : <UserX className="w-3 h-3 text-slate-500" />}
                          <span>{user.ativo ? 'Ativo' : 'Inativo'}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          
                          {/* Reset Password */}
                          {currentUser.role === 'admin' && (
                            <button
                              onClick={() => {
                                setResetPasswordUser(user);
                                setNewPasswordValue('admin');
                                setModalError(null);
                              }}
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                              title="Redefinir senha de acesso"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                          )}

                          {/* Edit */}
                          {currentUser.role === 'admin' && (
                            <button
                              onClick={() => handleOpenEdit(user)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              title="Editar cadastro do oficial"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}

                          {/* Delete */}
                          {currentUser.role === 'admin' && !isCurrentLoggedUser && (
                            <button
                              onClick={() => {
                                setDeletingUser(user);
                                setModalError(null);
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Excluir oficial do sistema"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* MODAL 1: CRIAR NOVO OFICIAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">Cadastrar Novo Oficial de Justiça</h3>
                  <p className="text-[11px] text-slate-400">Inclusão funcional com isolamento de dados</p>
                </div>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
              
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-800 mb-1">
                    Nome Completo do Oficial *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Ex: Dr. Carlos Eduardo de Souza"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Matrícula TJSP / Tribunal *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.matricula}
                    onChange={(e) => setFormData({ ...formData, matricula: e.target.value })}
                    placeholder="Ex: TJ-99382"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Cargo / Função Designada *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-semibold focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  >
                    <option value="oficial">Oficial de Justiça Titular</option>
                    <option value="oficial_auxiliar">Oficial de Justiça Auxiliar (Apoio)</option>
                    <option value="admin">Administrador da CEMAN</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Login / Usuário de Acesso *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="Ex: carlos.souza"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Senha Inicial de Acesso *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Senha inicial"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 pr-9 font-mono font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    E-mail Funcional Institucional
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="carlos.souza@tjsp.jus.br"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Telefone / WhatsApp Funcional
                  </label>
                  <input
                    type="tel"
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                    placeholder="(11) 98765-4321"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Comarca de Lotação
                  </label>
                  <input
                    type="text"
                    value={formData.comarca}
                    onChange={(e) => setFormData({ ...formData, comarca: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Zona de Atuação / Setor
                  </label>
                  <input
                    type="text"
                    value={formData.zonaAtuacao}
                    onChange={(e) => setFormData({ ...formData, zonaAtuacao: e.target.value })}
                    placeholder="Ex: Zona Norte - Santana / Tucuruvi"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

              </div>

              {formData.role === 'oficial_auxiliar' && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-900 flex items-start gap-2 text-[11px]">
                  <Users className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Perfil Oficial Auxiliar:</strong> Poderá ser designado para cumprimento conjunto nos termos do Art. 846 do CPC (arrombamento, busca e apreensão e áreas de risco). Terá acesso exclusivo aos mandados onde for escalado.
                  </span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-white text-slate-700 font-semibold rounded-xl border border-slate-300 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black rounded-xl shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {modalLoading ? 'Cadastrando...' : 'Salvar e Cadastrar'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR OFICIAL */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <Edit className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">Editar Oficial de Justiça</h3>
                  <p className="text-[11px] text-slate-400">{editingUser.nome} • Matrícula {editingUser.matricula}</p>
                </div>
              </div>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4 text-xs overflow-y-auto flex-1">
              
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-800 mb-1">
                    Nome Completo do Oficial *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Matrícula TJ *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.matricula}
                    onChange={(e) => setFormData({ ...formData, matricula: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-mono font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Cargo / Função *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-semibold focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  >
                    <option value="oficial">Oficial de Justiça Titular</option>
                    <option value="oficial_auxiliar">Oficial de Justiça Auxiliar</option>
                    <option value="admin">Administrador da CEMAN</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    E-mail Funcional
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Comarca
                  </label>
                  <input
                    type="text"
                    value={formData.comarca}
                    onChange={(e) => setFormData({ ...formData, comarca: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">
                    Zona de Atuação
                  </label>
                  <input
                    type="text"
                    value={formData.zonaAtuacao}
                    onChange={(e) => setFormData({ ...formData, zonaAtuacao: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-white text-slate-700 font-semibold rounded-xl border border-slate-300 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black rounded-xl shadow-xs flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {modalLoading ? 'Salvando...' : 'Atualizar Dados'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* MODAL 3: CONFIRMAÇÃO DE EXCLUSÃO DE OFICIAL */}
      {deletingUser && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            
            <div className="bg-rose-900 text-white p-4 flex items-center justify-between border-b border-rose-800">
              <div className="flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-300" />
                <h3 className="font-bold text-sm text-white">Excluir Oficial de Justiça</h3>
              </div>
              <button onClick={() => setDeletingUser(null)} className="text-rose-200 hover:text-white p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <p className="text-slate-700 leading-relaxed">
                Tem certeza que deseja excluir o cadastro do oficial <strong>{deletingUser.nome}</strong> (Matrícula: {deletingUser.matricula})?
              </p>

              <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 space-y-1 text-[11px] text-amber-900">
                <p className="font-bold flex items-center gap-1">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  Regra de Segurança de Mandados CEMAN:
                </p>
                <p>
                  Todos os mandados pendentes que estavam atribuídos a este oficial serão automaticamente liberados para nova distribuição na Central de Mandados, garantindo que nenhum prazo processual seja perdido.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeletingUser(null)}
                className="px-3.5 py-2 bg-white text-slate-700 font-semibold rounded-xl border border-slate-300 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={modalLoading}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                {modalLoading ? 'Excluindo...' : 'Confirmar Exclusão'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 4: RESET DE SENHA */}
      {resetPasswordUser && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-sm text-white">Redefinir Senha de Acesso</h3>
              </div>
              <button onClick={() => setResetPasswordUser(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="p-5 space-y-4 text-xs">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <p className="text-slate-600">
                Definindo nova senha para o oficial <strong>{resetPasswordUser.nome}</strong> (Login: @{resetPasswordUser.username}):
              </p>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  Nova Senha Provisória *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={newPasswordValue}
                    onChange={(e) => setNewPasswordValue(e.target.value)}
                    placeholder="Mínimo 4 caracteres (ex: admin)"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 pr-9 font-mono font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] text-slate-500">
                O oficial utilizará esta senha no próximo login. No primeiro acesso, o sistema permite a troca de credenciais.
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="px-3.5 py-2 bg-white text-slate-700 font-semibold rounded-xl border border-slate-300 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black rounded-xl shadow-xs flex items-center gap-1.5"
                >
                  <KeyRound className="w-4 h-4" />
                  {modalLoading ? 'Salvando...' : 'Salvar Nova Senha'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
