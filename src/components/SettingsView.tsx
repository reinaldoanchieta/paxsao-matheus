import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { 
  Building2, 
  Tags, 
  Landmark, 
  Plus, 
  Trash2, 
  Edit, 
  Check, 
  X, 
  ShieldCheck, 
  AlertCircle,
  FileSpreadsheet,
  Users,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  Cloud,
  UploadCloud,
  RefreshCw,
  LogOut
} from 'lucide-react';
import { Company, Category, BankAccount, RegimeTributario, DREGroup, AppUser, UserRole, Transaction, GoogleSheetConfig } from '../types';
import { formatCNPJ, validateCNPJ, formatBRL } from '../utils/formatters';
import { hashPassword, validatePasswordStrength } from '../services/userAuth';
import { DriveSpreadsheetItem } from '../services/googleSheets';
import { GoogleSheetsView } from './GoogleSheetsView';

export type SettingsSubTab = 'empresas' | 'categorias' | 'contas' | 'usuarios' | 'planilha' | 'firebase';

interface SettingsViewProps {
  companies: Company[];
  categories: Category[];
  bankAccounts: BankAccount[];
  transactions: Transaction[];
  onSaveCompany: (company: Omit<Company, 'id' | 'criadoEm'> & { id?: string }) => void;
  onDeleteCompany: (company: Company) => void;
  onSaveCategory: (category: Omit<Category, 'id'> & { id?: string }) => void;
  onDeleteCategory: (categoryId: string) => void;
  onSaveAccount: (account: Omit<BankAccount, 'id'> & { id?: string }) => void;
  onDeleteAccount: (account: BankAccount) => void;
  appUsers: AppUser[];
  currentAppUser: AppUser | null;
  onSaveAppUser: (user: Omit<AppUser, 'id' | 'criadoEm'> & { id?: string }) => void;
  onDeleteAppUser: (user: AppUser) => void;
  sheetConfig: GoogleSheetConfig;
  googleUser: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncFirebase: () => void;
  onPullFirebase: () => void;
  isSyncingFirebase?: boolean;
  onSyncSheets: () => void;
  onCreateSpreadsheet: () => void;
  onSelectExistingSheet: (id: string, title: string) => void;
  driveSpreadsheets: DriveSpreadsheetItem[];
  onLoadDriveSpreadsheets: () => void;
  requestedSubTab?: SettingsSubTab;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  companies,
  categories,
  bankAccounts,
  transactions,
  onSaveCompany,
  onDeleteCompany,
  onSaveCategory,
  onDeleteCategory,
  onSaveAccount,
  onDeleteAccount,
  appUsers,
  currentAppUser,
  onSaveAppUser,
  onDeleteAppUser,
  sheetConfig,
  googleUser,
  onSignIn,
  onSignOut,
  onSyncFirebase,
  onPullFirebase,
  isSyncingFirebase = false,
  onSyncSheets,
  onCreateSpreadsheet,
  onSelectExistingSheet,
  driveSpreadsheets,
  onLoadDriveSpreadsheets,
  requestedSubTab,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SettingsSubTab>(requestedSubTab || 'empresas');

  useEffect(() => {
    if (requestedSubTab) {
      setActiveSubTab(requestedSubTab);
    }
  }, [requestedSubTab]);

