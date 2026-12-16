import React, { useState } from 'react';
import { 
  Building2, 
  Plus, 
  Edit, 
  Trash2, 
  Check, 
  X, 
  ExternalLink, 
  Landmark, 
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { Company, BankAccount, Transaction, RegimeTributario } from '../types';
import { formatCNPJ, validateCNPJ, formatBRL } from '../utils/formatters';

interface CompaniesViewProps {
  companies: Company[];
  transactions: Transaction[];
  bankAccounts: BankAccount[];
  selectedCompanyId: string;
  onSelectCompany: (id: string) => void;
  onSaveCompany: (company: Omit<Company, 'id' | 'criadoEm'> & { id?: string }) => void;
  onDeleteCompany: (company: Company) => void;
  onSaveAccount: (account: Omit<BankAccount, 'id'> & { id?: string }) => void;
  onDeleteAccount: (account: BankAccount) => void;
}

export const CompaniesView: React.FC<CompaniesViewProps> = ({
  companies,
  transactions,
  bankAccounts,
  selectedCompanyId,
  onSelectCompany,
  onSaveCompany,
  onDeleteCompany,
  onSaveAccount,
  onDeleteAccount,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  // Form state
  const [cnpj, setCnpj] = useState('');
  const [razaoSocial, setRazaoSocial] = useState('');
  const [nomeFantasia, setNomeFantasia] = useState('');
  const [regimeTributario, setRegimeTributario] = useState<RegimeTributario>('Simples Nacional');
  const [segmento, setSegmento] = useState('Serviços e Planos');
  const [inscricaoEstadual, setInscricaoEstadual] = useState('');
  const [inscricaoMunicipal, setInscricaoMunicipal] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [corTema, setCorTema] = useState('#059669');
  const [saldoInicial, setSaldoInicial] = useState('0');

  // Account modal
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [accountCompanyId, setAccountCompanyId] = useState('');
  const [nomeBanco, setNomeBanco] = useState('');
  const [tipoConta, setTipoConta] = useState<any>('CORRENTE');
  const [agencia, setAgencia] = useState('');
  const [numeroConta, setNumeroConta] = useState('');
  const [accountSaldoInicial, setAccountSaldoInicial] = useState('0');

  const handleOpenNew = () => {
    setEditingCompany(null);
    setCnpj('');
    setRazaoSocial('');
    setNomeFantasia('');
    setRegimeTributario('Simples Nacional');
    setSegmento('Planos e Serviços Funerários');
    setInscricaoEstadual('ISENTO');
    setInscricaoMunicipal('');
    setTelefone('');
    setEmail('');
    setCorTema('#059669');
    setSaldoInicial('0');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (comp: Company) => {
    setEditingCompany(comp);
    setCnpj(comp.cnpj);
    setRazaoSocial(comp.razaoSocial);
    setNomeFantasia(comp.nomeFantasia);
    setRegimeTributario(comp.regimeTributario);
    setSegmento(comp.segmento);
    setInscricaoEstadual(comp.inscricaoEstadual || '');
    setInscricaoMunicipal(comp.inscricaoMunicipal || '');
    setTelefone(comp.telefone || '');
    setEmail(comp.email || '');
    setCorTema(comp.corTema);
    setSaldoInicial((comp.saldoInicial || 0).toString());
    setIsModalOpen(true);
  };

  const handleCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCNPJ(e.target.value);
    setCnpj(formatted);
  };

  const isCnpjValid = cnpj.length === 18 && validateCNPJ(cnpj);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isCnpjValid) {
      alert('Por favor, informe um CNPJ válido com 14 dígitos e dígitos verificadores corretos.');
      return;
    }

    if (!razaoSocial.trim() || !nomeFantasia.trim()) {
      alert('Informe a Razão Social e o Nome Fantasia da empresa.');
      return;
    }

    onSaveCompany({
      ...(editingCompany ? { id: editingCompany.id } : {}),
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
      saldoInicial: parseFloat(saldoInicial.replace(',', '.')) || 0,
    });

    setIsModalOpen(false);
  };

  const handleOpenAddAccount = (comp: Company) => {
    setAccountCompanyId(comp.id);
    setNomeBanco('');
    setTipoConta('CORRENTE');
    setAgencia('');
    setNumeroConta('');
    setAccountSaldoInicial('0');
    setIsAccountModalOpen(true);
  };

  const handleSubmitAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeBanco.trim()) {
      alert('Informe a identificação da conta bancária ou banco.');
      return;
    }

    onSaveAccount({
      empresaId: accountCompanyId,
      nomeBanco: nomeBanco.trim(),
      tipoConta,
      agencia: agencia.trim() || undefined,
      numeroConta: numeroConta.trim() || undefined,
      saldoInicial: parseFloat(accountSaldoInicial.replace(',', '.')) || 0,
    });

    setIsAccountModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Gestão de Empresas & Ambientes CNPJ
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Cadastre e administre múltiplos CNPJs com controle contábil e bancário individualizado
          </p>
        </div>

        <button
          onClick={handleOpenNew}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-3.5 h-3.5 text-amber-300" />
          <span>Cadastrar Nova Empresa (CNPJ)</span>
        </button>
      </div>

      {/* Companies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((comp) => {
          const compTx = transactions.filter((t) => t.empresaId === comp.id && t.status !== 'CANCELADO');
          const recTotal = compTx.filter((t) => t.tipo === 'RECEITA').reduce((a, b) => a + b.valor, 0);
          const despTotal = compTx.filter((t) => t.tipo === 'DESPESA').reduce((a, b) => a + b.valor, 0);
          const accounts = bankAccounts.filter((a) => a.empresaId === comp.id);
          const isCurrentActive = selectedCompanyId === comp.id;

          return (
            <div
              key={comp.id}
              className={`bg-white dark:bg-slate-900 border rounded-xl p-5 space-y-4 transition-all shadow-xs ${
                isCurrentActive
                  ? 'border-blue-500 ring-2 ring-blue-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              {/* Top lockup */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-4 h-4 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: comp.corTema }}
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {comp.nomeFantasia}
                    </h3>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      {comp.cnpj}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(comp)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Editar dados cadastrais"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  {companies.length > 1 && (
                    <button
                      onClick={() => onDeleteCompany(comp)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                      title="Excluir empresa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Company Details */}
              <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="truncate">
                  <span className="text-slate-400 font-medium">Razão Social:</span> {comp.razaoSocial}
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Regime:</span> {comp.regimeTributario}
                </div>
                <div>
                  <span className="text-slate-400 font-medium">Segmento:</span> {comp.segmento}
                </div>
                {comp.telefone && (
                  <div>
                    <span className="text-slate-400 font-medium">Contato:</span> {comp.telefone}
                  </div>
                )}
              </div>

              {/* Financial Snapshot */}
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-xs">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-400 block">Receitas Ativas</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {formatBRL(recTotal)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-semibold text-slate-400 block">Despesas Ativas</span>
                  <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                    {formatBRL(despTotal)}
                  </span>
                </div>
              </div>

              {/* Contas Bancárias Associadas */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Contas Bancárias ({accounts.length})
                  </span>
                  <button
                    onClick={() => handleOpenAddAccount(comp)}
                    className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    + Adicionar Conta
                  </button>
                </div>
                {accounts.length > 0 ? (
                  <div className="space-y-1">
                    {accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between text-[11px] p-1.5 bg-slate-50 dark:bg-slate-800/80 rounded border border-slate-200/60 dark:border-slate-700/60"
                      >
                        <span className="truncate max-w-[170px] text-slate-700 dark:text-slate-200">
                          {acc.nomeBanco}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-500">{formatBRL(acc.saldoInicial)}</span>
                          <button
                            onClick={() => onDeleteAccount(acc)}
                            className="text-slate-400 hover:text-rose-600 p-0.5"
                            title="Remover conta"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">Nenhuma conta bancária cadastrada.</p>
                )}
              </div>

              {/* Action Button: Entrar no Ambiente */}
              <div className="pt-2">
                <button
                  onClick={() => onSelectCompany(comp.id)}
                  className={`w-full py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 ${
                    isCurrentActive
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-default'
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                  }`}
                >
                  {isCurrentActive ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-blue-600" />
                      <span>Ambiente Ativo Atualmente</span>
                    </>
                  ) : (
                    <span>Alternar para esta Empresa</span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Cadastro / Edição de Empresa */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-lg w-full p-6 my-8 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {editingCompany ? 'Editar Dados da Empresa' : 'Cadastrar Nova Empresa (CNPJ)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Crie um ambiente exclusivo para este CNPJ
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* CNPJ with validation indicator */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    CNPJ (14 dígitos) *
                  </label>
                  {cnpj && (
                    <span className={`text-[11px] font-semibold flex items-center gap-1 ${
                      isCnpjValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {isCnpjValid ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>CNPJ Válido</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Dígitos Inválidos</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="00.000.000/0001-00"
                  value={cnpj}
                  onChange={handleCnpjChange}
                  className="w-full text-sm font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Razão Social e Nome Fantasia */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Razão Social Oficial *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Pax São Matheus Serviços Médicos Ltda"
                    value={razaoSocial}
                    onChange={(e) => setRazaoSocial(e.target.value)}
                    className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Nome Fantasia (Exibição) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Pax São Matheus - Matriz"
                    value={nomeFantasia}
                    onChange={(e) => setNomeFantasia(e.target.value)}
                    className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Regime Tributário e Segmento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Regime Tributário
                  </label>
                  <select
                    value={regimeTributario}
                    onChange={(e) => setRegimeTributario(e.target.value as RegimeTributario)}
                    className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Simples Nacional">Simples Nacional</option>
                    <option value="Lucro Presumido">Lucro Presumido</option>
                    <option value="Lucro Real">Lucro Real</option>
                    <option value="MEI">MEI (Microempreendedor)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Ramo / Segmento
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Planos de Saúde, Odonto, Cremação"
                    value={segmento}
                    onChange={(e) => setSegmento(e.target.value)}
                    className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Inscrições e Contato */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Inscrição Municipal / Estadual
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 123456-7"
                    value={inscricaoMunicipal}
                    onChange={(e) => setInscricaoMunicipal(e.target.value)}
                    className="w-full text-sm font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Telefone de Contato
                  </label>
                  <input
                    type="text"
                    placeholder="(27) 3763-0000"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    className="w-full text-sm font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Cor Tema */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Cor de Identificação no Sistema
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={corTema}
                    onChange={(e) => setCorTema(e.target.value)}
                    className="w-10 h-10 p-0 rounded border border-slate-300 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-slate-600 dark:text-slate-400">{corTema}</span>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4 text-amber-300" />
                  <span>{editingCompany ? 'Salvar Alterações' : 'Cadastrar Empresa'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Adicionar Conta Bancária */}
      {isAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Adicionar Conta Bancária / Caixa
              </h3>
              <button
                onClick={() => setIsAccountModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nome do Banco ou Identificação *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Banco do Brasil - CC Principal, Sicoob, Caixa Físico"
                  value={nomeBanco}
                  onChange={(e) => setNomeBanco(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tipo de Conta
                  </label>
                  <select
                    value={tipoConta}
                    onChange={(e) => setTipoConta(e.target.value)}
                    className="w-full text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="CORRENTE">Conta Corrente</option>
                    <option value="POUPANCA">Poupança</option>
                    <option value="INVESTIMENTO">Aplicação / Investimento</option>
                    <option value="CAIXA_FISICO">Caixa Físico Interno</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Saldo Inicial (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0,00"
                    value={accountSaldoInicial}
                    onChange={(e) => setAccountSaldoInicial(e.target.value)}
                    className="w-full text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAccountModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  Salvar Conta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
