import React, { useState, useEffect } from 'react';
import { 
  User as UserIcon, 
  KeyRound, 
  Layers, 
  Users, 
  Sliders, 
  Save, 
  Plus, 
  Trash2, 
  Edit3, 
  CheckCircle2, 
  AlertCircle, 
  Shield, 
  Building2, 
  Phone, 
  Mail, 
  Scale, 
  Clock, 
  AlertTriangle,
  FileText,
  Lock,
  Sparkles,
  RefreshCw,
  Search,
  Check,
  Eye,
  EyeOff,
  Smartphone,
  Download,
  WifiOff,
  Landmark,
  MapPin,
  Stamp,
  FileCheck,
  BookmarkCheck
} from 'lucide-react';
import { User, ModalidadeMandado, UserConfig, PrioridadeMandado } from '../types';
import { api } from '../services/api';

interface ConfiguracoesViewProps {
  currentUser: User;
  onUpdateCurrentUser: (user: User) => void;
  onShowToast: (msg: string, type?: 'success' | 'info') => void;
  onOpenInstallModal?: () => void;
}

export function ConfiguracoesView({
  currentUser,
  onUpdateCurrentUser,
  onShowToast,
  onOpenInstallModal
}: ConfiguracoesViewProps) {
  const [activeTab, setActiveTab] = useState<'perfil' | 'vara_juizo' | 'modalidades' | 'usuarios' | 'sistema'>('perfil');
  const [loading, setLoading] = useState<boolean>(false);

  // --- Perfil & Senha State ---
  const [nome, setNome] = useState<string>(currentUser.nome || '');
  const [username, setUsername] = useState<string>(currentUser.username || '');
  const [email, setEmail] = useState<string>(currentUser.email || '');
  const [matricula, setMatricula] = useState<string>(currentUser.matricula || '');
  const [comarca, setComarca] = useState<string>(currentUser.comarca || '');
  const [vara, setVara] = useState<string>(currentUser.vara || '');
  const [telefone, setTelefone] = useState<string>(currentUser.telefone || '');
  const [zonaAtuacao, setZonaAtuacao] = useState<string>(currentUser.zonaAtuacao || '');

  // Troca de Senha
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showPass, setShowPass] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // --- Informações Fixas da Vara Competente & Juízo ---
  const [varaPadrao, setVaraPadrao] = useState<string>('VARA ÚNICA DA COMARCA DE AUTAZES/AM');
  const [comarcaPadrao, setComarcaPadrao] = useState<string>('COMARCA DE AUTAZES/AM');
  const [tribunalPadrao, setTribunalPadrao] = useState<string>('TJAM - Tribunal de Justiça do Amazonas');
  const [juizTitularPadrao, setJuizTitularPadrao] = useState<string>('Dr(a). Juiz(a) de Direito Titular');
  const [cemanPadrao, setCemanPadrao] = useState<string>('Central de Mandados - Comarca de Autazes/AM');
  const [codigoUnidadeJudiciaria, setCodigoUnidadeJudiciaria] = useState<string>('0200 - Vara Única da Comarca de Autazes');
  const [enderecoForum, setEnderecoForum] = useState<string>('Fórum de Justiça Dr. Danilo Corrêa, Rua Francisco de Paula, s/nº - Centro, Autazes/AM - CEP 69240-000');
  const [telefoneVara, setTelefoneVara] = useState<string>('(92) 3317-1200');
  const [emailVara, setEmailVara] = useState<string>('autazes.varaunica@tjam.jus.br');
  const [savingVara, setSavingVara] = useState<boolean>(false);

  // --- Modalidades State ---
  const [modalidades, setModalidades] = useState<ModalidadeMandado[]>([]);
  const [modalidadeSearch, setModalidadeSearch] = useState<string>('');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('todas');
  const [showNovaModalidadeModal, setShowNovaModalidadeModal] = useState<boolean>(false);
  const [editingModalidade, setEditingModalidade] = useState<ModalidadeMandado | null>(null);

  // Form de Modalidade
  const [modNome, setModNome] = useState<string>('');
  const [modCodigo, setModCodigo] = useState<string>('');
  const [modCategoria, setModCategoria] = useState<ModalidadeMandado['categoria']>('Cível');
  const [modPrazoDias, setModPrazoDias] = useState<number>(15);
  const [modPrioridade, setModPrioridade] = useState<PrioridadeMandado>('media');
  const [modDescricao, setModDescricao] = useState<string>('');

  // --- Usuários State (Para Admin) ---
  const [usersList, setUsersList] = useState<User[]>([]);
  const [showNovoUsuarioModal, setShowNovoUsuarioModal] = useState<boolean>(false);
  const [userAdminPassTarget, setUserAdminPassTarget] = useState<User | null>(null);
  const [adminNewUserPass, setAdminNewUserPass] = useState<string>('');

  // Form de Novo Usuário
  const [novoNome, setNovoNome] = useState<string>('');
  const [novoUsername, setNovoUsername] = useState<string>('');
  const [novoEmail, setNovoEmail] = useState<string>('');
  const [novoMatricula, setNovoMatricula] = useState<string>('');
  const [novoRole, setNovoRole] = useState<'admin' | 'oficial' | 'servidor'>('oficial');
  const [novoComarca, setNovoComarca] = useState<string>('Comarca de São Paulo - Central');
  const [novoVara, setNovoVara] = useState<string>('Central de Mandados (CEMAN)');
  const [novoTelefone, setNovoTelefone] = useState<string>('(11) 9');
  const [novoSenha, setNovoSenha] = useState<string>('admin');

  // --- Parâmetros do Sistema ---
  const [config, setConfig] = useState<UserConfig>({
    alertaDiasAntes: 3,
    notificacaoSom: true,
    notificacaoPush: true,
    notificacaoEmail: true,
    geolocalizacaoAutomatica: true,
    varaPadrao: '2ª Vara Cível e Empresarial',
    comarcaPadrao: 'Comarca de São Paulo - Foro Central',
    tribunalPadrao: 'Tribunal de Justiça do Estado de São Paulo - TJSP',
    juizTitularPadrao: 'Dr(a). Juiz(a) de Direito Titular',
    cemanPadrao: 'Central de Mandados da Comarca de São Paulo (CEMAN)',
    codigoUnidadeJudiciaria: '0100 - Foro Central João Mendes Jr.',
    enderecoForum: 'Praça Doutor João Mendes, s/nº, 6º andar - Centro Histórico, São Paulo/SP - CEP 01501-900',
    telefoneVara: '(11) 2171-6000 / Ramal 6120',
    emailVara: 'sp2civel@tjsp.jus.br'
  });

  // Load Data
  const loadData = async () => {
    setLoading(true);
    try {
      const [modRes, usersRes, cfgRes] = await Promise.all([
        api.getModalidades().catch(() => []),
        api.getUsers().catch(() => []),
        api.getConfig().catch(() => null)
      ]);
      setModalidades(modRes);
      setUsersList(usersRes);
      if (cfgRes) {
        setConfig(cfgRes);
        if (cfgRes.varaPadrao) setVaraPadrao(cfgRes.varaPadrao);
        if (cfgRes.comarcaPadrao) setComarcaPadrao(cfgRes.comarcaPadrao);
        if (cfgRes.tribunalPadrao) setTribunalPadrao(cfgRes.tribunalPadrao);
        if (cfgRes.juizTitularPadrao) setJuizTitularPadrao(cfgRes.juizTitularPadrao);
        if (cfgRes.cemanPadrao) setCemanPadrao(cfgRes.cemanPadrao);
        if (cfgRes.codigoUnidadeJudiciaria) setCodigoUnidadeJudiciaria(cfgRes.codigoUnidadeJudiciaria);
        if (cfgRes.enderecoForum) setEnderecoForum(cfgRes.enderecoForum);
        if (cfgRes.telefoneVara) setTelefoneVara(cfgRes.telefoneVara);
        if (cfgRes.emailVara) setEmailVara(cfgRes.emailVara);
      }
    } catch (err: any) {
      console.error('Erro ao carregar configurações:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setNome(currentUser.nome || '');
    setUsername(currentUser.username || '');
    setEmail(currentUser.email || '');
    setMatricula(currentUser.matricula || '');
    setComarca(currentUser.comarca || '');
    setVara(currentUser.vara || '');
    setTelefone(currentUser.telefone || '');
    setZonaAtuacao(currentUser.zonaAtuacao || '');
  }, [currentUser]);

  // Salvar Informações Fixas da Vara Competente
  const handleSaveVaraCompetente = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVara(true);
    try {
      const updatedConfig: UserConfig = {
        ...config,
        varaPadrao,
        comarcaPadrao,
        tribunalPadrao,
        juizTitularPadrao,
        cemanPadrao,
        codigoUnidadeJudiciaria,
        enderecoForum,
        telefoneVara,
        emailVara
      };
      const res = await api.updateConfig(updatedConfig);
      setConfig(res);
      onShowToast('Informações da Vara Competente e Juízo fixadas com sucesso!');
    } catch (err: any) {
      onShowToast('Erro ao salvar Vara Competente: ' + (err.message || 'Falha na conexão'), 'info');
    } finally {
      setSavingVara(false);
    }
  };

  // Preset rápido para preenchimento de Varas
  const handleApplyVaraPreset = (tipoPreset: 'autazes_am' | 'civel_2' | 'civel_1' | 'familia_1' | 'fazenda_1') => {
    if (tipoPreset === 'autazes_am') {
      setVaraPadrao('VARA ÚNICA DA COMARCA DE AUTAZES/AM');
      setComarcaPadrao('COMARCA DE AUTAZES/AM');
      setTribunalPadrao('TJAM - Tribunal de Justiça do Amazonas');
      setJuizTitularPadrao('Dr(a). Juiz(a) de Direito Titular');
      setCemanPadrao('Central de Mandados - Comarca de Autazes/AM');
      setCodigoUnidadeJudiciaria('0200 - Vara Única da Comarca de Autazes');
      setEnderecoForum('Fórum de Justiça Dr. Danilo Corrêa, Rua Francisco de Paula, s/nº - Centro, Autazes/AM - CEP 69240-000');
      setTelefoneVara('(92) 3317-1200');
      setEmailVara('autazes.varaunica@tjam.jus.br');
      onShowToast('Preset do TJAM - Vara Única de Autazes/AM aplicado!');
    } else if (tipoPreset === 'civel_2') {
      setVaraPadrao('2ª Vara Cível e Empresarial');
      setComarcaPadrao('Comarca de São Paulo - Foro Central');
      setTribunalPadrao('Tribunal de Justiça do Estado de São Paulo - TJSP');
      setJuizTitularPadrao('Dr(a). Juiz(a) de Direito Titular');
      setCemanPadrao('Central de Mandados da Comarca de São Paulo (CEMAN)');
      setCodigoUnidadeJudiciaria('0100 - Foro Central João Mendes Jr.');
      setEnderecoForum('Praça Doutor João Mendes, s/nº, 6º andar - Centro Histórico, São Paulo/SP - CEP 01501-900');
      setTelefoneVara('(11) 2171-6000 / Ramal 6120');
      setEmailVara('sp2civel@tjsp.jus.br');
      onShowToast('Preset da 2ª Vara Cível e Empresarial aplicado!');
    } else if (tipoPreset === 'civel_1') {
      setVaraPadrao('1ª Vara Cível');
      setComarcaPadrao('Comarca de São Paulo - Foro Central');
      setTribunalPadrao('Tribunal de Justiça do Estado de São Paulo - TJSP');
      setJuizTitularPadrao('Dr(a). Juiz(a) de Direito');
      setCemanPadrao('Central de Mandados da Comarca de São Paulo (CEMAN)');
      setCodigoUnidadeJudiciaria('0100 - Foro Central João Mendes Jr.');
      setEnderecoForum('Praça Doutor João Mendes, s/nº, 5º andar - Centro Histórico, São Paulo/SP');
      setTelefoneVara('(11) 2171-6000 / Ramal 6110');
      setEmailVara('sp1civel@tjsp.jus.br');
      onShowToast('Preset da 1ª Vara Cível aplicado!');
    } else if (tipoPreset === 'familia_1') {
      setVaraPadrao('1ª Vara da Família e Sucessões');
      setComarcaPadrao('Comarca de São Paulo - Foro Central');
      setTribunalPadrao('Tribunal de Justiça do Estado de São Paulo - TJSP');
      setJuizTitularPadrao('Dr(a). Juiz(a) de Direito de Família');
      setCemanPadrao('Central de Mandados da Comarca de São Paulo (CEMAN)');
      setCodigoUnidadeJudiciaria('0100 - Fórum João Mendes Júnior');
      setEnderecoForum('Praça Doutor João Mendes, s/nº, 11º andar - Centro Histórico, São Paulo/SP');
      setTelefoneVara('(11) 2171-6000 / Ramal 6210');
      setEmailVara('sp1familia@tjsp.jus.br');
      onShowToast('Preset da 1ª Vara de Família aplicado!');
    } else if (tipoPreset === 'fazenda_1') {
      setVaraPadrao('1ª Vara da Fazenda Pública');
      setComarcaPadrao('Comarca de São Paulo - Foro Central');
      setTribunalPadrao('Tribunal de Justiça do Estado de São Paulo - TJSP');
      setJuizTitularPadrao('Dr(a). Juiz(a) de Direito da Fazenda Pública');
      setCemanPadrao('Central de Mandados da Fazenda Pública');
      setCodigoUnidadeJudiciaria('0053 - Fórum Hely Lopes Meirelles');
      setEnderecoForum('Viaduto Dona Paulina, 80, 7º andar - Centro, São Paulo/SP');
      setTelefoneVara('(11) 3242-2333');
      setEmailVara('sp1fazenda@tjsp.jus.br');
      onShowToast('Preset da Vara da Fazenda Pública aplicado!');
    }
  };

  // Salvar Dados do Perfil
  const handleSavePerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateUser(currentUser.id, {
        nome,
        username: username.trim(),
        email,
        matricula,
        comarca,
        vara,
        telefone,
        zonaAtuacao
      });
      onUpdateCurrentUser(updated);
      onShowToast('Perfil e nome de usuário atualizados com sucesso!');
    } catch (err: any) {
      onShowToast('Erro ao atualizar perfil: ' + err.message, 'info');
    }
  };

  // Trocar Senha
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!newPassword || newPassword.length < 3) {
      setPasswordError('A nova senha deve ter no mínimo 3 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação de senha não confere com a nova senha.');
      return;
    }

    try {
      const res = await api.changePassword({
        userId: currentUser.id,
        currentPassword,
        newPassword
      });

      if (res.success) {
        setPasswordSuccess('Senha alterada com sucesso!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        onShowToast('Sua senha de acesso foi alterada com sucesso!');
      }
    } catch (err: any) {
      setPasswordError(err.message || 'Erro ao alterar senha. Verifique a senha atual.');
    }
  };

  // Salvar ou Criar Modalidade
  const handleSaveModalidade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modNome.trim()) return;

    const codigoAuto = modCodigo.trim() 
      ? modCodigo.toLowerCase().replace(/[^a-z0-9_]/g, '_')
      : modNome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '_');

    try {
      if (editingModalidade) {
        await api.updateModalidade(editingModalidade.id, {
          nome: modNome,
          codigo: codigoAuto,
          categoria: modCategoria,
          prazoPadraoDias: Number(modPrazoDias),
          prioridadeSugerida: modPrioridade,
          descricao: modDescricao
        });
        onShowToast(`Modalidade "${modNome}" atualizada com sucesso!`);
      } else {
        await api.createModalidade({
          nome: modNome,
          codigo: codigoAuto,
          categoria: modCategoria,
          prazoPadraoDias: Number(modPrazoDias),
          prioridadeSugerida: modPrioridade,
          descricao: modDescricao,
          ativo: true,
          corBadge: 'bg-emerald-100 text-emerald-800',
          icone: 'FileText'
        });
        onShowToast(`Nova modalidade "${modNome}" adicionada ao sistema!`);
      }

      setShowNovaModalidadeModal(false);
      setEditingModalidade(null);
      resetModalidadeForm();
      const updatedList = await api.getModalidades();
      setModalidades(updatedList);
    } catch (err: any) {
      onShowToast('Erro ao salvar modalidade: ' + err.message, 'info');
    }
  };

  const handleEditModalidade = (mod: ModalidadeMandado) => {
    setEditingModalidade(mod);
    setModNome(mod.nome);
    setModCodigo(mod.codigo);
    setModCategoria(mod.categoria);
    setModPrazoDias(mod.prazoPadraoDias);
    setModPrioridade(mod.prioridadeSugerida);
    setModDescricao(mod.descricao || '');
    setShowNovaModalidadeModal(true);
  };

  const handleDeleteModalidade = async (id: string, nomeMod: string) => {
    if (!confirm(`Deseja realmente remover a modalidade "${nomeMod}" do catálogo?`)) return;
    try {
      await api.deleteModalidade(id);
      onShowToast(`Modalidade "${nomeMod}" removida.`);
      const updated = await api.getModalidades();
      setModalidades(updated);
    } catch (err: any) {
      onShowToast('Erro ao excluir modalidade: ' + err.message, 'info');
    }
  };

  const resetModalidadeForm = () => {
    setModNome('');
    setModCodigo('');
    setModCategoria('Cível');
    setModPrazoDias(15);
    setModPrioridade('media');
    setModDescricao('');
  };

  // Criar Novo Usuário
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome || !novoEmail) return;

    try {
      await api.createUser({
        nome: novoNome,
        username: novoUsername.trim() || novoNome.toLowerCase().split(' ')[0],
        email: novoEmail,
        matricula: novoMatricula,
        role: novoRole,
        comarca: novoComarca,
        vara: novoVara,
        telefone: novoTelefone,
        ativo: true,
        password: novoSenha || 'admin'
      });

      onShowToast(`Usuário ${novoNome} cadastrado com sucesso!`);
      setShowNovoUsuarioModal(false);
      // Reset form
      setNovoNome('');
      setNovoUsername('');
      setNovoEmail('');
      setNovoMatricula('');
      setNovoSenha('admin');
      const uRes = await api.getUsers();
      setUsersList(uRes);
    } catch (err: any) {
      onShowToast('Erro ao criar usuário: ' + err.message, 'info');
    }
  };

  // Admin altera senha de outro usuário
  const handleAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAdminPassTarget || !adminNewUserPass) return;

    try {
      await api.changePassword({
        userId: userAdminPassTarget.id,
        newPassword: adminNewUserPass
      });
      onShowToast(`Senha do usuário ${userAdminPassTarget.nome} alterada para "${adminNewUserPass}"!`);
      setUserAdminPassTarget(null);
      setAdminNewUserPass('');
    } catch (err: any) {
      onShowToast('Erro ao redefinir senha: ' + err.message, 'info');
    }
  };

  // Salvar Parâmetros Globais
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateConfig(config);
      setConfig(updated);
      onShowToast('Parâmetros do sistema atualizados!');
    } catch (err: any) {
      onShowToast('Erro ao salvar parâmetros: ' + err.message, 'info');
    }
  };

  // Filter Modalidades
  const filteredModalidades = modalidades.filter(m => {
    const matchCat = selectedCategoria === 'todas' || m.categoria === selectedCategoria;
    const matchSearch = modalidadeSearch === '' || 
      m.nome.toLowerCase().includes(modalidadeSearch.toLowerCase()) ||
      m.codigo.toLowerCase().includes(modalidadeSearch.toLowerCase()) ||
      (m.descricao && m.descricao.toLowerCase().includes(modalidadeSearch.toLowerCase()));
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-12">
      
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Configurações & Painel de Controle
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold border border-slate-200">
              OficialJus Admin
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Gerencie seu nome de usuário, senhas de acesso, modalidades de mandados e parâmetros judiciais.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="self-start md:self-auto flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Atualizar Dados</span>
        </button>
      </div>

      {/* Settings Tab Navigation */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 p-1 bg-slate-200/80 rounded-2xl border border-slate-300/80 max-w-full">
        <button
          type="button"
          id="tab-config-perfil"
          onClick={() => setActiveTab('perfil')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'perfil'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <UserIcon className="w-4 h-4 text-amber-600" />
          <span>Meu Perfil & Senha</span>
        </button>

        <button
          type="button"
          id="tab-config-vara"
          onClick={() => setActiveTab('vara_juizo')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'vara_juizo'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Building2 className="w-4 h-4 text-amber-600" />
          <span>Vara Competente & Juízo</span>
          <span className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full font-bold">
            Fixo
          </span>
        </button>

        <button
          type="button"
          id="tab-config-modalidades"
          onClick={() => setActiveTab('modalidades')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'modalidades'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Layers className="w-4 h-4 text-emerald-600" />
          <span>Modalidades & Atos Judiciais</span>
          <span className="text-[11px] px-2 py-0.2 bg-emerald-100 text-emerald-800 rounded-full font-bold">
            {modalidades.length}
          </span>
        </button>

        {currentUser.role === 'admin' && (
          <button
            type="button"
            id="tab-config-usuarios"
            onClick={() => setActiveTab('usuarios')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'usuarios'
                ? 'bg-white text-slate-950 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Users className="w-4 h-4 text-blue-600" />
            <span>Gestão de Usuários</span>
            <span className="text-[11px] px-2 py-0.2 bg-blue-100 text-blue-800 rounded-full font-bold">
              {usersList.length}
            </span>
          </button>
        )}

        <button
          type="button"
          id="tab-config-sistema"
          onClick={() => setActiveTab('sistema')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'sistema'
              ? 'bg-white text-slate-950 shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Sliders className="w-4 h-4 text-purple-600" />
          <span>Prazos & Alertas</span>
        </button>
      </div>

      {/* TAB 1: MEU PERFIL & ALTERAR SENHA */}
      {activeTab === 'perfil' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Card 1: Informações Cadastrais & Nome de Usuário */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <UserIcon className="w-5 h-5 text-amber-600" />
                <span>Dados Funcionais do Oficial / Usuário</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Altere seu nome de exibição, nome de usuário para login e dados de lotação.
              </p>
            </div>

            <form onSubmit={handleSavePerfil} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Nome Completo */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nome Completo / Titulação
                  </label>
                  <input
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Nome de Usuário (Username para Login) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nome de Usuário (Login) <span className="text-amber-600 font-bold">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 font-mono text-sm">@</span>
                    <input
                      id="input-perfil-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Ex: Admin ou joao.silva"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-8 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all font-mono"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">Usado para entrar no sistema (ex: <strong className="text-slate-800">Admin</strong>).</p>
                </div>

                {/* Matrícula Funcional */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Matrícula Funcional TJ
                  </label>
                  <input
                    type="text"
                    required
                    value={matricula}
                    onChange={(e) => setMatricula(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* E-mail Institucional */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    E-mail Institucional
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Telefone de Contato */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Telefone Celular / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Comarca */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Comarca de Lotação
                  </label>
                  <input
                    type="text"
                    value={comarca}
                    onChange={(e) => setComarca(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Vara / Central */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Vara ou Setor de Atuação
                  </label>
                  <input
                    type="text"
                    value={vara}
                    onChange={(e) => setVara(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Zona de Atuação */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Região / Bairros de Cumprimento em Campo
                  </label>
                  <input
                    type="text"
                    value={zonaAtuacao}
                    onChange={(e) => setZonaAtuacao(e.target.value)}
                    placeholder="Ex: Zona Central, Av. Paulista, Bela Vista, Jardins"
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  id="btn-salvar-perfil"
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 active:scale-95 text-slate-950 text-xs sm:text-sm font-black px-5 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 stroke-[2.5]" />
                  <span>Salvar Alterações de Perfil</span>
                </button>
              </div>
            </form>
          </div>

          {/* Card 2: Trocar Senha */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6 flex flex-col justify-between">
            <div>
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-emerald-600" />
                  <span>Troca de Senha de Acesso</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Atualize sua senha de segurança institucional para o terminal.
                </p>
              </div>

              {passwordError && (
                <div className="my-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div className="my-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2 text-emerald-800 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{passwordSuccess}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4 mt-4">
                
                {/* Senha Atual */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Senha Atual
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Senha atual (ex: admin)"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* Nova Senha */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nova Senha
                  </label>
                  <div className="relative">
                    <input
                      id="input-nova-senha"
                      type={showPass ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mínimo 3 caracteres"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* Confirmar Nova Senha */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Confirmar Nova Senha
                  </label>
                  <div className="relative">
                    <input
                      id="input-confirmar-senha"
                      type={showPass ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a nova senha"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPass ? 'Ocultar caracteres' : 'Exibir caracteres'}</span>
                  </button>

                  <span className="text-[11px] text-slate-400">Padrão inicial: <strong>admin</strong></span>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    id="btn-trocar-senha"
                    className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-xs sm:text-sm font-bold px-4 py-3 rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-emerald-400" />
                    <span>Salvar Nova Senha</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-6 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-start gap-2">
              <Shield className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Suas credenciais são criptografadas e protegidas em conformidade com as diretrizes do CNJ e LGPD.
              </span>
            </div>
          </div>

        </div>
      )}

      {/* TAB: VARA COMPETENTE & JUÍZO FIXO */}
      {activeTab === 'vara_juizo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-200">
          
          {/* Main Form: Dados da Vara Competente */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-amber-600" />
                  <span>Vara Competente e Informações do Juízo</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Defina os dados da Vara e Comarca que permanecerão fixados como padrão em novos mandados e certidões.
                </p>
              </div>

              {/* Status Badge */}
              <div className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-900 rounded-full border border-amber-200 text-xs font-bold">
                <BookmarkCheck className="w-3.5 h-3.5 text-amber-600" />
                <span>Fixado para o Sistema</span>
              </div>
            </div>

            {/* Presets Rápidos */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Preenchimento Rápido com Varas Oficiais:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyVaraPreset('autazes_am')}
                  className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 hover:border-amber-400 border border-amber-300 rounded-lg text-xs font-bold text-amber-950 transition-colors shadow-2xs cursor-pointer"
                >
                  🏛️ TJAM - Vara Única de Autazes/AM (Leandro Sampaio)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyVaraPreset('civel_2')}
                  className="px-2.5 py-1.5 bg-white hover:bg-amber-50 hover:border-amber-400 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors shadow-2xs cursor-pointer"
                >
                  🏛️ 2ª Vara Cível e Empresarial (Dra. Neila Bello)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyVaraPreset('civel_1')}
                  className="px-2.5 py-1.5 bg-white hover:bg-amber-50 hover:border-amber-400 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors shadow-2xs cursor-pointer"
                >
                  🏛️ 1ª Vara Cível
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyVaraPreset('familia_1')}
                  className="px-2.5 py-1.5 bg-white hover:bg-amber-50 hover:border-amber-400 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors shadow-2xs cursor-pointer"
                >
                  👨‍👩‍👧 1ª Vara de Família
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyVaraPreset('fazenda_1')}
                  className="px-2.5 py-1.5 bg-white hover:bg-amber-50 hover:border-amber-400 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 transition-colors shadow-2xs cursor-pointer"
                >
                  ⚖️ 1ª Vara da Fazenda Pública
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveVaraCompetente} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Vara Competente Padrão (Fixa) */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1">
                    Vara Competente Padrão (Fixa) <span className="text-amber-600 font-bold">*</span>
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-vara-padrao"
                      type="text"
                      required
                      value={varaPadrao}
                      onChange={(e) => setVaraPadrao(e.target.value)}
                      placeholder="Ex: 2ª Vara Cível e Empresarial"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-bold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Esta vara será automaticamente utilizada como padrão no cadastro de mandados e certidões.
                  </p>
                </div>

                {/* Comarca / Foro */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Comarca / Foro Judicial
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-comarca-padrao"
                      type="text"
                      required
                      value={comarcaPadrao}
                      onChange={(e) => setComarcaPadrao(e.target.value)}
                      placeholder="Ex: Comarca de São Paulo - Foro Central"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* Tribunal de Justiça / Órgão */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tribunal de Justiça / Órgão Superior
                  </label>
                  <div className="relative">
                    <Landmark className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-tribunal-padrao"
                      type="text"
                      required
                      value={tribunalPadrao}
                      onChange={(e) => setTribunalPadrao(e.target.value)}
                      placeholder="Ex: Tribunal de Justiça do Estado de São Paulo - TJSP"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* Juiz(a) Titular / Magistrado */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Juiz(a) de Direito Titular / Juízo
                  </label>
                  <div className="relative">
                    <Scale className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-juiz-padrao"
                      type="text"
                      value={juizTitularPadrao}
                      onChange={(e) => setJuizTitularPadrao(e.target.value)}
                      placeholder="Ex: Dr(a). Juiz(a) de Direito Titular"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* Central de Mandados (CEMAN) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Central de Mandados Vinculada (CEMAN)
                  </label>
                  <div className="relative">
                    <Stamp className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-ceman-padrao"
                      type="text"
                      value={cemanPadrao}
                      onChange={(e) => setCemanPadrao(e.target.value)}
                      placeholder="Ex: Central de Mandados da Comarca de São Paulo (CEMAN)"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* Código da Unidade / Foro Central */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Código da Unidade / Serventia Judicial
                  </label>
                  <input
                    id="input-codigo-unidade"
                    type="text"
                    value={codigoUnidadeJudiciaria}
                    onChange={(e) => setCodigoUnidadeJudiciaria(e.target.value)}
                    placeholder="Ex: 0100 - Foro Central Cível João Mendes Júnior"
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Endereço do Fórum / Cartório */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Endereço Oficial do Fórum / Cartório Judicial
                  </label>
                  <input
                    id="input-endereco-forum"
                    type="text"
                    value={enderecoForum}
                    onChange={(e) => setEnderecoForum(e.target.value)}
                    placeholder="Ex: Praça Doutor João Mendes, s/nº, 6º andar - Centro Histórico, São Paulo/SP - CEP 01501-900"
                    className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                  />
                </div>

                {/* Telefone da Vara */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Telefone / Ramal da Vara
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-telefone-vara"
                      type="text"
                      value={telefoneVara}
                      onChange={(e) => setTelefoneVara(e.target.value)}
                      placeholder="Ex: (11) 2171-6000 / Ramal 6120"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

                {/* E-mail Institucional da Vara */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    E-mail Oficial da Serventia
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      id="input-email-vara"
                      type="email"
                      value={emailVara}
                      onChange={(e) => setEmailVara(e.target.value)}
                      placeholder="Ex: sp2civel@tjsp.jus.br"
                      className="w-full bg-slate-50 border border-slate-300 focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden transition-all"
                    />
                  </div>
                </div>

              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  id="btn-save-vara-config"
                  disabled={savingVara}
                  className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingVara ? 'Salvando Informações...' : 'Salvar Informações da Vara Competente'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Side Card: Visualização do Cabeçalho Oficial Fixado */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Live Preview Box */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-slate-100 rounded-2xl p-5 border border-slate-800 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-slate-200">Cabeçalho Oficial nos Autos</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full font-mono">
                  PREVIEW
                </span>
              </div>

              {/* Simulated Judicial Header */}
              <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-4 text-center space-y-1.5 shadow-inner">
                <div className="text-[11px] font-black text-amber-400 tracking-wide uppercase">
                  {tribunalPadrao || 'TRIBUNAL DE JUSTIÇA DO ESTADO DE SÃO PAULO'}
                </div>
                <div className="text-xs font-bold text-slate-100">
                  {comarcaPadrao || 'COMARCA DE SÃO PAULO'}
                </div>
                <div className="text-xs font-extrabold text-amber-300 bg-amber-500/10 py-1 px-2 rounded-md my-1 inline-block">
                  {varaPadrao || '2ª Vara Cível e Empresarial'}
                </div>
                <div className="text-[10px] text-slate-400">
                  {codigoUnidadeJudiciaria || 'Foro Central João Mendes Júnior'}
                </div>
                <div className="text-[9px] text-slate-500 leading-tight pt-1 border-t border-slate-800">
                  {enderecoForum || 'Praça Dr. João Mendes, s/nº - Centro'}
                </div>
                <div className="text-[9px] text-slate-400 flex items-center justify-center gap-2 pt-0.5">
                  {telefoneVara && <span>Tel: {telefoneVara}</span>}
                  {emailVara && <span>• {emailVara}</span>}
                </div>
              </div>

              {/* Informative List */}
              <div className="space-y-2 pt-2 text-xs text-slate-300">
                <div className="font-bold text-[11px] text-amber-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Onde estas informações são aplicadas:</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-slate-400 pl-4 list-disc">
                  <li>Formulário de cadastro de novos mandados (<span className="text-slate-200">Novo Mandado</span>).</li>
                  <li>Minutas automáticas de Certidão Positiva e Negativa de Citação/Intimação.</li>
                  <li>Autos de Penhora, Avaliação e Depósito de Bens.</li>
                  <li>Exportação de relatórios, folhas de rosto e carimbos de fé pública.</li>
                </ul>
              </div>
            </div>

            {/* Security Notice */}
            <div className="bg-amber-50/80 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
              <Shield className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-slate-900 mb-0.5">Validade Jurídica & Fé Pública</span>
                <span className="text-[11px] text-slate-700 leading-relaxed">
                  As informações fixadas nesta tela garantem a precisão dos atos processuais e o cumprimento das normas da Corregedoria Geral da Justiça.
                </span>
              </div>
            </div>

          </div>

        </div>
      )}
      {activeTab === 'modalidades' && (
        <div className="space-y-6">
          
          {/* Action Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            
            {/* Search & Filter */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={modalidadeSearch}
                  onChange={(e) => setModalidadeSearch(e.target.value)}
                  placeholder="Buscar modalidade ou ato..."
                  className="w-full bg-slate-50 border border-slate-300 focus:bg-white rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900 outline-hidden"
                />
              </div>

              <select
                value={selectedCategoria}
                onChange={(e) => setSelectedCategoria(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 outline-hidden"
              >
                <option value="todas">Todas as Categorias</option>
                <option value="Cível">Cível</option>
                <option value="Família">Família</option>
                <option value="Criminal">Criminal</option>
                <option value="Fazenda Pública">Fazenda Pública</option>
                <option value="Execução Fiscal">Execução Fiscal</option>
                <option value="Urgência / Plantão">Urgência / Plantão</option>
                <option value="Outro">Outro</option>
              </select>
            </div>

            {/* Button: Add Modality */}
            <button
              type="button"
              id="btn-adicionar-modalidade"
              onClick={() => {
                setEditingModalidade(null);
                resetModalidadeForm();
                setShowNovaModalidadeModal(true);
              }}
              className="w-full md:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Adicionar Nova Modalidade</span>
            </button>
          </div>

          {/* Modalities Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredModalidades.map((mod) => (
              <div 
                key={mod.id} 
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        {mod.categoria}
                      </span>
                      {mod.personalizada && (
                        <span className="ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200">
                          Personalizada
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditModalidade(mod)}
                        className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="Editar modalidade"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {mod.personalizada && (
                        <button
                          type="button"
                          onClick={() => handleDeleteModalidade(mod.id, mod.nome)}
                          className="p-1.5 text-rose-400 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Excluir modalidade"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                    {mod.nome}
                  </h3>
                  
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    Cód: <span className="text-slate-800">{mod.codigo}</span>
                  </div>

                  {mod.descricao && (
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                      {mod.descricao}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1 text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Prazo legal: <strong className="text-slate-900">{mod.prazoPadraoDias} dias</strong></span>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md capitalize ${
                    mod.prioridadeSugerida === 'urgente'
                      ? 'bg-rose-100 text-rose-800'
                      : mod.prioridadeSugerida === 'alta'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {mod.prioridadeSugerida}
                  </span>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

      {/* TAB 3: GESTÃO DE USUÁRIOS (ADMIN) */}
      {activeTab === 'usuarios' && currentUser.role === 'admin' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Usuários & Oficiais Cadastrados</h2>
              <p className="text-xs text-slate-500">Gerencie logins, senhas e perfis de acesso do sistema OficialJus.</p>
            </div>

            <button
              type="button"
              id="btn-adicionar-usuario"
              onClick={() => setShowNovoUsuarioModal(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>+ Novo Usuário / Oficial</span>
            </button>
          </div>

          {/* Users Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                    <th className="p-3.5">Nome & Login</th>
                    <th className="p-3.5">Matrícula / Role</th>
                    <th className="p-3.5">Lotação / Comarca</th>
                    <th className="p-3.5">Contato</th>
                    <th className="p-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-extrabold text-slate-900">{u.nome}</div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded text-[11px] font-bold">
                            @{u.username || u.nome.toLowerCase().split(' ')[0]}
                          </span>
                          <span>•</span>
                          <span>{u.email}</span>
                        </div>
                      </td>

                      <td className="p-3.5">
                        <div className="font-mono text-xs font-bold text-slate-800">{u.matricula}</div>
                        <span className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                          u.role === 'admin' 
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : u.role === 'oficial'
                            ? 'bg-blue-100 text-blue-900 border border-blue-300'
                            : 'bg-slate-100 text-slate-800 border border-slate-200'
                        }`}>
                          {u.role === 'admin' ? 'Administrador' : u.role === 'oficial' ? 'Oficial de Justiça' : 'Servidor'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <div className="text-slate-800 font-medium">{u.comarca}</div>
                        <div className="text-[11px] text-slate-500">{u.vara || 'Geral'}</div>
                      </td>

                      <td className="p-3.5 text-slate-700 font-medium">
                        {u.telefone || '-'}
                      </td>

                      <td className="p-3.5 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setUserAdminPassTarget(u);
                            setAdminNewUserPass('admin');
                          }}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                          title="Redefinir senha do usuário"
                        >
                          Redefinir Senha
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SISTEMA & PRAZOS */}
      {activeTab === 'sistema' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6 max-w-2xl">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-purple-600" />
              <span>Parâmetros de Prazos e Notificações</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Defina regras de alerta de urgência para mandados vencendo e preferências de GPS.
            </p>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Alerta de Urgência (dias antes do vencimento do prazo)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={config.alertaDiasAntes}
                  onChange={(e) => setConfig({ ...config, alertaDiasAntes: Number(e.target.value) })}
                  className="w-24 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-900"
                />
                <span className="text-xs text-slate-600">
                  Mandados com {config.alertaDiasAntes} ou menos dias restantes serão marcados com <strong>Alerta de Urgência (Laranja/Vermelho)</strong>.
                </span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={config.notificacaoSom}
                  onChange={(e) => setConfig({ ...config, notificacaoSom: e.target.checked })}
                  className="w-4 h-4 rounded-sm text-purple-600 focus:ring-purple-500"
                />
                <span className="text-xs sm:text-sm font-medium text-slate-800">
                  Emitir alerta sonoro ao receber nova distribuição de mandado urgente
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={config.geolocalizacaoAutomatica}
                  onChange={(e) => setConfig({ ...config, geolocalizacaoAutomatica: e.target.checked })}
                  className="w-4 h-4 rounded-sm text-purple-600 focus:ring-purple-500"
                />
                <span className="text-xs sm:text-sm font-medium text-slate-800">
                  Capturar coordenadas de GPS automaticamente ao iniciar diligência em campo
                </span>
              </label>
            </div>

            <div className="pt-3">
              <button
                type="submit"
                className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 active:scale-95 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Salvar Parâmetros Globais</span>
              </button>
            </div>
          </form>

          {/* Smartphone & PWA Installation Card */}
          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="bg-gradient-to-br from-amber-50 to-slate-50 border border-amber-200/70 rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-amber-500 text-slate-950 rounded-2xl shadow-sm">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Aplicativo Móvel OficialJus (PWA)
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Instale o app diretamente no seu celular (Android ou iPhone) para uso nativo em campo e suporte offline.
                    </p>
                  </div>
                </div>

                {onOpenInstallModal && (
                  <button
                    type="button"
                    onClick={onOpenInstallModal}
                    className="shrink-0 flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Instalar no Celular</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                  <span className="font-bold text-slate-900 block">📱 Modo Nativo</span>
                  <span className="text-[11px] text-slate-500">Funciona em tela cheia sem barra do navegador.</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                  <span className="font-bold text-slate-900 block">⚡ Modo Campo Offline</span>
                  <span className="text-[11px] text-slate-500">Acesse mandados e certifique mesmo sem sinal 4G/5G.</span>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                  <span className="font-bold text-slate-900 block">📍 GPS & Roteirizador</span>
                  <span className="text-[11px] text-slate-500">Traçado de rotas e geolocalização com fé pública.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL: ADICIONAR / EDITAR MODALIDADE --- */}
      {showNovaModalidadeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-lg shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {editingModalidade ? 'Editar Modalidade de Mandado' : 'Adicionar Nova Modalidade'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNovaModalidadeModal(false);
                  setEditingModalidade(null);
                }}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModalidade} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nome da Modalidade / Ato Judicial <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={modNome}
                  onChange={(e) => setModNome(e.target.value)}
                  placeholder="Ex: Reintegração de Posse, Busca de Menor, Medida Protetiva..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-hidden focus:bg-white focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Categoria Jurídica
                  </label>
                  <select
                    value={modCategoria}
                    onChange={(e) => setModCategoria(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 outline-hidden"
                  >
                    <option value="Cível">Cível</option>
                    <option value="Família">Família</option>
                    <option value="Criminal">Criminal</option>
                    <option value="Fazenda Pública">Fazenda Pública</option>
                    <option value="Execução Fiscal">Execução Fiscal</option>
                    <option value="Juizados Especiais">Juizados Especiais</option>
                    <option value="Urgência / Plantão">Urgência / Plantão</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Prazo Legal Padrão (Dias)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={modPrazoDias}
                    onChange={(e) => setModPrazoDias(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-900 outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Prioridade Sugerida
                </label>
                <select
                  value={modPrioridade}
                  onChange={(e) => setModPrioridade(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 outline-hidden"
                >
                  <option value="baixa">Baixa (Prazos longos)</option>
                  <option value="media">Média (Padrão legal)</option>
                  <option value="alta">Alta (Prioridade elevada)</option>
                  <option value="urgente">Urgente (Plantão / Réu Preso / Liminar)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Instruções ou Descrição do Ato
                </label>
                <textarea
                  rows={3}
                  value={modDescricao}
                  onChange={(e) => setModDescricao(e.target.value)}
                  placeholder="Orientações específicas para o cumprimento da diligência pelo Oficial..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-medium text-slate-900 outline-hidden focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNovaModalidadeModal(false);
                    setEditingModalidade(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  id="btn-confirmar-modalidade"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Salvar Modalidade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: NOVO USUÁRIO (ADMIN) --- */}
      {showNovoUsuarioModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-lg shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-extrabold text-slate-900">Cadastrar Novo Usuário</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNovoUsuarioModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Ex: Dr. Roberto Guimarães"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Nome de Usuário (Login)</label>
                  <input
                    type="text"
                    required
                    value={novoUsername}
                    onChange={(e) => setNovoUsername(e.target.value)}
                    placeholder="Ex: roberto.guimaraes"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Senha Inicial</label>
                  <input
                    type="text"
                    required
                    value={novoSenha}
                    onChange={(e) => setNovoSenha(e.target.value)}
                    placeholder="Ex: admin"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">E-mail Institucional</label>
                  <input
                    type="email"
                    required
                    value={novoEmail}
                    onChange={(e) => setNovoEmail(e.target.value)}
                    placeholder="usuario@tjsp.jus.br"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Matrícula TJ</label>
                  <input
                    type="text"
                    required
                    value={novoMatricula}
                    onChange={(e) => setNovoMatricula(e.target.value)}
                    placeholder="OJ-00000"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Perfil de Acesso (Role)</label>
                <select
                  value={novoRole}
                  onChange={(e) => setNovoRole(e.target.value as any)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                >
                  <option value="oficial">Oficial de Justiça (Cumprimento & Campo)</option>
                  <option value="admin">Administrador (Acesso total)</option>
                  <option value="servidor">Servidor de Cartório / Distribuidor</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNovoUsuarioModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Cadastrar Usuário
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL: REDEFINIR SENHA DE USUÁRIO POR ADMIN --- */}
      {userAdminPassTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 w-full max-w-sm shadow-2xl animate-in zoom-in-95">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">Redefinir Senha</h3>
            <p className="text-xs text-slate-600 mb-4">
              Informe a nova senha para o usuário <strong>{userAdminPassTarget.nome}</strong>:
            </p>

            <form onSubmit={handleAdminResetPassword} className="space-y-4">
              <input
                type="text"
                required
                value={adminNewUserPass}
                onChange={(e) => setAdminNewUserPass(e.target.value)}
                placeholder="Nova senha..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 outline-hidden"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUserAdminPassTarget(null)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
                >
                  Salvar Nova Senha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
