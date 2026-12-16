import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Printer, 
  Download, 
  Building2, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  PieChart, 
  Layers,
  FileDown
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Company, Transaction, Category } from '../types';
import { formatBRL, formatDateBR, downloadCSV } from '../utils/formatters';

interface ReportsViewProps {
  companies: Company[];
  transactions: Transaction[];
  categories: Category[];
  selectedCompanyId: string;
  onSelectCompany: (id: string) => void;
}

export type ReportType = 'DRE' | 'CASH_FLOW' | 'AGING' | 'MULTI_CNPJ_COMPARISON';

export const ReportsView: React.FC<ReportsViewProps> = ({
  companies,
  transactions,
  categories,
  selectedCompanyId,
  onSelectCompany,
}) => {
  const [reportType, setReportType] = useState<ReportType>('DRE');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('THIS_MONTH');

  const today = new Date();
  const curYear = today.getFullYear();
  const curMonth = String(today.getMonth() + 1).padStart(2, '0');
  const lastMonth = String(today.getMonth() === 0 ? 12 : today.getMonth()).padStart(2, '0');
  const lastMonthYear = today.getMonth() === 0 ? curYear - 1 : curYear;

  // Filter transactions by period
  const periodTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (tx.status === 'CANCELADO') return false;

      const dateToUse = tx.dataPagamento || tx.dataVencimento || tx.dataCompetencia;

      if (selectedPeriod === 'THIS_MONTH') {
        return dateToUse.startsWith(`${curYear}-${curMonth}`);
      } else if (selectedPeriod === 'LAST_MONTH') {
        return dateToUse.startsWith(`${lastMonthYear}-${lastMonth}`);
      } else if (selectedPeriod === 'THIS_YEAR') {
        return dateToUse.startsWith(`${curYear}`);
      }
      return true; // ALL
    });
  }, [transactions, selectedPeriod, curYear, curMonth, lastMonth, lastMonthYear]);

  // Target company or consolidated
  const currentCompany = companies.find((c) => c.id === selectedCompanyId);

  // Group transactions for DRE
  const dreData = useMemo(() => {
    const list = selectedCompanyId === 'ALL'
      ? periodTransactions
      : periodTransactions.filter((t) => t.empresaId === selectedCompanyId);

    // Groups
    let receitaBruta = 0;
    const receitaBrutaItems: { [cat: string]: number } = {};

    let deducoes = 0;
    const deducoesItems: { [cat: string]: number } = {};

    let custosOperacionais = 0;
    const custosItems: { [cat: string]: number } = {};

    let despesasPessoal = 0;
    const pessoalItems: { [cat: string]: number } = {};

    let despesasAdmin = 0;
    const adminItems: { [cat: string]: number } = {};

    let despesasComerciais = 0;
    const comercialItems: { [cat: string]: number } = {};

    let despesasFinanceiras = 0;
    const financeirasItems: { [cat: string]: number } = {};

    let outrasReceitas = 0;
    const outrasItems: { [cat: string]: number } = {};

    list.forEach((tx) => {
      const catDef = categories.find((c) => c.nome === tx.categoria);
      const grupo = catDef?.grupoDRE || (tx.tipo === 'RECEITA' ? 'RECEITA_BRUTA' : 'DESPESA_ADMINISTRATIVA');

      if (tx.tipo === 'RECEITA') {
        if (grupo === 'OUTRAS') {
          outrasReceitas += tx.valor;
          outrasItems[tx.categoria] = (outrasItems[tx.categoria] || 0) + tx.valor;
        } else {
          receitaBruta += tx.valor;
          receitaBrutaItems[tx.categoria] = (receitaBrutaItems[tx.categoria] || 0) + tx.valor;
        }
      } else {
        // Despesa
        if (grupo === 'DEDUCAO_RECEITA') {
          deducoes += tx.valor;
          deducoesItems[tx.categoria] = (deducoesItems[tx.categoria] || 0) + tx.valor;
        } else if (grupo === 'CUSTO_OPERACIONAL') {
          custosOperacionais += tx.valor;
          custosItems[tx.categoria] = (custosItems[tx.categoria] || 0) + tx.valor;
        } else if (grupo === 'DESPESA_PESSOAL') {
          despesasPessoal += tx.valor;
          pessoalItems[tx.categoria] = (pessoalItems[tx.categoria] || 0) + tx.valor;
        } else if (grupo === 'DESPESA_COMERCIAL') {
          despesasComerciais += tx.valor;
          comercialItems[tx.categoria] = (comercialItems[tx.categoria] || 0) + tx.valor;
        } else if (grupo === 'DESPESA_FINANCEIRA') {
          despesasFinanceiras += tx.valor;
          financeirasItems[tx.categoria] = (financeirasItems[tx.categoria] || 0) + tx.valor;
        } else {
          despesasAdmin += tx.valor;
          adminItems[tx.categoria] = (adminItems[tx.categoria] || 0) + tx.valor;
        }
      }
    });

    const receitaLiquida = receitaBruta - deducoes;
    const lucroBruto = receitaLiquida - custosOperacionais;
    const totalDespesasOperacionais = despesasPessoal + despesasAdmin + despesasComerciais + despesasFinanceiras;
    const resultadoOperacional = lucroBruto - totalDespesasOperacionais;
    const resultadoLiquido = resultadoOperacional + outrasReceitas;
    const margemLiquida = receitaBruta > 0 ? (resultadoLiquido / receitaBruta) * 100 : 0;
    const margemBruta = receitaLiquida > 0 ? (lucroBruto / receitaLiquida) * 100 : 0;

    return {
      receitaBruta,
      receitaBrutaItems,
      deducoes,
      deducoesItems,
      receitaLiquida,
      custosOperacionais,
      custosItems,
      lucroBruto,
      margemBruta,
      despesasPessoal,
      pessoalItems,
      despesasAdmin,
      adminItems,
      despesasComerciais,
      comercialItems,
      despesasFinanceiras,
      financeirasItems,
      totalDespesasOperacionais,
      resultadoOperacional,
      outrasReceitas,
      outrasItems,
      resultadoLiquido,
      margemLiquida,
      totalTransacoes: list.length,
    };
  }, [periodTransactions, selectedCompanyId, categories]);

  // Aging list data (Contas por Vencimento)
  const agingData = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const list = selectedCompanyId === 'ALL'
      ? transactions.filter((t) => t.status === 'PENDENTE')
      : transactions.filter((t) => t.empresaId === selectedCompanyId && t.status === 'PENDENTE');

    const result = {
      receber: {
        vencidas: 0,
        ate15dias: 0,
        de16a30dias: 0,
        mais30dias: 0,
        total: 0,
      },
      pagar: {
        vencidas: 0,
        ate15dias: 0,
        de16a30dias: 0,
        mais30dias: 0,
        total: 0,
      },
    };

    list.forEach((tx) => {
      const diffTime = new Date(tx.dataVencimento).getTime() - new Date(todayStr).getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      const target = tx.tipo === 'RECEITA' ? result.receber : result.pagar;

      target.total += tx.valor;
      if (diffDays < 0) {
        target.vencidas += tx.valor;
      } else if (diffDays <= 15) {
        target.ate15dias += tx.valor;
      } else if (diffDays <= 30) {
        target.de16a30dias += tx.valor;
      } else {
        target.mais30dias += tx.valor;
      }
    });

    return result;
  }, [transactions, selectedCompanyId]);

  // Multi-CNPJ Comparison Data
  const comparisonData = useMemo(() => {
    return companies.map((comp) => {
      const compTx = periodTransactions.filter((t) => t.empresaId === comp.id);
      const rec = compTx.filter((t) => t.tipo === 'RECEITA').reduce((s, t) => s + t.valor, 0);
      const desp = compTx.filter((t) => t.tipo === 'DESPESA').reduce((s, t) => s + t.valor, 0);
      const saldo = rec - desp;
      const margem = rec > 0 ? (saldo / rec) * 100 : 0;
      return {
        company: comp,
        receitas: rec,
        despesas: desp,
        saldo,
        margem,
        transacoesCount: compTx.length,
      };
    });
  }, [companies, periodTransactions]);

  const handlePrint = () => {
    window.print();
  };

  const handleGeneratePDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFillColor(30, 58, 138);
    doc.rect(0, 0, pageWidth, 30, 'F');

    doc.setTextColor(253, 224, 71);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('DEMONSTRATIVO DE RESULTADO DO EXERCÍCIO (DRE)', 14, 11);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text(
      currentCompany ? currentCompany.nomeFantasia : 'Consolidado do Grupo (Todas as Empresas)',
      14,
      19
    );
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.text(
      currentCompany ? `CNPJ: ${currentCompany.cnpj}` : 'Todos os CNPJs',
      14,
      25
    );
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, pageWidth - 14, 25, { align: 'right' });

    const bodyRows: any[] = [
      [{ content: '(+) RECEITA BRUTA OPERACIONAL', styles: { fontStyle: 'bold', fillColor: [239, 246, 255] } }, { content: formatBRL(dreData.receitaBruta), styles: { fontStyle: 'bold', halign: 'right', fillColor: [239, 246, 255] } }, { content: '100,0%', styles: { halign: 'right', fillColor: [239, 246, 255] } }],
      ...Object.entries(dreData.receitaBrutaItems).map(([cat, val]) => [
        `   · ${cat}`,
        formatBRL(val),
        `${((val / (dreData.receitaBruta || 1)) * 100).toFixed(1)}%`,
      ]),
      [{ content: '(-) DEDUÇÕES E IMPOSTOS S/ RECEITA', styles: { fontStyle: 'bold' } }, formatBRL(-dreData.deducoes), `${((-dreData.deducoes / (dreData.receitaBruta || 1)) * 100).toFixed(1)}%`],
      [{ content: '(=) RECEITA OPERACIONAL LÍQUIDA', styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } }, { content: formatBRL(dreData.receitaLiquida), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } }, { content: `${((dreData.receitaLiquida / (dreData.receitaBruta || 1)) * 100).toFixed(1)}%`, styles: { halign: 'right', fillColor: [241, 245, 249] } }],
      [{ content: '(-) CUSTOS OPERACIONAIS E INSUMOS', styles: { fontStyle: 'bold' } }, formatBRL(-dreData.custosOperacionais), ''],
      [{ content: '(=) LUCRO BRUTO', styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } }, { content: formatBRL(dreData.lucroBruto), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } }, { content: `${dreData.margemBruta.toFixed(1)}%`, styles: { halign: 'right', fillColor: [241, 245, 249] } }],
      [{ content: '(-) DESPESAS OPERACIONAIS', styles: { fontStyle: 'bold' } }, formatBRL(-dreData.totalDespesasOperacionais), ''],
      ['   · Despesas com Pessoal', formatBRL(-dreData.despesasPessoal), ''],
      ['   · Despesas Administrativas', formatBRL(-dreData.despesasAdmin), ''],
      ['   · Despesas Comerciais e Marketing', formatBRL(-dreData.despesasComerciais), ''],
      ['   · Despesas Financeiras e Tarifas', formatBRL(-dreData.despesasFinanceiras), ''],
      [{ content: '(=) RESULTADO OPERACIONAL (EBITDA)', styles: { fontStyle: 'bold', fillColor: [241, 245, 249] } }, { content: formatBRL(dreData.resultadoOperacional), styles: { fontStyle: 'bold', halign: 'right', fillColor: [241, 245, 249] } }, ''],
      ['(+/-) OUTRAS RECEITAS / DESPESAS', formatBRL(dreData.outrasReceitas), ''],
      [{ content: '(=) RESULTADO LÍQUIDO DO EXERCÍCIO', styles: { fontStyle: 'bold', fillColor: [30, 58, 138], textColor: [255, 255, 255] } }, { content: formatBRL(dreData.resultadoLiquido), styles: { fontStyle: 'bold', halign: 'right', fillColor: [30, 58, 138], textColor: [253, 224, 71] } }, { content: `${dreData.margemLiquida.toFixed(1)}%`, styles: { fontStyle: 'bold', halign: 'right', fillColor: [30, 58, 138], textColor: [255, 255, 255] } }],
    ];

    autoTable(doc, {
      startY: 36,
      head: [['Linha Contábil (DRE)', 'Valor (R$)', '% Rec. Bruta']],
      body: bodyRows,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 'auto' },
        1: { cellWidth: 42, halign: 'right' },
        2: { cellWidth: 28, halign: 'right' },
      },
    });

    const safeName = currentCompany ? currentCompany.cnpj.replace(/\D/g, '') : 'Consolidado';
    doc.save(`DRE_${safeName}_${selectedPeriod}.pdf`);
  };

  const handleExportDRECSV = () => {
    const rows: (string | number)[][] = [
      ['DEMONSTRATIVO DO RESULTADO DO EXERCÍCIO (DRE)'],
      ['Empresa:', currentCompany ? currentCompany.razaoSocial : 'Consolidado do Grupo'],
      ['CNPJ:', currentCompany ? currentCompany.cnpj : 'Todos os CNPJs'],
      ['Período:', selectedPeriod],
      ['Data de Emissão:', new Date().toLocaleString('pt-BR')],
      [''],
      ['Linha Contábil', 'Valor (R$)', '% Receita Bruta'],
      ['(+) RECEITA BRUTA OPERACIONAL', dreData.receitaBruta, '100%'],
      ...Object.entries(dreData.receitaBrutaItems).map(([cat, val]) => [
        `  · ${cat}`,
        val,
        `${((val / (dreData.receitaBruta || 1)) * 100).toFixed(1)}%`,
      ]),
      ['(-) DEDUÇÕES E IMPOSTOS S/ RECEITA', -dreData.deducoes, `${((-dreData.deducoes / (dreData.receitaBruta || 1)) * 100).toFixed(1)}%`],
      ...Object.entries(dreData.deducoesItems).map(([cat, val]) => [
        `  · ${cat}`,
        -val,
        '',
      ]),
      ['(=) RECEITA OPERACIONAL LÍQUIDA', dreData.receitaLiquida, `${((dreData.receitaLiquida / (dreData.receitaBruta || 1)) * 100).toFixed(1)}%`],
      ['(-) CUSTOS OPERACIONAIS E INSUMOS', -dreData.custosOperacionais, ''],
      ...Object.entries(dreData.custosItems).map(([cat, val]) => [
        `  · ${cat}`,
        -val,
        '',
      ]),
      ['(=) LUCRO BRUTO', dreData.lucroBruto, `${dreData.margemBruta.toFixed(1)}%`],
      ['(-) DESPESAS OPERACIONAIS', -dreData.totalDespesasOperacionais, ''],
      ['  · Despesas com Pessoal', -dreData.despesasPessoal, ''],
      ['  · Despesas Administrativas', -dreData.despesasAdmin, ''],
      ['  · Despesas Comerciais e Marketing', -dreData.despesasComerciais, ''],
      ['  · Despesas Financeiras e Tarifas', -dreData.despesasFinanceiras, ''],
      ['(=) RESULTADO OPERACIONAL (EBITDA)', dreData.resultadoOperacional, ''],
      ['(+/-) OUTRAS RECEITAS / DESPESAS', dreData.outrasReceitas, ''],
      ['(=) RESULTADO LÍQUIDO DO EXERCÍCIO', dreData.resultadoLiquido, `${dreData.margemLiquida.toFixed(1)}%`],
    ];

    downloadCSV(
      `DRE_${currentCompany ? currentCompany.cnpj.replace(/\D/g, '') : 'Consolidado'}_${selectedPeriod}`,
      rows
    );
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls (Hidden on print) */}
      <div className="no-print space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Relatórios Financeiros por CNPJ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Demonstrativo de Resultados (DRE), Fluxo de Caixa, Aging e Comparativo Multi-Empresa
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={handleGeneratePDF}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-sm transition-colors"
            >
              <FileDown className="w-3.5 h-3.5 text-amber-300" />
              <span>Gerar PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportDRECSV}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-amber-300" />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {/* Filters and Report Selection Toolbar */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            
            {/* Tabs de Relatórios */}
            <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
              <button
                onClick={() => setReportType('DRE')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  reportType === 'DRE'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                DRE Contábil
              </button>
              <button
                onClick={() => setReportType('AGING')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  reportType === 'AGING'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Aging (Vencimentos)
              </button>
              <button
                onClick={() => setReportType('MULTI_CNPJ_COMPARISON')}
                className={`px-3 py-1.5 rounded-md transition-colors ${
                  reportType === 'MULTI_CNPJ_COMPARISON'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Comparativo CNPJs
              </button>
            </div>

            {/* Selectors: Empresa e Período */}
            <div className="flex items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Empresa:</span>
                <select
                  value={selectedCompanyId}
                  onChange={(e) => onSelectCompany(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  <option value="ALL">🏢 Visão Consolidada (Todas)</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nomeFantasia} ({c.cnpj})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-medium">Período:</span>
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-semibold text-slate-800 dark:text-slate-100 focus:outline-none"
                >
                  <option value="THIS_MONTH">Mês Atual ({curMonth}/{curYear})</option>
                  <option value="LAST_MONTH">Mês Anterior ({lastMonth}/{lastMonthYear})</option>
                  <option value="THIS_YEAR">Ano Atual ({curYear})</option>
                  <option value="ALL">Todo o Histórico</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Report Document Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6 shadow-xs print:border-none print:p-0 print:shadow-none">
        
        {/* Formal Report Header */}
        <div className="border-b-2 border-slate-900 dark:border-slate-100 pb-5 space-y-2">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold block">
                Relatório Contábil & Financeiro
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {reportType === 'DRE' && 'Demonstrativo do Resultado do Exercício (DRE)'}
                {reportType === 'AGING' && 'Aging List — Contas por Faixa de Vencimento'}
                {reportType === 'MULTI_CNPJ_COMPARISON' && 'Demonstrativo Comparativo Multi-Empresas (CNPJs)'}
              </h1>
            </div>
            <div className="text-right text-xs font-mono text-slate-500 dark:text-slate-400">
              <div>Emissão: {new Date().toLocaleDateString('pt-BR')} {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
              <div>Ambiente: {currentCompany ? 'Empresa Individual' : 'Grupo Consolidado'}</div>
            </div>
          </div>

          {/* Dados Cadastrais da Empresa Selecionada */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-2 text-slate-600 dark:text-slate-300">
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-100">Razão Social: </span>
              {currentCompany ? currentCompany.razaoSocial : 'Grupo Pax São Matheus (Empresas Integradas)'}
            </div>
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-100">CNPJ: </span>
              <span className="font-mono">{currentCompany ? currentCompany.cnpj : 'Múltiplos CNPJs'}</span>
            </div>
            <div>
              <span className="font-semibold text-slate-800 dark:text-slate-100">Regime Tributário: </span>
              {currentCompany ? currentCompany.regimeTributario : 'Simples Nacional / Lucro Presumido'}
            </div>
          </div>
        </div>

        {/* 1. DRE REPORT VIEW */}
        {reportType === 'DRE' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase text-[11px]">
                    <th className="py-2.5 text-left">Estrutura de Contas</th>
                    <th className="py-2.5 text-right font-mono">Valor (R$)</th>
                    <th className="py-2.5 text-right font-mono w-24">% Rec. Bruta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                  
                  {/* (+) RECEITA BRUTA */}
                  <tr className="bg-slate-50/60 dark:bg-slate-800/40 font-bold text-slate-900 dark:text-white">
                    <td className="py-2.5 font-sans flex items-center gap-2">
                      <span className="text-emerald-600">(+)</span>
                      <span>RECEITA BRUTA OPERACIONAL</span>
                    </td>
                    <td className="py-2.5 text-right text-emerald-600 dark:text-emerald-400">
                      {formatBRL(dreData.receitaBruta)}
                    </td>
                    <td className="py-2.5 text-right text-slate-500">100.0%</td>
                  </tr>

                  {/* Detalhe Receita Bruta */}
                  {Object.entries(dreData.receitaBrutaItems).map(([cat, val]) => (
                    <tr key={cat} className="text-slate-600 dark:text-slate-300">
                      <td className="py-1.5 pl-6 font-sans text-[11px]">· {cat}</td>
                      <td className="py-1.5 text-right">{formatBRL(val)}</td>
                      <td className="py-1.5 text-right text-slate-400 text-[11px]">
                        {dreData.receitaBruta > 0 ? `${((val / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                      </td>
                    </tr>
                  ))}

                  {/* (-) DEDUÇÕES E TRIBUTOS */}
                  <tr className="bg-slate-50/40 dark:bg-slate-800/20 font-semibold text-rose-700 dark:text-rose-400">
                    <td className="py-2 font-sans flex items-center gap-2">
                      <span>(-)</span>
                      <span>Deduções e Tributos sobre Receita (DAS / ISS / PIS / COFINS)</span>
                    </td>
                    <td className="py-2 text-right">
                      {formatBRL(-dreData.deducoes)}
                    </td>
                    <td className="py-2 text-right text-slate-400 text-[11px]">
                      {dreData.receitaBruta > 0 ? `${((-dreData.deducoes / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                    </td>
                  </tr>

                  {/* Detalhe Deduções */}
                  {Object.entries(dreData.deducoesItems).map(([cat, val]) => (
                    <tr key={cat} className="text-slate-500 dark:text-slate-400 text-[11px]">
                      <td className="py-1 pl-6 font-sans">· {cat}</td>
                      <td className="py-1 text-right text-rose-600">{formatBRL(-val)}</td>
                      <td className="py-1 text-right text-slate-400">
                        {dreData.receitaBruta > 0 ? `${((-val / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                      </td>
                    </tr>
                  ))}

                  {/* (=) RECEITA OPERACIONAL LÍQUIDA */}
                  <tr className="bg-slate-100/70 dark:bg-slate-800/80 font-bold text-slate-900 dark:text-white border-t border-b border-slate-300 dark:border-slate-700">
                    <td className="py-2.5 font-sans flex items-center gap-2">
                      <span>(=)</span>
                      <span>RECEITA OPERACIONAL LÍQUIDA</span>
                    </td>
                    <td className="py-2.5 text-right text-slate-900 dark:text-white">
                      {formatBRL(dreData.receitaLiquida)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {dreData.receitaBruta > 0 ? `${((dreData.receitaLiquida / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                    </td>
                  </tr>

                  {/* (-) CUSTOS OPERACIONAIS (CMV/CSP) */}
                  <tr className="text-rose-700 dark:text-rose-400 font-semibold">
                    <td className="py-2 font-sans flex items-center gap-2">
                      <span>(-)</span>
                      <span>Custos dos Serviços Prestados & Insumos Operacionais</span>
                    </td>
                    <td className="py-2 text-right">
                      {formatBRL(-dreData.custosOperacionais)}
                    </td>
                    <td className="py-2 text-right text-slate-400 text-[11px]">
                      {dreData.receitaBruta > 0 ? `${((-dreData.custosOperacionais / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                    </td>
                  </tr>

                  {/* Detalhe Custos */}
                  {Object.entries(dreData.custosItems).map(([cat, val]) => (
                    <tr key={cat} className="text-slate-500 text-[11px]">
                      <td className="py-1 pl-6 font-sans">· {cat}</td>
                      <td className="py-1 text-right text-rose-600">{formatBRL(-val)}</td>
                      <td className="py-1 text-right text-slate-400"></td>
                    </tr>
                  ))}

                  {/* (=) LUCRO BRUTO */}
                  <tr className="bg-slate-100/70 dark:bg-slate-800/80 font-bold text-slate-900 dark:text-white border-t border-b border-slate-300 dark:border-slate-700">
                    <td className="py-2.5 font-sans flex items-center gap-2">
                      <span>(=)</span>
                      <span>LUCRO BRUTO</span>
                    </td>
                    <td className="py-2.5 text-right text-slate-900 dark:text-white">
                      {formatBRL(dreData.lucroBruto)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {dreData.margemBruta.toFixed(1)}%
                    </td>
                  </tr>

                  {/* (-) DESPESAS OPERACIONAIS */}
                  <tr className="text-rose-700 dark:text-rose-400 font-semibold bg-rose-50/20">
                    <td className="py-2 font-sans flex items-center gap-2">
                      <span>(-)</span>
                      <span>DESPESAS OPERACIONAIS (SG&A)</span>
                    </td>
                    <td className="py-2 text-right">
                      {formatBRL(-dreData.totalDespesasOperacionais)}
                    </td>
                    <td className="py-2 text-right text-slate-400 text-[11px]">
                      {dreData.receitaBruta > 0 ? `${((-dreData.totalDespesasOperacionais / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                    </td>
                  </tr>

                  {/* Despesas Pessoal */}
                  <tr className="text-slate-600 dark:text-slate-300">
                    <td className="py-1.5 pl-6 font-sans">· Despesas com Pessoal & Pró-Labore</td>
                    <td className="py-1.5 text-right text-rose-600">{formatBRL(-dreData.despesasPessoal)}</td>
                    <td className="py-1.5 text-right text-slate-400"></td>
                  </tr>

                  {/* Despesas Administrativas */}
                  <tr className="text-slate-600 dark:text-slate-300">
                    <td className="py-1.5 pl-6 font-sans">· Despesas Administrativas (Sedes, Energia, TI)</td>
                    <td className="py-1.5 text-right text-rose-600">{formatBRL(-dreData.despesasAdmin)}</td>
                    <td className="py-1.5 text-right text-slate-400"></td>
                  </tr>

                  {/* Despesas Comerciais */}
                  <tr className="text-slate-600 dark:text-slate-300">
                    <td className="py-1.5 pl-6 font-sans">· Despesas Comerciais & Marketing</td>
                    <td className="py-1.5 text-right text-rose-600">{formatBRL(-dreData.despesasComerciais)}</td>
                    <td className="py-1.5 text-right text-slate-400"></td>
                  </tr>

                  {/* Despesas Financeiras */}
                  <tr className="text-slate-600 dark:text-slate-300">
                    <td className="py-1.5 pl-6 font-sans">· Despesas Financeiras & Tarifas</td>
                    <td className="py-1.5 text-right text-rose-600">{formatBRL(-dreData.despesasFinanceiras)}</td>
                    <td className="py-1.5 text-right text-slate-400"></td>
                  </tr>

                  {/* (=) RESULTADO OPERACIONAL (EBITDA) */}
                  <tr className="bg-slate-100/70 dark:bg-slate-800/80 font-bold text-slate-900 dark:text-white border-t border-b border-slate-300 dark:border-slate-700">
                    <td className="py-2.5 font-sans flex items-center gap-2">
                      <span>(=)</span>
                      <span>RESULTADO OPERACIONAL (EBITDA)</span>
                    </td>
                    <td className="py-2.5 text-right">
                      {formatBRL(dreData.resultadoOperacional)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {dreData.receitaBruta > 0 ? `${((dreData.resultadoOperacional / dreData.receitaBruta) * 100).toFixed(1)}%` : '0%'}
                    </td>
                  </tr>

                  {/* (+/-) OUTRAS RECEITAS */}
                  {dreData.outrasReceitas > 0 && (
                    <tr className="text-slate-600 dark:text-slate-300">
                      <td className="py-2 font-sans flex items-center gap-2">
                        <span className="text-emerald-600">(+)</span>
                        <span>Outras Receitas e Rendimentos Financeiros</span>
                      </td>
                      <td className="py-2 text-right text-emerald-600">{formatBRL(dreData.outrasReceitas)}</td>
                      <td className="py-2 text-right text-slate-400"></td>
                    </tr>
                  )}

                  {/* (=) RESULTADO LÍQUIDO DO EXERCÍCIO */}
                  <tr className={`border-t-2 border-b-2 font-bold text-sm ${
                    dreData.resultadoLiquido >= 0
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border-emerald-600'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border-rose-600'
                  }`}>
                    <td className="py-3 font-sans flex items-center gap-2">
                      <span>(=)</span>
                      <span>RESULTADO LÍQUIDO DO EXERCÍCIO (LUCRO / PREJUÍZO)</span>
                    </td>
                    <td className="py-3 text-right">
                      {formatBRL(dreData.resultadoLiquido)}
                    </td>
                    <td className="py-3 text-right">
                      {dreData.margemLiquida.toFixed(1)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* DRE Summary Footer */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <span className="text-slate-500 block">Eficiência Operacional:</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  Margem Bruta de {dreData.margemBruta.toFixed(1)}%
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <span className="text-slate-500 block">Margem Líquida Final:</span>
                <span className={`font-bold text-sm ${dreData.resultadoLiquido >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {dreData.margemLiquida.toFixed(1)}%
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                <span className="text-slate-500 block">Total de Lançamentos Computados:</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm font-mono">
                  {dreData.totalTransacoes} transações
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 2. AGING LIST (VENCIMENTOS) */}
        {reportType === 'AGING' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Contas a Pagar & Receber por Faixa de Vencimento
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Mapeamento de liquidez e aging list de títulos em aberto
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Contas a Receber */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    Contas a Receber (Aging)
                  </h4>
                  <span className="font-mono font-bold text-sm text-emerald-600">
                    {formatBRL(agingData.receber.total)}
                  </span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between p-2 bg-rose-50 dark:bg-rose-950/40 rounded-lg text-rose-700 dark:text-rose-300">
                    <span className="font-sans font-medium">Já Vencidas (Inadimplência)</span>
                    <span className="font-bold">{formatBRL(agingData.receber.vencidas)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                    <span className="font-sans font-medium">A Vencer em até 15 dias</span>
                    <span>{formatBRL(agingData.receber.ate15dias)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                    <span className="font-sans font-medium">A Vencer de 16 a 30 dias</span>
                    <span>{formatBRL(agingData.receber.de16a30dias)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                    <span className="font-sans font-medium">A Vencer acima de 30 dias</span>
                    <span>{formatBRL(agingData.receber.mais30dias)}</span>
                  </div>
                </div>
              </div>

              {/* Contas a Pagar */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h4 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider">
                    Contas a Pagar (Aging)
                  </h4>
                  <span className="font-mono font-bold text-sm text-rose-600">
                    {formatBRL(agingData.pagar.total)}
                  </span>
                </div>

                <div className="space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between p-2 bg-rose-50 dark:bg-rose-950/40 rounded-lg text-rose-700 dark:text-rose-300">
                    <span className="font-sans font-medium">Já Vencidas (Em atraso)</span>
                    <span className="font-bold">{formatBRL(agingData.pagar.vencidas)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                    <span className="font-sans font-medium">A Pagar em até 15 dias</span>
                    <span>{formatBRL(agingData.pagar.ate15dias)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                    <span className="font-sans font-medium">A Pagar de 16 a 30 dias</span>
                    <span>{formatBRL(agingData.pagar.de16a30dias)}</span>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-800 dark:text-slate-200">
                    <span className="font-sans font-medium">A Pagar acima de 30 dias</span>
                    <span>{formatBRL(agingData.pagar.mais30dias)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. MULTI-CNPJ COMPARISON */}
        {reportType === 'MULTI_CNPJ_COMPARISON' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Comparativo de Faturamento e Rentabilidade entre CNPJs
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Desempenho financeiro detalhado de cada empresa do grupo no período
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-semibold uppercase text-[11px]">
                    <th className="py-2.5 text-left">Empresa / Razão Social</th>
                    <th className="py-2.5 text-left">CNPJ</th>
                    <th className="py-2.5 text-left">Regime</th>
                    <th className="py-2.5 text-right font-mono">Receitas (R$)</th>
                    <th className="py-2.5 text-right font-mono">Despesas (R$)</th>
                    <th className="py-2.5 text-right font-mono">Resultado Líquido</th>
                    <th className="py-2.5 text-right font-mono">Margem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  {comparisonData.map(({ company, receitas, despesas, saldo, margem, transacoesCount }) => (
                    <tr key={company.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 font-sans">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {company.nomeFantasia}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {company.razaoSocial}
                        </div>
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {company.cnpj}
                      </td>
                      <td className="py-3 font-sans text-slate-600 dark:text-slate-300">
                        {company.regimeTributario}
                      </td>
                      <td className="py-3 text-right text-emerald-600 font-bold">
                        {formatBRL(receitas)}
                      </td>
                      <td className="py-3 text-right text-rose-600 font-bold">
                        {formatBRL(despesas)}
                      </td>
                      <td className={`py-3 text-right font-bold ${saldo >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600'}`}>
                        {formatBRL(saldo)}
                      </td>
                      <td className="py-3 text-right font-bold text-slate-700 dark:text-slate-300">
                        {margem.toFixed(1)}%
                      </td>
                    </tr>
                  ))}

                  {/* Linha Consolidada Total */}
                  <tr className="bg-slate-100/80 dark:bg-slate-800/80 font-bold text-slate-900 dark:text-white border-t-2 border-slate-300 dark:border-slate-700">
                    <td colSpan={3} className="py-3 font-sans uppercase">
                      Total Consolidado do Grupo
                    </td>
                    <td className="py-3 text-right text-emerald-600">
                      {formatBRL(comparisonData.reduce((s, c) => s + c.receitas, 0))}
                    </td>
                    <td className="py-3 text-right text-rose-600">
                      {formatBRL(comparisonData.reduce((s, c) => s + c.despesas, 0))}
                    </td>
                    <td className="py-3 text-right">
                      {formatBRL(comparisonData.reduce((s, c) => s + c.saldo, 0))}
                    </td>
                    <td className="py-3 text-right">
                      {(() => {
                        const totalR = comparisonData.reduce((s, c) => s + c.receitas, 0);
                        const totalS = comparisonData.reduce((s, c) => s + c.saldo, 0);
                        return totalR > 0 ? `${((totalS / totalR) * 100).toFixed(1)}%` : '0%';
                      })()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Assinatura / Rodapé Formal de Impressão */}
        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-8 text-center text-xs text-slate-500">
          <div className="space-y-1">
            <div className="border-t border-slate-400 mx-auto w-48 mb-2"></div>
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Diretoria Financeira
            </p>
            <p className="text-[10px]">Grupo Pax São Matheus</p>
          </div>
          <div className="space-y-1">
            <div className="border-t border-slate-400 mx-auto w-48 mb-2"></div>
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Controladoria Contábil
            </p>
            <p className="text-[10px]">CRC / Responsável Técnico</p>
          </div>
        </div>

      </div>
    </div>
  );
};