  // Company Modal State
  const [isCompModalOpen, setIsCompModalOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<Company | null>(null);
  const [cnpj, setCnpj] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [regimeTributario, setRegimeTributario] = useState<RegimeTributario>('Simples Nacional');
  const [segmento, setSegmento] = useState('Serviços e Planos');
  const [inscricaoEstadual, setInscricaoEstadual] = useState('ISENTO');
  const [inscricaoMunicipal, setInscricaoMunicipal] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [corTema, setCorTema] = useState('#2563EB');
  const [logoUrl, setLogoUrl] = useState('');
  const [saldoInicial, setSaldoInicial] = useState('0');

  // Category Modal State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catFilterEmpresaId, setCatFilterEmpresaId] = useState<string>('ALL');
  const [catEmpresaId, setCatEmpresaId] = useState<string>(companies[0]?.id || '');
  const [catNome, setCatNome] = useState('');
  const [catTipo, setCatTipo] = useState<'RECEITA' | 'DESPESA'>('DESPESA');
  const [catGrupoDRE, setCatGrupoDRE] = useState<DREGroup>('DESPESA_ADMINISTRATIVA');
  const [catCor, setCatCor] = useState('#2563EB');

  // Bank Account Modal State
  const [isAccModalOpen, setIsAccModalOpen] = useState(false);
  const [accEmpresaId, setAccEmpresaId] = useState(companies[0]?.id || '');
  const [accNomeBanco, setAccNomeBanco] = useState('');
  const [accTipoConta, setAccTipoConta] = useState<'CORRENTE' | 'POUPANCA' | 'INVESTIMENTO' | 'CAIXA_FISICO'>('CORRENTE');
  const [accAgencia, setAccAgencia] = useState('');
  const [accNumeroConta, setAccNumeroConta] = useState('');
  const [accSaldoInicial, setAccSaldoInicial] = useState('0');

  // App User Modal State
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingAppUser, setEditingAppUser] = useState<AppUser | null>(null);
  const [usrUsername, setUsrUsername] = useState('');
  const [usrNomeCompleto, setUsrNomeCompleto] = useState('');
  const [usrCargo, setUsrCargo] = useState<UserRole>('OPERADOR');
  const [usrAtivo, setUsrAtivo] = useState(true);
  const [usrPassword, setUsrPassword] = useState('');
  const [usrConfirmPassword, setUsrConfirmPassword] = useState('');
  const [usrShowPassword, setUsrShowPassword] = useState(false);
  const [usrError, setUsrError] = useState<string | null>(null);
  const [usrSubmitting, setUsrSubmitting] = useState(false);

  // Handlers Company
  const handleOpenNewComp = () => {
    setEditingComp(null);
    setCnpj('');
    setRazaoSocial('');
    setNomeFantasia('');
    setRegimeTributario('Simples Nacional');
    setSegmento('Planos e Serviços');
    setInscricaoEstadual('ISENTO');
    setInscricaoMunicipal('');
    setTelefone('');
    setEmail('');
    setCorTema('#2563EB');
    setLogoUrl('');
    setSaldoInicial('0');
    setIsCompModalOpen(true);
  };

  const handleOpenEditComp = (comp: Company) => {
    setEditingComp(comp);
    setCnpj(comp.cnpj);
    setRazaoSocial(comp.razaoSocial);
    setNomeFantasia(comp.nomeFantasia);
    setRegimeTributario(comp.regimeTributario);
    setSegmento(comp.segmento);
    setInscricaoEstadual(comp.inscricaoEstadual || 'ISENTO');
    setInscricaoMunicipal(comp.inscricaoMunicipal || '');
    setTelefone(comp.telefone || '');
    setEmail(comp.email || '');
    setCorTema(comp.corTema);
    setLogoUrl(comp.logoUrl || '');
    setSaldoInicial((comp.saldoInicial || 0).toString());
    setIsCompModalOpen(true);
  };

