import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  Plus, 
  Check, 
  Clock, 
  AlertCircle, 
  Edit, 
  Trash2, 
  Copy, 
  ArrowUpRight, 
  ArrowDownLeft,
  X
} from 'lucide-react';
import { Transaction, Company, Category, BankAccount, TransactionType, TransactionStatus } from '../types';
import { formatBRL, formatDateBR, downloadCSV } from '../utils/formatters';

interface TransactionsViewProps {
  companies: Company[];
  transactions: Transaction[];
  categories: Category[];
  bankAccounts: BankAccount[];
  selectedCompanyId: string;
  onNewTransaction: (tipo?: TransactionType) => void;
  onEditTransaction: (transaction: Transaction) => void;
  onDuplicateTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (transaction: Transaction) => void;
  onToggleStatus: (id: string) => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  companies,
  transactions,
  categories,
  bankAccounts,
  selectedCompanyId,
  onNewTransaction,
  onEditTransaction,
  onDuplicateTransaction,
  onDeleteTransaction,
  onToggleStatus,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const curMonthStr = todayStr.slice(0, 7);

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTipo, setFilterTipo] = useState<'ALL' | 'RECEITA' | 'DESPESA'>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | TransactionStatus>('ALL');
  const [filterPeriod, setFilterPeriod] = useState<'ALL' | 'MONTH' | 'LAST_MONTH' | 'YEAR'>('ALL');
  const [filterCategoria, setFilterCategoria] = useState<string>('ALL');
  const [sortField, setSortField] = useState<'dataVencimento' | 'valor' | 'descricao'>('dataVencimento');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  // Filtered dataset
  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      // 1. Empresa
      if (selectedCompanyId !== 'ALL' && tx.empresaId !== selectedCompanyId) {
        return false;
      }

      // 2. Tipo
      if (filterTipo !== 'ALL' && tx.tipo !== filterTipo) {
        return false;
      }

      // 3. Status
      if (filterStatus !== 'ALL') {
        if (filterStatus === 'ATRASADO') {
          const isOverdue = tx.status === 'PENDENTE' && tx.dataVencimento < todayStr;
          if (!isOverdue && tx.status !== 'ATRASADO') return false;
        } else if (tx.status !== filterStatus) {
          return false;
        }
      }

      // 4. Período (considerando data e mês do pagamento)
      const refDate = tx.dataPagamento || tx.dataVencimento;
      if (filterPeriod === 'MONTH') {
        if (!refDate.startsWith(curMonthStr)) return false;
      } else if (filterPeriod === 'YEAR') {
        const curYear = todayStr.slice(0, 4);
        if (!refDate.startsWith(curYear)) return false;
      }

      // 5. Categoria
      if (filterCategoria !== 'ALL' && tx.categoria !== filterCategoria) {
        return false;
      }

      // 6. Busca por texto
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchDesc = tx.descricao.toLowerCase().includes(query);
        const matchFav = tx.favorecidoCliente.toLowerCase().includes(query);
        const matchDoc = tx.numeroDocumento?.toLowerCase().includes(query);
        const matchCat = tx.categoria.toLowerCase().includes(query);
        if (!matchDesc && !matchFav && !matchDoc && !matchCat) return false;
      }

      return true;
    }).sort((a, b) => {
      let comparison = 0;
      if (sortField === 'dataVencimento') {
        const dateA = a.dataPagamento || a.dataVencimento;
        const dateB = b.dataPagamento || b.dataVencimento;
        comparison = dateA.localeCompare(dateB);
      } else if (sortField === 'valor') {
        comparison = a.valor - b.valor;
      } else if (sortField === 'descricao') {
        comparison = a.descricao.localeCompare(b.descricao);
      }
      return sortAsc ? comparison : -comparison;
    });
  }, [
    transactions,
    selectedCompanyId,
    filterTipo,
    filterStatus,
    filterPeriod,
    filterCategoria,
    searchTerm,
    sortField,
    sortAsc,
    todayStr,
    curMonthStr,
  ]);

  // Aggregate totals of filtered list
  const totalReceitas = filtered
    .filter((t) => t.tipo === 'RECEITA' && t.status !== 'CANCELADO')
    .reduce((sum, t) => sum + t.valor, 0);

  const totalDespesas = filtered
    .filter((t) => t.tipo === 'DESPESA' && t.status !== 'CANCELADO')
    .reduce((sum, t) => sum + t.valor, 0);

  const saldo = totalReceitas - totalDespesas;

  const handleExportCSV = () => {
    const rows: (string | number)[][] = [
      ['ID', 'Empresa', 'CNPJ', 'Tipo', 'Descrição', 'Categoria', 'Centro de Custo', 'Valor (R$)', 'Vencimento', 'Competência', 'Pagamento', 'Status', 'Forma Pagamento', 'Conta Bancária', 'Favorecido / Cliente', 'Doc'],
      ...filtered.map((t) => [
        t.id,
        companies.find((c) => c.id === t.empresaId)?.nomeFantasia || '',
        t.cnpj,
        t.tipo,
        t.descricao,
        t.categoria,
        t.centroDeCusto,
        t.valor,
        formatDateBR(t.dataVencimento),
        formatDateBR(t.dataCompetencia),
        t.dataPagamento ? formatDateBR(t.dataPagamento) : '-',
        t.status,
        t.formaPagamento,
        t.contaBancaria,
        t.favorecidoCliente,
        t.numeroDocumento || '',
      ]),
    ];
    downloadCSV(`lancamentos_financeiros_${selectedCompanyId}_${todayStr}`, rows);
  };

  return (
    <div className="space-y-4">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Lançamentos Financeiros (Contas a Pagar e Receber)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Gerenciamento detalhado de despesas operacionais e receitas por CNPJ
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>
          <button
            onClick={() => onNewTransaction('RECEITA')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-amber-300" />
            <span>Novo Lançamento</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por descrição, cliente, NF..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-8 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Tipo Filter: Todos / Receitas / Despesas */}
          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
            <button
              onClick={() => setFilterTipo('ALL')}
              className={`flex-1 py-1.5 text-center rounded-md transition-colors ${
                filterTipo === 'ALL'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setFilterTipo('RECEITA')}
              className={`flex-1 py-1.5 text-center rounded-md transition-colors ${
                filterTipo === 'RECEITA'
                  ? 'bg-blue-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Receitas
            </button>
            <button
              onClick={() => setFilterTipo('DESPESA')}
              className={`flex-1 py-1.5 text-center rounded-md transition-colors ${
                filterTipo === 'DESPESA'
                  ? 'bg-rose-600 text-white font-semibold shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Despesas
            </button>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Situação: Todas</option>
              <option value="PENDENTE">Pendentes</option>
              <option value="PAGO">Liquidadas / Pagas</option>
              <option value="ATRASADO">Vencidas / Em atraso</option>
              <option value="CANCELADO">Canceladas</option>
            </select>
          </div>

          {/* Período Filter */}
          <div>
            <select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value as any)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Período: Histórico Completo</option>
              <option value="MONTH">Vencimento: Este Mês</option>
              <option value="YEAR">Vencimento: Este Ano</option>
            </select>
          </div>
        </div>

        {/* Categoria Filter & Totals Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Categoria:</span>
            <select
              value={filterCategoria}
              onChange={(e) => setFilterCategoria(e.target.value)}
              className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">Todas as Categorias</option>
              {categories
                .filter((c) => selectedCompanyId === 'ALL' || !c.empresaId || c.empresaId === selectedCompanyId)
                .map((c) => (
                  <option key={c.id} value={c.nome}>
                    {c.nome} ({c.tipo === 'RECEITA' ? 'Rec' : 'Desp'})
                  </option>
                ))}
            </select>
          </div>

          {/* Quick Stats on filtered records */}
          <div className="flex items-center gap-4 text-xs">
            <span>
              <span className="text-slate-500">Registros:</span>{' '}
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{filtered.length}</span>
            </span>
            <span>
              <span className="text-slate-500">Receitas:</span>{' '}
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {formatBRL(totalReceitas)}
              </span>
            </span>
            <span>
              <span className="text-slate-500">Despesas:</span>{' '}
              <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                {formatBRL(totalDespesas)}
              </span>
            </span>
            <span>
              <span className="text-slate-500">Saldo:</span>{' '}
              <span className={`font-mono font-bold ${saldo >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>
                {formatBRL(saldo)}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Ledger Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 select-none">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Tipo</th>
                <th
                  onClick={() => {
                    if (sortField === 'dataVencimento') setSortAsc(!sortAsc);
                    else {
                      setSortField('dataVencimento');
                      setSortAsc(false);
                    }
                  }}
                  className="py-3 px-4 cursor-pointer hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                >
                  Vencimento {sortField === 'dataVencimento' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th
                  onClick={() => {
                    if (sortField === 'descricao') setSortAsc(!sortAsc);
                    else {
                      setSortField('descricao');
                      setSortAsc(true);
                    }
                  }}
                  className="py-3 px-4 cursor-pointer hover:text-slate-900 dark:hover:text-white"
                >
                  Descrição / Favorecido {sortField === 'descricao' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                {selectedCompanyId === 'ALL' && (
                  <th className="py-3 px-4 whitespace-nowrap">Empresa / CNPJ</th>
                )}
                <th className="py-3 px-4 whitespace-nowrap">Categoria / Centro de Custo</th>
                <th className="py-3 px-4 whitespace-nowrap">Pagamento</th>
                <th
                  onClick={() => {
                    if (sortField === 'valor') setSortAsc(!sortAsc);
                    else {
                      setSortField('valor');
                      setSortAsc(false);
                    }
                  }}
                  className="py-3 px-4 text-right cursor-pointer hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
                >
                  Valor (R$) {sortField === 'valor' ? (sortAsc ? '▲' : '▼') : ''}
                </th>
                <th className="py-3 px-4 text-center whitespace-nowrap">Situação</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={selectedCompanyId === 'ALL' ? 9 : 8} className="py-12 text-center text-slate-400">
                    Nenhum lançamento financeiro encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const company = companies.find((c) => c.id === tx.empresaId);
                  const isOverdue = tx.status === 'PENDENTE' && tx.dataVencimento < todayStr;

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group"
                    >
                      {/* Tipo Icon */}
                      <td className="py-3 px-4 text-center">
                        {tx.tipo === 'RECEITA' ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto" title="Receita">
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto" title="Despesa">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </td>

                      {/* Data de Pagamento */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono">
                        <div className={`font-semibold ${isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-slate-800 dark:text-slate-200'}`}>
                          {formatDateBR(tx.dataPagamento || tx.dataVencimento)}
                        </div>
                        {isOverdue && (
                          <span className="text-[10px] text-rose-500 font-sans block">Vencido</span>
                        )}
                      </td>

                      {/* Descrição & Favorecido */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white max-w-xs truncate">
                          {tx.descricao}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                          {tx.favorecidoCliente ? (
                            <span className="truncate max-w-[180px]">{tx.favorecidoCliente}</span>
                          ) : (
                            <span>Sem favorecido</span>
                          )}
                          {tx.numeroDocumento && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-[10px]">{tx.numeroDocumento}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Empresa (se consolidado) */}
                      {selectedCompanyId === 'ALL' && (
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                            {company?.nomeFantasia || 'Empresa Desconhecida'}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {tx.cnpj}
                          </div>
                        </td>
                      )}

                      {/* Categoria & Centro */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">
                          {tx.categoria}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {tx.centroDeCusto}
                        </div>
                      </td>

                      {/* Pagamento & Conta */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-slate-800 dark:text-slate-200">
                          {tx.formaPagamento}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[120px]">
                          {tx.contaBancaria}
                        </div>
                      </td>

                      {/* Valor */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-mono font-bold tabular-nums text-sm ${
                            tx.tipo === 'RECEITA' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {formatBRL(tx.valor)}
                        </span>
                      </td>

                      {/* Situação / Toggle Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          onClick={() => onToggleStatus(tx.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            tx.status === 'PAGO'
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 hover:bg-blue-100'
                              : isOverdue
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 hover:bg-rose-100'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 hover:bg-amber-100'
                          }`}
                          title="Clique para alternar entre Pendente e Pago"
                        >
                          {tx.status === 'PAGO' ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{tx.tipo === 'RECEITA' ? 'Recebido' : 'Pago'}</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3" />
                              <span>{isOverdue ? 'Atrasado' : 'Pendente'}</span>
                            </>
                          )}
                        </button>
                      </td>

                      {/* Ações */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onDuplicateTransaction(tx)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Duplicar Lançamento"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onEditTransaction(tx)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Editar"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteTransaction(tx)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                            title="Excluir Lançamento"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
