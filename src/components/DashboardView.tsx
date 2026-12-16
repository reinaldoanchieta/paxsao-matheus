import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  AlertCircle, 
  Clock, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Building2, 
  Check,
  Plus
} from 'lucide-react';
import { Company, Transaction, TransactionType } from '../types';
import { formatBRL, formatDateBR } from '../utils/formatters';

interface DashboardViewProps {
  companies: Company[];
  transactions: Transaction[];
  selectedCompanyId: string;
  onNewTransaction: (tipo?: TransactionType) => void;
  onPayTransaction: (id: string) => void;
  onSelectCompany: (id: string) => void;
  onViewTransactions: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  companies,
  transactions,
  selectedCompanyId,
  onNewTransaction,
  onPayTransaction,
  onSelectCompany,
  onViewTransactions,
}) => {
  // Filter by selected company
  const filteredTransactions = selectedCompanyId === 'ALL'
    ? transactions
    : transactions.filter((t) => t.empresaId === selectedCompanyId);

  const activeCompany = companies.find((c) => c.id === selectedCompanyId);

  // Financial aggregates
  const totalReceitas = filteredTransactions
    .filter((t) => t.tipo === 'RECEITA' && t.status !== 'CANCELADO')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalDespesas = filteredTransactions
    .filter((t) => t.tipo === 'DESPESA' && t.status !== 'CANCELADO')
    .reduce((acc, t) => acc + t.valor, 0);

  const saldoLiquido = totalReceitas - totalDespesas;

  const receitasRecebidas = filteredTransactions
    .filter((t) => t.tipo === 'RECEITA' && t.status === 'PAGO')
    .reduce((acc, t) => acc + t.valor, 0);

  const receitasPendentes = filteredTransactions
    .filter((t) => t.tipo === 'RECEITA' && t.status === 'PENDENTE')
    .reduce((acc, t) => acc + t.valor, 0);

  const despesasPagas = filteredTransactions
    .filter((t) => t.tipo === 'DESPESA' && t.status === 'PAGO')
    .reduce((acc, t) => acc + t.valor, 0);

  const despesasPendentes = filteredTransactions
    .filter((t) => t.tipo === 'DESPESA' && t.status === 'PENDENTE')
    .reduce((acc, t) => acc + t.valor, 0);

  // Atrasadas
  const todayStr = new Date().toISOString().slice(0, 10);
  const despesasAtrasadas = filteredTransactions.filter(
    (t) => t.tipo === 'DESPESA' && (t.status === 'ATRASADO' || (t.status === 'PENDENTE' && t.dataVencimento < todayStr))
  );

  const contasAVencer = filteredTransactions
    .filter((t) => t.status === 'PENDENTE')
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento))
    .slice(0, 6);

  // Top Despesas por Categoria
  const despesasPorCategoria: { [cat: string]: number } = {};
  filteredTransactions
    .filter((t) => t.tipo === 'DESPESA' && t.status !== 'CANCELADO')
    .forEach((t) => {
      despesasPorCategoria[t.categoria] = (despesasPorCategoria[t.categoria] || 0) + t.valor;
    });

  const topCategorias = Object.entries(despesasPorCategoria)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const maxCatValue = topCategorias[0]?.[1] || 1;

  return (
    <div className="space-y-6">
      {/* Context Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Visão Financeira</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {activeCompany ? activeCompany.nomeFantasia : 'Consolidado do Grupo'}
            </span>
            {activeCompany && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">CNPJ: {activeCompany.cnpj}</span>
              </>
            )}
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            Painel de Controle Financeiro
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNewTransaction('RECEITA')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 text-blue-600" />
            <span>+ Receita</span>
          </button>
          <button
            onClick={() => onNewTransaction('DESPESA')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+ Despesa</span>
          </button>
        </div>
      </div>

      {/* Alerta de Contas Atrasadas se houver */}
      {despesasAtrasadas.length > 0 && (
        <div className="p-4 bg-rose-50/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                Atenção: {despesasAtrasadas.length} conta(s) a pagar com vencimento ultrapassado
              </h4>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                Total pendente em atraso:{' '}
                <span className="font-mono font-semibold">
                  {formatBRL(despesasAtrasadas.reduce((acc, t) => acc + t.valor, 0))}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onViewTransactions}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors shrink-0"
          >
            Visualizar e Liquidar
          </button>
        </div>
      )}

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Total Receitas */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wider">Total Receitas</span>
            <div className="p-2 rounded-md bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatBRL(totalReceitas)}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Recebido: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{formatBRL(receitasRecebidas)}</span></span>
            <span>A receber: <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">{formatBRL(receitasPendentes)}</span></span>
          </div>
        </div>

        {/* Total Despesas */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wider">Total Despesas</span>
            <div className="p-2 rounded-md bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
            {formatBRL(totalDespesas)}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span>Pago: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{formatBRL(despesasPagas)}</span></span>
            <span>A pagar: <span className="font-mono font-semibold text-rose-600 dark:text-rose-400">{formatBRL(despesasPendentes)}</span></span>
          </div>
        </div>

        {/* Saldo Líquido Operacional */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold uppercase tracking-wider">Resultado Operacional</span>
            <div className={`p-2 rounded-md ${saldoLiquido >= 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'}`}>
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums ${saldoLiquido >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'}`}>
            {formatBRL(saldoLiquido)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span>Margem Líquida</span>
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {totalReceitas > 0 ? `${((saldoLiquido / totalReceitas) * 100).toFixed(1)}%` : '0.0%'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Próximos Vencimentos & Distribuição de Despesas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Contas a Vencer / A Receber Próximas (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Próximos Vencimentos & Contas Pendentes
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Controle cronológico de liquidação
              </p>
            </div>
            <button
              onClick={onViewTransactions}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Ver todas ({filteredTransactions.filter((t) => t.status === 'PENDENTE').length})
            </button>
          </div>

          {contasAVencer.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Nenhuma conta pendente para este filtro. Todas estão liquidadas!
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {contasAVencer.map((tx) => {
                const isOverdue = tx.dataVencimento < todayStr;
                const company = companies.find((c) => c.id === tx.empresaId);

                return (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            tx.tipo === 'RECEITA' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {tx.descricao}
                        </span>
                        {selectedCompanyId === 'ALL' && company && (
                          <span className="text-[11px] text-slate-400 truncate max-w-[120px]">
                            · {company.nomeFantasia}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                        <span>{tx.categoria}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-mono ${isOverdue ? 'text-rose-600 dark:text-rose-400 font-semibold' : ''}`}>
                          Vence: {formatDateBR(tx.dataVencimento)} {isOverdue ? '(Atrasada)' : ''}
                        </span>
                        {tx.favorecidoCliente && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[140px]">{tx.favorecidoCliente}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono font-bold tabular-nums ${
                          tx.tipo === 'RECEITA' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatBRL(tx.valor)}
                      </span>
                      <button
                        onClick={() => onPayTransaction(tx.id)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 rounded-lg transition-colors"
                        title={tx.tipo === 'RECEITA' ? 'Marcar como Recebido' : 'Marcar como Pago'}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Distribuição de Despesas por Categoria (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Maiores Despesas por Categoria
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Concentração de custos no período
            </p>
          </div>

          {topCategorias.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              Nenhuma despesa registrada no momento.
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {topCategorias.map(([catName, valor]) => {
                const percentage = totalDespesas > 0 ? ((valor / totalDespesas) * 100).toFixed(0) : '0';
                const barWidth = Math.round((valor / maxCatValue) * 100);

                return (
                  <div key={catName} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[180px]">
                        {catName}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-400 text-[11px]">{percentage}%</span>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                          {formatBRL(valor)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Visão de Empresas do Grupo (se consolidado) */}
      {selectedCompanyId === 'ALL' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Resumo por Empresa & CNPJ do Grupo
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Clique em uma empresa para entrar no seu ambiente dedicado
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {companies.map((comp) => {
              const compTx = transactions.filter((t) => t.empresaId === comp.id && t.status !== 'CANCELADO');
              const rec = compTx.filter((t) => t.tipo === 'RECEITA').reduce((a, b) => a + b.valor, 0);
              const desp = compTx.filter((t) => t.tipo === 'DESPESA').reduce((a, b) => a + b.valor, 0);
              const saldo = rec - desp;

              return (
                <div
                  key={comp.id}
                  onClick={() => onSelectCompany(comp.id)}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 bg-slate-50/50 dark:bg-slate-800/40 cursor-pointer transition-all space-y-3 group"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                        {comp.nomeFantasia}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {comp.cnpj}
                      </p>
                    </div>
                    <span className="text-[10px] text-slate-500 bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                      {comp.regimeTributario}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase">Receitas</span>
                      <div className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatBRL(rec)}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase">Despesas</span>
                      <div className="font-mono font-semibold text-rose-600 dark:text-rose-400">
                        {formatBRL(desp)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/60 dark:border-slate-700/60 font-semibold">
                    <span className="text-slate-500 text-[11px]">Resultado:</span>
                    <span className={`font-mono ${saldo >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>
                      {formatBRL(saldo)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