  const handleCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCnpj(formatCNPJ(e.target.value));
  };
  const isCnpjValid = cnpj.length === 18 && validateCNPJ(cnpj);

  const handleSubmitComp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCnpjValid) {
      alert('Informe um CNPJ válido com 14 dígitos.');
      return;
    }
    onSaveCompany({
      ...(editingComp ? { id: editingComp.id } : {}),
      cnpj,
      razaoSocial: razaoSocial.trim(),
      nomeFantasia: nomeFantasia.trim(),
      regimeTributario,
      segmento: segmento.trim(),
      inscricaoEstadual: inscricaoEstadual.trim() || undefined,
      inscricaoMunicipal: inscricaoMunicipal.trim() || undefined,
      telefone: telefone.trim() || undefined,
      email: email.trim() || undefined,
      corTema,
      logoUrl: logoUrl.trim() || undefined,
      saldoInicial: parseFloat(saldoInicial.replace(',', '.')) || 0,
    });
    setIsCompModalOpen(false);
  };

  // Handlers Category
  const handleOpenNewCat = () => {
    setEditingCat(null);
    setCatEmpresaId(catFilterEmpresaId !== 'ALL' ? catFilterEmpresaId : companies[0]?.id || '');
    setCatNome('');
    setCatTipo('DESPESA');
    setCatGrupoDRE('DESPESA_ADMINISTRATIVA');
    setCatCor('#2563EB');
    setIsCatModalOpen(true);
  };

  const handleOpenEditCat = (cat: Category) => {
    setEditingCat(cat);
    setCatEmpresaId(cat.empresaId || '');
    setCatNome(cat.nome);
    setCatTipo(cat.tipo);
    setCatGrupoDRE(cat.grupoDRE);
    setCatCor(cat.cor || '#2563EB');
    setIsCatModalOpen(true);
  };

  const handleSubmitCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNome.trim()) return;
    onSaveCategory({
      ...(editingCat ? { id: editingCat.id } : {}),
      empresaId: catEmpresaId || undefined,
      nome: catNome.trim(),
      tipo: catTipo,
      grupoDRE: catGrupoDRE,
      cor: catCor,
    });
    setIsCatModalOpen(false);
  };

  // Handlers Bank Account
  const handleOpenNewAcc = () => {
    setAccEmpresaId(companies[0]?.id || '');
    setAccNomeBanco('');
    setAccTipoConta('CORRENTE');
    setAccAgencia('');
    setAccNumeroConta('');
    setAccSaldoInicial('0');
    setIsAccModalOpen(true);
  };

  const handleSubmitAcc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accNomeBanco.trim()) return;
    onSaveAccount({
      empresaId: accEmpresaId,
      nomeBanco: accNomeBanco.trim(),
      tipoConta: accTipoConta,
      agencia: accAgencia.trim() || undefined,
      numeroConta: accNumeroConta.trim() || undefined,
      saldoInicial: parseFloat(accSaldoInicial.replace(',', '.')) || 0,
    });
    setIsAccModalOpen(false);
  };

  // Handlers App User
  const handleOpenNewAppUser = () => {
    setEditingAppUser(null);
    setUsrUsername('');
    setUsrNomeCompleto('');
    setUsrCargo('OPERADOR');
    setUsrAtivo(true);
    setUsrPassword('');
    setUsrConfirmPassword('');
    setUsrShowPassword(false);
    setUsrError(null);
    setIsUserModalOpen(true);
  };

  const handleOpenEditAppUser = (usr: AppUser) => {
    setEditingAppUser(usr);
    setUsrUsername(usr.username);
    setUsrNomeCompleto(usr.nomeCompleto);
    setUsrCargo(usr.cargo);
    setUsrAtivo(usr.ativo);
    setUsrPassword('');
    setUsrConfirmPassword('');
    setUsrShowPassword(false);
    setUsrError(null);
    setIsUserModalOpen(true);
  };

  const usrStrength = validatePasswordStrength(usrPassword);

  const handleSubmitAppUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsrError(null);

    const cleanUsername = usrUsername.trim().toLowerCase();
    const cleanNome = usrNomeCompleto.trim();

    if (!cleanNome) {
      setUsrError('Informe o nome completo.');
      return;
    }

    if (!cleanUsername || /\s/.test(cleanUsername) || cleanUsername.length < 3) {
      setUsrError('O nome de usuário deve ter ao menos 3 caracteres e não pode conter espaços.');
      return;
    }

    const duplicate = appUsers.find(
      (u) => u.username.trim().toLowerCase() === cleanUsername && u.id !== editingAppUser?.id
    );
    if (duplicate) {
      setUsrError(`O nome de usuário "${cleanUsername}" já está cadastrado.`);
      return;
    }

    // Prevent deactivating self or last active admin
    if (editingAppUser) {
      if (currentAppUser?.id === editingAppUser.id && !usrAtivo) {
        setUsrError('Você não pode desativar o seu próprio usuário enquanto estiver conectado.');
        return;
      }
      const otherActiveAdmins = appUsers.filter(
        (u) => u.id !== editingAppUser.id && u.cargo === 'ADMIN' && u.ativo
      );
      if (editingAppUser.cargo === 'ADMIN' && (usrCargo !== 'ADMIN' || !usrAtivo) && otherActiveAdmins.length === 0) {
        setUsrError('É obrigatório manter ao menos um administrador ativo no sistema.');
        return;
      }
    }

    const mustValidatePassword = !editingAppUser || usrPassword.length > 0;
    if (mustValidatePassword) {
      if (!usrStrength.valid) {
        setUsrError(`A senha precisa ter: ${usrStrength.errors.join(', ')}.`);
        return;
      }
      if (usrPassword !== usrConfirmPassword) {
        setUsrError('A confirmação de senha não confere.');
        return;
      }
    }

    setUsrSubmitting(true);
    try {
      const senhaHash =
        usrPassword.length > 0
          ? await hashPassword(usrPassword)
          : editingAppUser!.senhaHash;

      onSaveAppUser({
        ...(editingAppUser ? { id: editingAppUser.id } : {}),
        username: cleanUsername,
        nomeCompleto: cleanNome,
        cargo: usrCargo,
        ativo: usrAtivo,
        senhaHash,
      });
      setIsUserModalOpen(false);
    } catch {
      setUsrError('Erro ao salvar os dados do usuário.');
    } finally {
      setUsrSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Configurações & Cadastros do Sistema
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Gerencie o plano de contas contábil, contas bancárias e os cadastros de empresas (CNPJs)
        </p>
      </div>

      {/* Sub-tabs menu */}
      <div className="flex flex-wrap items-center gap-2 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
        <button
          onClick={() => setActiveSubTab('empresas')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'empresas'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Empresas & CNPJs ({companies.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('categorias')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'categorias'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Tags className="w-4 h-4" />
          <span>Categorias Contábeis ({categories.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('contas')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'contas'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Landmark className="w-4 h-4" />
          <span>Contas Bancárias ({bankAccounts.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('usuarios')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'usuarios'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Usuários do Sistema ({appUsers.length})</span>
        </button>
        <button
          onClick={() => setActiveSubTab('planilha')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'planilha'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Google Planilha</span>
        </button>
        <button
          onClick={() => setActiveSubTab('firebase')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'firebase'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Cloud className="w-4 h-4" />
          <span>Nuvem Firebase</span>
        </button>
      </div>

      {/* 1. EMPRESAS SUB-TAB */}
      {activeSubTab === 'empresas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Empresas Cadastradas (Ambientes CNPJ)
            </h3>
            <button
              onClick={handleOpenNewComp}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>Nova Empresa (CNPJ)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((comp) => (
              <div
                key={comp.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    {comp.logoUrl ? (
                      <img src={comp.logoUrl} alt={comp.nomeFantasia} className="w-9 h-9 rounded-lg object-contain bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 shrink-0" />
                    ) : (
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white dark:border-slate-800 shadow-xs"
                        style={{ backgroundColor: comp.corTema }}
                      />
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {comp.nomeFantasia}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-500">{comp.cnpj}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditComp(comp)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md"
                      title="Editar"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {companies.length > 1 && (
                      <button
                        onClick={() => onDeleteCompany(comp)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div><span className="text-slate-400">Razão Social:</span> {comp.razaoSocial}</div>
                  <div><span className="text-slate-400">Regime:</span> {comp.regimeTributario}</div>
                  <div><span className="text-slate-400">Segmento:</span> {comp.segmento}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. CATEGORIAS CONTÁBEIS SUB-TAB */}
      {activeSubTab === 'categorias' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Plano de Categorias Contábeis por Empresa
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Cadastre categorias exclusivas para cada CNPJ de acordo com o ramo de atuação
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={catFilterEmpresaId}
                onChange={(e) => setCatFilterEmpresaId(e.target.value)}
                className="text-xs font-medium bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
              >
                <option value="ALL">Todas as Empresas ({categories.length})</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nomeFantasia}
                  </option>
                ))}
              </select>
              <button
                onClick={handleOpenNewCat}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4 text-amber-300" />
                <span>Nova Categoria</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Nome da Categoria</th>
                  <th className="py-3 px-4">Empresa Vinculada</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Grupo no DRE</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {categories
                  .filter((cat) => catFilterEmpresaId === 'ALL' || cat.empresaId === catFilterEmpresaId || !cat.empresaId)
                  .map((cat) => {
                    const comp = companies.find((c) => c.id === cat.empresaId);
                    return (
                      <tr key={cat.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.cor || '#2563EB' }}
                          />
                          <span>{cat.nome}</span>
                        </td>
                        <td className="py-3 px-4">
                          {comp ? (
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: comp.corTema }}
                              />
                              <span className="truncate max-w-[180px]">{comp.nomeFantasia}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Global (Todas)</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            cat.tipo === 'RECEITA' ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}>
                            {cat.tipo}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {cat.grupoDRE}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleOpenEditCat(cat)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md"
                            title="Editar Categoria"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteCategory(cat.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                            title="Remover Categoria"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. CONTAS BANCÁRIAS SUB-TAB */}
      {activeSubTab === 'contas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Contas Bancárias & Caixas por Empresa
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Contas correntes, poupanças e caixas físicos vinculados aos CNPJs
              </p>
            </div>
            <button
              onClick={handleOpenNewAcc}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>Nova Conta Bancária</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Empresa (CNPJ)</th>
                  <th className="py-3 px-4">Identificação do Banco / Conta</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4 text-right">Saldo Inicial (R$)</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bankAccounts.map((acc) => {
                  const comp = companies.find((c) => c.id === acc.empresaId);
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {comp?.nomeFantasia || 'Empresa'}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">{comp?.cnpj}</div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                        {acc.nomeBanco}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[10px] font-mono font-semibold">
                          {acc.tipoConta}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {formatBRL(acc.saldoInicial)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => onDeleteAccount(acc)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                          title="Remover Conta"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. USUÁRIOS DO SISTEMA SUB-TAB */}
      {activeSubTab === 'usuarios' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Usuários com Acesso ao Sistema
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Gerencie os logins e senhas (com letras, números e símbolos) armazenados no banco de dados
              </p>
            </div>
            <button
              onClick={handleOpenNewAppUser}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors w-fit"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              <span>Novo Usuário</span>
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Nome Completo</th>
                    <th className="py-3 px-4">Nome de Usuário</th>
                    <th className="py-3 px-4">Perfil</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {appUsers.map((usr) => {
                    const isSelf = currentAppUser?.id === usr.id;
                    return (
                      <tr key={usr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <span>{usr.nomeCompleto}</span>
                            {isSelf && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                Conectado
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                          @{usr.username}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-300">
                            {usr.cargo}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              usr.ativo
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                            }`}
                          >
                            {usr.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleOpenEditAppUser(usr)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md"
                            title="Editar Usuário"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          {!isSelf && (
                            <button
                              onClick={() => onDeleteAppUser(usr)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md"
                              title="Remover Usuário"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. GOOGLE PLANILHA SUB-TAB */}
      {activeSubTab === 'planilha' && (
        <GoogleSheetsView
          sheetConfig={sheetConfig}
          user={googleUser}
          onSignIn={onSignIn}
          onSync={onSyncSheets}
          onCreateSpreadsheet={onCreateSpreadsheet}
          onSelectExistingSheet={onSelectExistingSheet}
          driveSpreadsheets={driveSpreadsheets}
          onLoadDriveSpreadsheets={onLoadDriveSpreadsheets}
          companies={companies}
          transactions={transactions}
          bankAccounts={bankAccounts}
          categories={categories}
          appUsers={appUsers}
        />
      )}

      {/* 6. NUVEM FIREBASE SUB-TAB */}
      {activeSubTab === 'firebase' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60">
                  <Cloud className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Banco de Dados na Nuvem (Firebase Firestore)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Salve e sincronize empresas, categorias, contas, lançamentos e usuários com segurança por conta Google
                  </p>
                </div>
              </div>

              {googleUser && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors w-fit"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Desconectar Google</span>
                </button>
              )}
            </div>

            {!googleUser ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Conecte sua conta Google para habilitar a gravação automática e sincronização entre dispositivos no Firebase Firestore.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg shadow-xs hover:bg-slate-50 transition-colors"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>Conectar Conta Google ao Firebase</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {googleUser.displayName || googleUser.email}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {googleUser.email}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onPullFirebase}
                      disabled={isSyncingFirebase}
                      className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingFirebase ? 'animate-spin' : ''}`} />
                      <span>Carregar da Nuvem</span>
                    </button>
                    <button
                      type="button"
                      onClick={onSyncFirebase}
                      disabled={isSyncingFirebase}
                      className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg shadow-sm transition-colors"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-amber-300" />
                      <span>{isSyncingFirebase ? 'Sincronizando...' : 'Enviar Dados Locais para o Firebase'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="text-slate-400">Empresas</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5">{companies.length}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="text-slate-400">Categorias</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5">{categories.length}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="text-slate-400">Contas</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5">{bankAccounts.length}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="text-slate-400">Lançamentos</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5">{transactions.length}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                    <div className="text-slate-400">Usuários</div>
                    <div className="font-mono font-bold text-slate-900 dark:text-white text-sm mt-0.5">{appUsers.length}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: NOVA / EDITAR EMPRESA */}
      {isCompModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 my-8 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                {editingComp ? 'Editar Empresa (CNPJ)' : 'Cadastrar Nova Empresa (CNPJ)'}
              </h3>
              <button onClick={() => setIsCompModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitComp} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">CNPJ *</label>
                  {cnpj && (
                    <span className={`text-[11px] font-semibold flex items-center gap-1 ${isCnpjValid ? 'text-blue-600' : 'text-rose-600'}`}>
                      {isCnpjValid ? <ShieldCheck className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                      {isCnpjValid ? 'CNPJ Válido' : 'Dígitos Inválidos'}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="00.000.000/0001-00"
                  value={cnpj}
                  onChange={handleCnpjChange}
                  className="w-full text-sm font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Razão Social *</label>
                <input
                  type="text"
                  required
                  value={razaoSocial}
                  onChange={(e) => setRazaoSocial(e.target.value)}
                  className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nome Fantasia *</label>
                <input
                  type="text"
                  required
                  value={nomeFantasia}
                  onChange={(e) => setNomeFantasia(e.target.value)}
                  className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Regime Tributário</label>
                  <select
                    value={regimeTributario}
                    onChange={(e) => setRegimeTributario(e.target.value as RegimeTributario)}
                    className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="Simples Nacional">Simples Nacional</option>
                    <option value="Lucro Presumido">Lucro Presumido</option>
                    <option value="Lucro Real">Lucro Real</option>
                    <option value="MEI">MEI</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Segmento</label>
                  <input
                    type="text"
                    value={segmento}
                    onChange={(e) => setSegmento(e.target.value)}
                    className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">URL do Logo da Empresa</label>
                <div className="flex gap-2 items-center">
                  <input
                    type="url"
                    placeholder="https://exemplo.com/logo.png"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="flex-1 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                  {logoUrl && (
                    <img src={logoUrl} alt="Preview" className="w-9 h-9 object-contain rounded border border-slate-200 bg-slate-50 dark:bg-slate-800 p-0.5 shrink-0" onError={(e) => {(e.target as HTMLImageElement).style.display = 'none';}} />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">Cole o link de imagem do logo (PNG, JPG, SVG)</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCompModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm"
                >
                  Salvar Empresa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVA / EDITAR CATEGORIA */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingCat ? 'Editar Categoria Contábil' : 'Nova Categoria Contábil'}
              </h3>
              <button onClick={() => setIsCatModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCat} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Empresa Vinculada</label>
                <select
                  value={catEmpresaId}
                  onChange={(e) => setCatEmpresaId(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeFantasia} ({c.cnpj})
                    </option>
                  ))}
                  <option value="">Todas as Empresas (Global)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nome da Categoria *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Venda de Lanches, Compra de Insumos"
                  value={catNome}
                  onChange={(e) => setCatNome(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tipo</label>
                  <select
                    value={catTipo}
                    onChange={(e) => setCatTipo(e.target.value as any)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="RECEITA">Receita</option>
                    <option value="DESPESA">Despesa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Grupo DRE</label>
                  <select
                    value={catGrupoDRE}
                    onChange={(e) => setCatGrupoDRE(e.target.value as any)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="RECEITA_BRUTA">Receita Bruta</option>
                    <option value="DEDUCAO_RECEITA">Dedução / Impostos</option>
                    <option value="CUSTO_OPERACIONAL">Custo Operacional</option>
                    <option value="DESPESA_ADMINISTRATIVA">Despesa Administrativa</option>
                    <option value="DESPESA_COMERCIAL">Despesa Comercial</option>
                    <option value="DESPESA_PESSOAL">Despesa com Pessoal</option>
                    <option value="DESPESA_FINANCEIRA">Despesa Financeira</option>
                    <option value="OUTRAS">Outras</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsCatModalOpen(false)} className="px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
                  Salvar Categoria
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVA CONTA BANCÁRIA */}
      {isAccModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Nova Conta Bancária</h3>
              <button onClick={() => setIsAccModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAcc} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Empresa Vinculada *</label>
                <select
                  value={accEmpresaId}
                  onChange={(e) => setAccEmpresaId(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.nomeFantasia} ({c.cnpj})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nome do Banco / Conta *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Itaú - CC 12345-6"
                  value={accNomeBanco}
                  onChange={(e) => setAccNomeBanco(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tipo</label>
                  <select
                    value={accTipoConta}
                    onChange={(e) => setAccTipoConta(e.target.value as any)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="CORRENTE">Corrente</option>
                    <option value="POUPANCA">Poupança</option>
                    <option value="INVESTIMENTO">Investimento</option>
                    <option value="CAIXA_FISICO">Caixa Físico</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Saldo Inicial (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={accSaldoInicial}
                    onChange={(e) => setAccSaldoInicial(e.target.value)}
                    className="w-full text-xs font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button type="button" onClick={() => setIsAccModalOpen(false)} className="px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">
                  Salvar Conta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO / EDITAR USUÁRIO */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 max-h-[calc(100vh-2rem)] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingAppUser ? 'Editar Usuário do Sistema' : 'Novo Usuário do Sistema'}
              </h3>
              <button onClick={() => setIsUserModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {usrError && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{usrError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitAppUser} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Maria Oliveira"
                  value={usrNomeCompleto}
                  onChange={(e) => setUsrNomeCompleto(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nome de Usuário *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: maria.fin"
                    value={usrUsername}
                    onChange={(e) => setUsrUsername(e.target.value)}
                    className="w-full text-xs font-mono bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Perfil / Cargo
                  </label>
                  <select
                    value={usrCargo}
                    onChange={(e) => setUsrCargo(e.target.value as UserRole)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="ADMIN">ADMIN</option>
                    <option value="GERENTE">GERENTE</option>
                    <option value="OPERADOR">OPERADOR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {editingAppUser
                    ? 'Nova Senha (deixe vazio para manter a atual)'
                    : 'Senha (Letras, Números e Símbolos) *'}
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={usrShowPassword ? 'text' : 'password'}
                    required={!editingAppUser}
                    placeholder="Ex: Caixa#2026"
                    value={usrPassword}
                    onChange={(e) => setUsrPassword(e.target.value)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg pl-8 pr-9 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setUsrShowPassword(!usrShowPassword)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    tabIndex={-1}
                  >
                    {usrShowPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {(!editingAppUser || usrPassword.length > 0) && (
                  <div className="mt-2 grid grid-cols-2 gap-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-lg p-2 text-[10px]">
                    <div className={`flex items-center gap-1 ${usrStrength.hasMinLength ? 'text-blue-600 font-semibold' : 'text-slate-500'}`}>
                      {usrStrength.hasMinLength ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                      <span>Mín. 6 caracteres</span>
                    </div>
                    <div className={`flex items-center gap-1 ${usrStrength.hasLetter ? 'text-blue-600 font-semibold' : 'text-slate-500'}`}>
                      {usrStrength.hasLetter ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                      <span>Letras (A-Z)</span>
                    </div>
                    <div className={`flex items-center gap-1 ${usrStrength.hasNumber ? 'text-blue-600 font-semibold' : 'text-slate-500'}`}>
                      {usrStrength.hasNumber ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                      <span>Números (0-9)</span>
                    </div>
                    <div className={`flex items-center gap-1 ${usrStrength.hasSymbol ? 'text-blue-600 font-semibold' : 'text-slate-500'}`}>
                      {usrStrength.hasSymbol ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                      <span>Símbolos (@#!$)</span>
                    </div>
                  </div>
                )}
              </div>

              {(!editingAppUser || usrPassword.length > 0) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Confirmar Senha *
                  </label>
                  <input
                    type={usrShowPassword ? 'text' : 'password'}
                    required={!editingAppUser || usrPassword.length > 0}
                    placeholder="Repita a senha"
                    value={usrConfirmPassword}
                    onChange={(e) => setUsrConfirmPassword(e.target.value)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={usrAtivo}
                  onChange={(e) => setUsrAtivo(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Usuário Ativo (pode acessar o sistema)</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={usrSubmitting}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
                >
                  {usrSubmitting ? 'Salvando...' : 'Salvar Usuário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
