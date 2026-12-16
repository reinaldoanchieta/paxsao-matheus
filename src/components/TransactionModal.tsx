import React, { useState, useEffect } from 'react';
import { X, ArrowUpRight, ArrowDownLeft, Check, DollarSign } from 'lucide-react';
import { Transaction, Company, Category, BankAccount, TransactionType, TransactionStatus, PaymentMethod } from '../types';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transaction: Omit<Transaction, 'id' | 'criadoEm'> & { id?: string }) => void;
  companies: Company[];
  categories: Category[];
  bankAccounts: BankAccount[];
  initialData?: Transaction | null;
  defaultEmpresaId?: string;
  defaultTipo?: TransactionType;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  companies,
  categories,
  bankAccounts,
  initialData,
  defaultEmpresaId,
  defaultTipo = 'DESPESA',
}) => {
  const today = new Date().toISOString().slice(0, 10);

  const [tipo, setTipo] = useState<TransactionType>(defaultTipo);
  const [empresaId, setEmpresaId] = useState<string>('');
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [categoria, setCategoria] = useState('');
  const [centroDeCusto, setCentroDeCusto] = useState('Geral');
  const [dataVencimento, setDataVencimento] = useState(today);
  const [dataCompetencia, setDataCompetencia] = useState(today);
  const [status, setStatus] = useState<TransactionStatus>('PAGO');
  const [dataPagamento, setDataPagamento] = useState(today);
  const [formaPagamento, setFormaPagamento] = useState<PaymentMethod>('PIX');
  const [contaBancaria, setContaBancaria] = useState('');
  const [favorecidoCliente, setFavorecidoCliente] = useState('');
  const [numeroDocumento, setNumeroDocumento] = useState('');
  const [observacoes, setObservacoes] = useState('');

  useEffect(() => {
    if (initialData) {
      setTipo(initialData.tipo);
      setEmpresaId(initialData.empresaId);
      setDescricao(initialData.descricao);
      setValor(initialData.valor.toString());
      setCategoria(initialData.categoria);
      setCentroDeCusto(initialData.centroDeCusto);
      setDataVencimento(initialData.dataVencimento);
      setDataCompetencia(initialData.dataCompetencia);
      setStatus(initialData.status);
      setDataPagamento(initialData.dataPagamento || initialData.dataVencimento || today);
      setFormaPagamento(initialData.formaPagamento);
      setContaBancaria(initialData.contaBancaria);
      setFavorecidoCliente(initialData.favorecidoCliente);
      setNumeroDocumento(initialData.numeroDocumento || '');
      setObservacoes(initialData.observacoes || '');
    } else {
      setTipo(defaultTipo);
      const selectedId = defaultEmpresaId && defaultEmpresaId !== 'ALL' 
        ? defaultEmpresaId 
        : companies[0]?.id || '';
      setEmpresaId(selectedId);
      setDescricao('');
      setValor('');
      
      const companyCats = categories.filter(
        (c) => c.tipo === defaultTipo && (!c.empresaId || c.empresaId === selectedId)
      );
      const filteredCategories = companyCats.length > 0
        ? companyCats
        : categories.filter((c) => c.tipo === defaultTipo);
      setCategoria(filteredCategories[0]?.nome || '');
      setCentroDeCusto('Geral');
      setDataVencimento(today);
      setDataCompetencia(today);
      setStatus('PAGO');
      setDataPagamento(today);
      setFormaPagamento('PIX');
      
      const companyAccounts = bankAccounts.filter((a) => a.empresaId === selectedId);
      setContaBancaria(companyAccounts[0]?.nomeBanco || bankAccounts[0]?.nomeBanco || 'Caixa Principal');
      setFavorecidoCliente('');
      setNumeroDocumento('');
      setObservacoes('');
    }
  }, [initialData, isOpen, defaultEmpresaId, defaultTipo, companies, categories, bankAccounts]);

  const activeEmpresaId =
    initialData?.empresaId ||
    (defaultEmpresaId && defaultEmpresaId !== 'ALL' ? defaultEmpresaId : empresaId || companies[0]?.id || '');

  // Adjust categories when type changes
  const handleTypeChange = (newType: TransactionType) => {
    setTipo(newType);
    const companyCats = categories.filter(
      (c) => c.tipo === newType && (!c.empresaId || c.empresaId === activeEmpresaId)
    );
    const validCats = companyCats.length > 0
      ? companyCats
      : categories.filter((c) => c.tipo === newType);
    if (!validCats.some((c) => c.nome === categoria)) {
      setCategoria(validCats[0]?.nome || '');
    }
  };

  if (!isOpen) return null;

  const companyRelevant = categories.filter(
    (c) => c.tipo === tipo && (!c.empresaId || c.empresaId === activeEmpresaId)
  );
  const relevantCategories = companyRelevant.length > 0
    ? companyRelevant
    : categories.filter((c) => c.tipo === tipo);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numValor = parseFloat(valor.replace(',', '.'));
    if (isNaN(numValor) || numValor <= 0) {
      alert('Por favor, informe um valor financeiro válido maior que zero.');
      return;
    }

    const resolvedEmpresaId =
      initialData?.empresaId ||
      (defaultEmpresaId && defaultEmpresaId !== 'ALL' ? defaultEmpresaId : empresaId || companies[0]?.id || '');

    if (!resolvedEmpresaId) {
      alert('Por favor, cadastre ou selecione uma empresa no ambiente.');
      return;
    }

    const selectedCompany = companies.find((c) => c.id === resolvedEmpresaId);
    const cnpj = selectedCompany ? selectedCompany.cnpj : '';

    onSave({
      ...(initialData?.id ? { id: initialData.id } : {}),
      empresaId: resolvedEmpresaId,
      cnpj,
      tipo,
      descricao: descricao.trim() || categoria || (tipo === 'RECEITA' ? 'Receita Diversa' : 'Despesa Diversa'),
      categoria: categoria || (tipo === 'RECEITA' ? 'Receitas Gerais' : 'Despesas Gerais'),
      centroDeCusto: centroDeCusto.trim() || 'Principal',
      valor: numValor,
      dataVencimento: dataPagamento || dataVencimento,
      dataCompetencia: dataPagamento || dataCompetencia,
      dataPagamento: status === 'PAGO' ? dataPagamento : undefined,
      status,
      formaPagamento,
      contaBancaria: contaBancaria || 'Conta Padrão',
      favorecidoCliente: favorecidoCliente.trim(),
      numeroDocumento: numeroDocumento.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full max-h-[calc(100vh-2rem)] overflow-y-auto p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {initialData ? 'Editar Lançamento' : 'Novo Lançamento Financeiro'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Informe os dados da conta a pagar ou receber
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tipo Selector: Receita vs Despesa */}
          <div className="grid grid-cols-2 gap-3 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('RECEITA')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-md transition-all ${
                tipo === 'RECEITA'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Receita / Conta a Receber
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('DESPESA')}
              className={`flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-md transition-all ${
                tipo === 'DESPESA'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Despesa / Conta a Pagar
            </button>
          </div>

          {/* Categoria Contábil (Principal) e Valor */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Categoria Contábil *
              </label>
              <select
                required
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {relevantCategories.map((cat) => (
                  <option key={cat.id} value={cat.nome}>
                    {cat.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Valor (R$) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs font-mono text-slate-400">R$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="0,00"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  className="w-full text-sm font-mono tabular-nums bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Descrição do Lançamento (Opcional) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Descrição do Lançamento (Opcional)
            </label>
            <input
              type="text"
              placeholder="Ex: Mensalidade Plano Ouro, Aluguel Sede, DAS Simples"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Data de Pagamento */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Data de Pagamento *
            </label>
            <input
              type="date"
              required
              value={dataPagamento}
              onChange={(e) => {
                setDataPagamento(e.target.value);
                setDataVencimento(e.target.value);
                setDataCompetencia(e.target.value);
              }}
              className="w-full text-sm font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Pagamento */}
          <div className="grid grid-cols-1 gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-200 dark:border-slate-700/60">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Forma de Pagamento
              </label>
              <select
                value={formaPagamento}
                onChange={(e) => setFormaPagamento(e.target.value as PaymentMethod)}
                className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="PIX">PIX</option>
                <option value="BOLETO">Boleto Bancário</option>
                <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                <option value="CARTAO_DEBITO">Cartão de Débito</option>
                <option value="TED">Transferência (TED/DOC)</option>
                <option value="DINHEIRO">Dinheiro (Espécie)</option>
                <option value="OUTRO">Outro</option>
              </select>
            </div>
          </div>

          {/* Favorecido / Cliente e Documento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {tipo === 'RECEITA' ? 'Cliente / Pagador' : 'Favorecido / Fornecedor'}
              </label>
              <input
                type="text"
                placeholder={tipo === 'RECEITA' ? 'Nome do associado ou cliente' : 'Razão Social do fornecedor'}
                value={favorecidoCliente}
                onChange={(e) => setFavorecidoCliente(e.target.value)}
                className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                N° Documento (Nota Fiscal / Recibo)
              </label>
              <input
                type="text"
                placeholder="Ex: NF-e 18240, REC-094"
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Observações Adicionais
            </label>
            <input
              type="text"
              placeholder="Detalhes adicionais, chave PIX ou condições..."
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              className="w-full text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-xs font-semibold text-white rounded-lg transition-colors flex items-center gap-1.5 shadow-sm ${
                tipo === 'RECEITA' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              <Check className="w-4 h-4 text-amber-300" />
              {initialData ? 'Salvar Alterações' : 'Confirmar Lançamento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
