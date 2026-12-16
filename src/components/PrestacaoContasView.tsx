import React, { useState, useMemo } from 'react';
import {
  Printer,
  Download,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Wallet,
  QrCode,
  Building2,
  FileDown,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Company, Transaction } from '../types';
import { formatBRL, formatDateBR, downloadCSV } from '../utils/formatters';

interface PrestacaoContasViewProps {
  companies: Company[];
  transactions: Transaction[];
  selectedCompanyId: string;
}

type PeriodFilter = 'TODAY' | 'THIS_MONTH' | 'LAST_MONTH' | 'SPECIFIC_MONTH' | 'CUSTOM' | 'ALL';
type StatusFilter = 'ACTIVE' | 'PAID_ONLY';

export const PrestacaoContasView: React.FC<PrestacaoContasViewProps> = ({
  companies,
  transactions,
  selectedCompanyId,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const today = new Date();
  const curYear = today.getFullYear();
  const curMonth = String(today.getMonth() + 1).padStart(2, '0');
  const lastMonth = String(today.getMonth() === 0 ? 12 : today.getMonth()).padStart(2, '0');
  const lastMonthYear = today.getMonth() === 0 ? curYear - 1 : curYear;

  const [period, setPeriod] = useState<PeriodFilter>('THIS_MONTH');
  const [specificMonth, setSpecificMonth] = useState<string>(`${curYear}-${curMonth}`);
  const [startDate, setStartDate] = useState<string>(`${curYear}-${curMonth}-01`);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ACTIVE');

  const currentCompany = companies.find((c) => c.id === selectedCompanyId);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (selectedCompanyId !== 'ALL' && tx.empresaId !== selectedCompanyId) {
          return false;
        }
        if (tx.status === 'CANCELADO') return false;
        if (statusFilter === 'PAID_ONLY' && tx.status !== 'PAGO') return false;

        // Report displays PIX and Dinheiro columns
        if (tx.formaPagamento !== 'PIX' && tx.formaPagamento !== 'DINHEIRO') {
          return false;
        }

        // Considerar data e mês do pagamento
        const refDate = (tx.dataPagamento || tx.dataVencimento || '').slice(0, 10);
        if (period === 'TODAY') {
          return refDate === todayStr;
        }
        if (period === 'THIS_MONTH') {
          return refDate.startsWith(`${curYear}-${curMonth}`);
        }
        if (period === 'LAST_MONTH') {
          return refDate.startsWith(`${lastMonthYear}-${lastMonth}`);
        }
        if (period === 'SPECIFIC_MONTH') {
          return specificMonth ? refDate.startsWith(specificMonth) : true;
        }
        if (period === 'CUSTOM') {
          if (startDate && refDate < startDate) return false;
          if (endDate && refDate > endDate) return false;
          return true;
        }
        return true; // ALL
      })
      .sort((a, b) => {
        const dateA = a.dataPagamento || a.dataVencimento;
        const dateB = b.dataPagamento || b.dataVencimento;
        return dateA.localeCompare(dateB);
      });
  }, [
    transactions,
    selectedCompanyId,
    statusFilter,
    period,
    todayStr,
    curYear,
    curMonth,
    lastMonthYear,
    lastMonth,
    specificMonth,
    startDate,
    endDate,
  ]);

  const receitas = useMemo(
    () => filteredTransactions.filter((t) => t.tipo === 'RECEITA'),
    [filteredTransactions]
  );

  const despesas = useMemo(
    () => filteredTransactions.filter((t) => t.tipo === 'DESPESA'),
    [filteredTransactions]
  );

  const totals = useMemo(() => {
    const recPix = receitas
      .filter((t) => t.formaPagamento === 'PIX')
      .reduce((acc, t) => acc + t.valor, 0);
    const recDinheiro = receitas
      .filter((t) => t.formaPagamento === 'DINHEIRO')
      .reduce((acc, t) => acc + t.valor, 0);

    const despPix = despesas
      .filter((t) => t.formaPagamento === 'PIX')
      .reduce((acc, t) => acc + t.valor, 0);
    const despDinheiro = despesas
      .filter((t) => t.formaPagamento === 'DINHEIRO')
      .reduce((acc, t) => acc + t.valor, 0);

    const valorADepositar = recDinheiro - despDinheiro;
    const saldoPix = recPix - despPix;

    return {
      recPix,
      recDinheiro,
      despPix,
      despDinheiro,
      valorADepositar,
      saldoPix,
    };
  }, [receitas, despesas]);

  const periodLabel = useMemo(() => {
    switch (period) {
      case 'TODAY':
        return `Hoje (${formatDateBR(todayStr)})`;
      case 'THIS_MONTH':
        return `Mês Atual (${curMonth}/${curYear})`;
      case 'LAST_MONTH':
        return `Mês Anterior (${lastMonth}/${lastMonthYear})`;
      case 'SPECIFIC_MONTH': {
        if (!specificMonth) return 'Mês Selecionado';
        const [y, m] = specificMonth.split('-');
        return `Mês ${m}/${y}`;
      }
      case 'CUSTOM':
        return `${formatDateBR(startDate)} até ${formatDateBR(endDate)}`;
      default:
        return 'Todo o Período';
    }
  }, [period, todayStr, curMonth, curYear, lastMonth, lastMonthYear, specificMonth, startDate, endDate]);

  const handlePrint = () => {
    window.print();
  };

  const handleGeneratePDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();

    // Header Banner
    doc.setFillColor(30, 58, 138); // Blue 900
    doc.rect(0, 0, pageWidth, 32, 'F');

    doc.setTextColor(253, 224, 71); // Amber 300
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('RELATÓRIO DE PRESTAÇÃO DE CONTAS', 14, 11);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text(
      currentCompany ? currentCompany.nomeFantasia : 'Visão Consolidada (Todas as Empresas)',
      14,
      19
    );

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    if (currentCompany) {
      doc.text(`CNPJ: ${currentCompany.cnpj}  |  ${currentCompany.razaoSocial}`, 14, 26);
    } else {
      doc.text('Consolidado Multi-CNPJ', 14, 26);
    }

    doc.setFont('helvetica', 'bold');
    doc.text(`Período: ${periodLabel}`, pageWidth - 14, 18, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}`, pageWidth - 14, 25, { align: 'right' });

    // Build table rows
    const tableBody: any[] = [];

    // Receitas Section Header
    tableBody.push([
      {
        content: '1. RECEITAS (ENTRADAS)',
        colSpan: 4,
        styles: { fillColor: [219, 234, 254], textColor: [30, 58, 138], fontStyle: 'bold' },
      },
    ]);

    if (receitas.length === 0) {
      tableBody.push([
        {
          content: 'Nenhuma receita em PIX ou Dinheiro registrada neste período.',
          colSpan: 4,
          styles: { halign: 'center', fontStyle: 'italic', textColor: [100, 116, 139] },
        },
      ]);
    } else {
      receitas.forEach((tx) => {
        const comp = companies.find((c) => c.id === tx.empresaId);
        const descExtra = [tx.categoria, tx.favorecidoCliente, selectedCompanyId === 'ALL' ? comp?.nomeFantasia : null]
          .filter(Boolean)
          .join(' · ');
        tableBody.push([
          formatDateBR(tx.dataPagamento || tx.dataVencimento),
          descExtra ? `${tx.descricao}\n${descExtra}` : tx.descricao,
          tx.formaPagamento === 'PIX' ? formatBRL(tx.valor) : '—',
          tx.formaPagamento === 'DINHEIRO' ? formatBRL(tx.valor) : '—',
        ]);
      });
    }

    // Subtotal Receitas
    tableBody.push([
      {
        content: 'TOTAL DE RECEITAS (ENTRADAS)',
        colSpan: 2,
        styles: { halign: 'right', fillColor: [239, 246, 255], textColor: [30, 58, 138], fontStyle: 'bold' },
      },
      {
        content: formatBRL(totals.recPix),
        styles: { halign: 'right', fillColor: [239, 246, 255], textColor: [29, 78, 216], fontStyle: 'bold' },
      },
      {
        content: formatBRL(totals.recDinheiro),
        styles: { halign: 'right', fillColor: [239, 246, 255], textColor: [4, 120, 87], fontStyle: 'bold' },
      },
    ]);

    // Despesas Section Header
    tableBody.push([
      {
        content: '2. DESPESAS (SAÍDAS)',
        colSpan: 4,
        styles: { fillColor: [255, 228, 230], textColor: [136, 19, 55], fontStyle: 'bold' },
      },
    ]);

    if (despesas.length === 0) {
      tableBody.push([
        {
          content: 'Nenhuma despesa em PIX ou Dinheiro registrada neste período.',
          colSpan: 4,
          styles: { halign: 'center', fontStyle: 'italic', textColor: [100, 116, 139] },
        },
      ]);
    } else {
      despesas.forEach((tx) => {
        const comp = companies.find((c) => c.id === tx.empresaId);
        const descExtra = [tx.categoria, tx.favorecidoCliente, selectedCompanyId === 'ALL' ? comp?.nomeFantasia : null]
          .filter(Boolean)
          .join(' · ');
        tableBody.push([
          formatDateBR(tx.dataPagamento || tx.dataVencimento),
          descExtra ? `${tx.descricao}\n${descExtra}` : tx.descricao,
          tx.formaPagamento === 'PIX' ? formatBRL(tx.valor) : '—',
          tx.formaPagamento === 'DINHEIRO' ? formatBRL(tx.valor) : '—',
        ]);
      });
    }

    // Subtotal Despesas
    tableBody.push([
      {
        content: 'TOTAL DE DESPESAS (SAÍDAS)',
        colSpan: 2,
        styles: { halign: 'right', fillColor: [255, 241, 242], textColor: [136, 19, 55], fontStyle: 'bold' },
      },
      {
        content: formatBRL(totals.despPix),
        styles: { halign: 'right', fillColor: [255, 241, 242], textColor: [190, 18, 60], fontStyle: 'bold' },
      },
      {
        content: formatBRL(totals.despDinheiro),
        styles: { halign: 'right', fillColor: [255, 241, 242], textColor: [190, 18, 60], fontStyle: 'bold' },
      },
    ]);

    autoTable(doc, {
      startY: 38,
      head: [['Data Pagamento', 'Descrição / Detalhes', 'PIX (R$)', 'Dinheiro (R$)']],
      body: tableBody,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [15, 23, 42] },
      headStyles: { fillColor: [241, 245, 249], textColor: [51, 65, 85], fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 26 },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 34, halign: 'right' },
        3: { cellWidth: 34, halign: 'right' },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY ? (doc as any).lastAutoTable.finalY + 8 : 120;

    // Check if summary fits on current page
    const pageHeight = doc.internal.pageSize.getHeight();
    let summaryY = finalY;
    if (summaryY + 42 > pageHeight - 10) {
      doc.addPage();
      summaryY = 20;
    }

    // Summary Box: Apuração Dinheiro & Valor a Depositar
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(14, summaryY, pageWidth - 28, 36, 2, 2, 'FD');

    doc.setTextColor(51, 65, 85);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text('APURAÇÃO DE CAIXA EM DINHEIRO', 18, summaryY + 7);

    doc.setFont('helvetica', 'normal');
    doc.text(`(+) Entradas em Dinheiro: ${formatBRL(totals.recDinheiro)}`, 18, summaryY + 14);
    doc.text(`(-) Saídas em Dinheiro: ${formatBRL(totals.despDinheiro)}`, 18, summaryY + 20);
    doc.setTextColor(100, 116, 139);
    doc.text(`Saldo Líquido em PIX: ${formatBRL(totals.saldoPix)}`, 18, summaryY + 28);

    // Highlight Box Valor a Depositar
    doc.setFillColor(30, 58, 138);
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(pageWidth - 94, summaryY + 4, 76, 28, 2, 2, 'FD');

    doc.setTextColor(253, 224, 71);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('VALOR A DEPOSITAR (DINHEIRO)', pageWidth - 56, summaryY + 11, { align: 'center' });

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.text(formatBRL(totals.valorADepositar), pageWidth - 56, summaryY + 22, { align: 'center' });

    const safeName = (currentCompany?.nomeFantasia || 'consolidado')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    doc.save(`prestacao-contas-${safeName}.pdf`);
  };

  const handleExportCSV = () => {
    const rows: (string | number)[][] = [
      ['PRESTAÇÃO DE CONTAS', currentCompany ? currentCompany.nomeFantasia : 'Visão Consolidada', periodLabel],
      [],
      ['TIPO', 'DATA PAGAMENTO', 'DESCRIÇÃO', 'CATEGORIA', 'PIX (R$)', 'DINHEIRO (R$)'],
      ['--- RECEITAS (ENTRADAS) ---', '', '', '', '', ''],
      ...receitas.map((t) => [
        'RECEITA',
        formatDateBR(t.dataPagamento || t.dataVencimento),
        t.descricao,
        t.categoria,
        t.formaPagamento === 'PIX' ? t.valor.toFixed(2).replace('.', ',') : '0,00',
        t.formaPagamento === 'DINHEIRO' ? t.valor.toFixed(2).replace('.', ',') : '0,00',
      ]),
      [
        'SUBTOTAL RECEITAS',
        '',
        '',
        '',
        totals.recPix.toFixed(2).replace('.', ','),
        totals.recDinheiro.toFixed(2).replace('.', ','),
      ],
      [],
      ['--- DESPESAS (SAÍDAS) ---', '', '', '', '', ''],
      ...despesas.map((t) => [
        'DESPESA',
        formatDateBR(t.dataPagamento || t.dataVencimento),
        t.descricao,
        t.categoria,
        t.formaPagamento === 'PIX' ? t.valor.toFixed(2).replace('.', ',') : '0,00',
        t.formaPagamento === 'DINHEIRO' ? t.valor.toFixed(2).replace('.', ',') : '0,00',
      ]),
      [
        'SUBTOTAL DESPESAS',
        '',
        '',
        '',
        totals.despPix.toFixed(2).replace('.', ','),
        totals.despDinheiro.toFixed(2).replace('.', ','),
      ],
      [],
      ['RESUMO DE CAIXA EM DINHEIRO', '', '', '', '', ''],
      ['Entradas em Dinheiro', '', '', '', '', totals.recDinheiro.toFixed(2).replace('.', ',')],
      ['Saídas em Dinheiro', '', '', '', '', totals.despDinheiro.toFixed(2).replace('.', ',')],
      ['VALOR A DEPOSITAR', '', '', '', '', totals.valorADepositar.toFixed(2).replace('.', ',')],
    ];

    downloadCSV(`prestacao-contas-${currentCompany?.nomeFantasia || 'consolidado'}`, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top Controls & Filters (Hidden on print) */}
      <div className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Período (Pagamento):</span>
          </div>

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
            className="text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="TODAY">Hoje</option>
            <option value="THIS_MONTH">Este Mês</option>
            <option value="LAST_MONTH">Mês Anterior</option>
            <option value="SPECIFIC_MONTH">Escolher Mês</option>
            <option value="CUSTOM">Período Personalizado</option>
            <option value="ALL">Todo o Período</option>
          </select>

          {period === 'SPECIFIC_MONTH' && (
            <input
              type="month"
              value={specificMonth}
              onChange={(e) => setSpecificMonth(e.target.value)}
              className="text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}

          {period === 'CUSTOM' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-xs text-slate-400">até</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ACTIVE">Todos os Lançamentos</option>
            <option value="PAID_ONLY">Somente Liquidados (Pagos/Recebidos)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={handleGeneratePDF}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
          >
            <FileDown className="w-3.5 h-3.5 text-amber-300" />
            <span>Gerar PDF</span>
          </button>
        </div>
      </div>

      {/* Report Sheet */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden print:border-none print:shadow-none">
        {/* Report Document Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-blue-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {currentCompany?.logoUrl ? (
              <img
                src={currentCompany.logoUrl}
                alt={currentCompany.nomeFantasia}
                className="w-12 h-12 rounded-lg object-contain bg-white p-1 border border-amber-400 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-white/10 border border-amber-400/70 flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6 text-amber-300" />
              </div>
            )}
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                Relatório de Prestação de Contas
              </span>
              <h2 className="text-lg font-bold tracking-tight text-white">
                {currentCompany ? currentCompany.nomeFantasia : 'Visão Consolidada (Todas as Empresas)'}
              </h2>
              {currentCompany && (
                <p className="text-xs font-mono text-blue-200">
                  CNPJ: {currentCompany.cnpj} · {currentCompany.razaoSocial}
                </p>
              )}
            </div>
          </div>

          <div className="text-left sm:text-right text-xs">
            <div className="text-blue-200">Período de Referência</div>
            <div className="font-bold text-white text-sm">{periodLabel}</div>
            <div className="text-[11px] text-amber-300 mt-0.5">
              {filteredTransactions.length} movimentações (PIX e Dinheiro)
            </div>
          </div>
        </div>

        {/* Report Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider font-bold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 w-32">Data Pagto.</th>
                <th className="py-3 px-4">Descrição / Detalhes</th>
                <th className="py-3 px-4 text-right w-40">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    PIX (R$)
                  </span>
                </th>
                <th className="py-3 px-4 text-right w-40">
                  <span className="inline-flex items-center justify-end gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    Dinheiro (R$)
                  </span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {/* ==================== SEÇÃO 1: RECEITAS (TOPO) ==================== */}
              <tr className="bg-blue-50/90 dark:bg-blue-950/50 border-y border-blue-200 dark:border-blue-900">
                <td colSpan={4} className="py-2.5 px-4 font-bold text-blue-900 dark:text-blue-200 uppercase tracking-wider text-xs">
                  <div className="flex items-center gap-2">
                    <ArrowDownLeft className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>1. Receitas (Entradas)</span>
                  </div>
                </td>
              </tr>

              {receitas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 px-4 text-center text-slate-400 italic">
                    Nenhuma receita em PIX ou Dinheiro registrada neste período.
                  </td>
                </tr>
              ) : (
                receitas.map((tx) => {
                  const comp = companies.find((c) => c.id === tx.empresaId);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDateBR(tx.dataPagamento || tx.dataVencimento)}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {tx.descricao}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                          <span>{tx.categoria}</span>
                          {tx.favorecidoCliente && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{tx.favorecidoCliente}</span>
                            </>
                          )}
                          {selectedCompanyId === 'ALL' && comp && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-blue-600 dark:text-blue-400">
                                {comp.nomeFantasia}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-300">
                        {tx.formaPagamento === 'PIX' ? formatBRL(tx.valor) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                        {tx.formaPagamento === 'DINHEIRO' ? formatBRL(tx.valor) : '—'}
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Subtotal Receitas */}
              <tr className="bg-blue-50/50 dark:bg-blue-950/30 font-bold border-t border-blue-200 dark:border-blue-900">
                <td colSpan={2} className="py-3 px-4 text-right text-blue-900 dark:text-blue-200 uppercase text-[11px] tracking-wide">
                  Total de Receitas (Entradas)
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-800 dark:text-blue-200 text-sm">
                  {formatBRL(totals.recPix)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-300 text-sm">
                  {formatBRL(totals.recDinheiro)}
                </td>
              </tr>

              {/* ==================== SEÇÃO 2: DESPESAS (ABAIXO) ==================== */}
              <tr className="bg-rose-50/90 dark:bg-rose-950/40 border-y border-rose-200 dark:border-rose-900/70">
                <td colSpan={4} className="py-2.5 px-4 font-bold text-rose-900 dark:text-rose-200 uppercase tracking-wider text-xs">
                  <div className="flex items-center gap-2">
                    <ArrowUpRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    <span>2. Despesas (Saídas)</span>
                  </div>
                </td>
              </tr>

              {despesas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 px-4 text-center text-slate-400 italic">
                    Nenhuma despesa em PIX ou Dinheiro registrada neste período.
                  </td>
                </tr>
              ) : (
                despesas.map((tx) => {
                  const comp = companies.find((c) => c.id === tx.empresaId);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatDateBR(tx.dataPagamento || tx.dataVencimento)}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {tx.descricao}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                          <span>{tx.categoria}</span>
                          {tx.favorecidoCliente && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{tx.favorecidoCliente}</span>
                            </>
                          )}
                          {selectedCompanyId === 'ALL' && comp && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-blue-600 dark:text-blue-400">
                                {comp.nomeFantasia}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                        {tx.formaPagamento === 'PIX' ? formatBRL(tx.valor) : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-rose-700 dark:text-rose-400">
                        {tx.formaPagamento === 'DINHEIRO' ? formatBRL(tx.valor) : '—'}
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Subtotal Despesas */}
              <tr className="bg-rose-50/50 dark:bg-rose-950/20 font-bold border-t border-rose-200 dark:border-rose-900/70">
                <td colSpan={2} className="py-3 px-4 text-right text-rose-900 dark:text-rose-200 uppercase text-[11px] tracking-wide">
                  Total de Despesas (Saídas)
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 dark:text-rose-300 text-sm">
                  {formatBRL(totals.despPix)}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700 dark:text-rose-300 text-sm">
                  {formatBRL(totals.despDinheiro)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ==================== FINAL: VALOR A DEPOSITAR ==================== */}
        <div className="p-6 bg-slate-50 dark:bg-slate-800/60 border-t-2 border-slate-200 dark:border-slate-700 print-break-inside-avoid">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            {/* Breakdown do Dinheiro */}
            <div className="space-y-2 text-xs">
              <h3 className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-3">
                Apuração de Caixa em Dinheiro
              </h3>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200 dark:border-slate-700">
                <span className="text-slate-600 dark:text-slate-300">(+) Entradas em Dinheiro</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatBRL(totals.recDinheiro)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-200 dark:border-slate-700">
                <span className="text-slate-600 dark:text-slate-300">(-) Saídas em Dinheiro</span>
                <span className="font-mono font-semibold text-rose-700 dark:text-rose-400">
                  {formatBRL(totals.despDinheiro)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Saldo Líquido em PIX (Entradas PIX - Saídas PIX)</span>
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-300">
                  {formatBRL(totals.saldoPix)}
                </span>
              </div>
            </div>

            {/* Destaque: Valor a Depositar */}
            <div className="bg-blue-900 dark:bg-blue-950 text-white rounded-xl p-5 border-2 border-amber-400 shadow-md flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-amber-400 text-blue-950 flex items-center justify-center shrink-0">
                  <Landmark className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 block">
                    Fechamento em Espécie
                  </span>
                  <div className="text-base font-bold text-white">Valor a Depositar</div>
                  <p className="text-[11px] text-blue-200">
                    Entradas em Dinheiro (-) Saídas em Dinheiro
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div
                  className={`text-2xl font-bold font-mono tabular-nums ${
                    totals.valorADepositar >= 0 ? 'text-amber-300' : 'text-rose-300'
                  }`}
                >
                  {formatBRL(totals.valorADepositar)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
