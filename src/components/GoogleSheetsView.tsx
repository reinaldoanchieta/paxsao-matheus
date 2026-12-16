import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { 
  FileSpreadsheet, 
  RefreshCw, 
  ExternalLink, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  FolderSync, 
  Table2, 
  Layers, 
  HelpCircle,
  Copy,
  Check
} from 'lucide-react';
import { GoogleSheetConfig, Company, Transaction, BankAccount, Category, AppUser } from '../types';
import { DriveSpreadsheetItem } from '../services/googleSheets';

interface GoogleSheetsViewProps {
  sheetConfig: GoogleSheetConfig;
  user: User | null;
  onSignIn: () => void;
  onSync: () => void;
  onCreateSpreadsheet: () => void;
  onSelectExistingSheet: (id: string, title: string) => void;
  driveSpreadsheets: DriveSpreadsheetItem[];
  onLoadDriveSpreadsheets: () => void;
  companies: Company[];
  transactions: Transaction[];
  bankAccounts: BankAccount[];
  categories: Category[];
  appUsers: AppUser[];
}

export const GoogleSheetsView: React.FC<GoogleSheetsViewProps> = ({
  sheetConfig,
  user,
  onSignIn,
  onSync,
  onCreateSpreadsheet,
  onSelectExistingSheet,
  driveSpreadsheets,
  onLoadDriveSpreadsheets,
  companies,
  transactions,
  bankAccounts,
  categories,
  appUsers,
}) => {
  const [manualSheetId, setManualSheetId] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyId = () => {
    if (sheetConfig.spreadsheetId) {
      navigator.clipboard.writeText(sheetConfig.spreadsheetId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleApplyManualId = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSheetId.trim()) return;
    onSelectExistingSheet(manualSheetId.trim(), 'Planilha Vinculada Manualmente');
    setManualSheetId('');
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Google Planilhas como Banco de Dados
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Seus dados financeiros sincronizados em tempo real diretamente na sua conta Google Drive
          </p>
        </div>

        {user && sheetConfig.spreadsheetId && (
          <button
            onClick={onSync}
            disabled={sheetConfig.isSyncing}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-amber-300 ${sheetConfig.isSyncing ? 'animate-spin' : ''}`} />
            <span>{sheetConfig.isSyncing ? 'Sincronizando...' : 'Sincronizar com Planilha Agora'}</span>
          </button>
        )}
      </div>

      {/* Auth Gate Banner if not logged into Google */}
      {!user && (
        <div className="p-6 bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-xl space-y-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Conexão com a Conta Google Necessária
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                Para ler e gravar seus dados na sua planilha oficial do Google Sheets, conecte-se com sua conta Google com permissão para gerenciar a planilha financeira.
              </p>
            </div>
          </div>
          <div className="pt-2">
            <button
              onClick={onSignIn}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg shadow-xs hover:bg-slate-50 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Conectar Minha Conta Google</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Connection Status Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${sheetConfig.spreadsheetId ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/60' : 'bg-slate-100 text-slate-500'}`}>
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {sheetConfig.spreadsheetTitle || 'Nenhuma Planilha Selecionada'}
                </h3>
                {sheetConfig.spreadsheetId && (
                  <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300 px-2 py-0.5 rounded-full flex items-center gap-1 border border-blue-200/60">
                    <CheckCircle2 className="w-3 h-3 text-amber-500" />
                    <span>Conectada</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {sheetConfig.spreadsheetId ? (
                  <>
                    Última sincronização:{' '}
                    {sheetConfig.lastSyncTime
                      ? new Date(sheetConfig.lastSyncTime).toLocaleString('pt-BR')
                      : 'Pendente de sincronização inicial'}
                  </>
                ) : (
                  'Crie uma nova planilha estruturada ou conecte uma existente do seu Drive'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {sheetConfig.spreadsheetUrl && (
              <a
                href={sheetConfig.spreadsheetUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                <span>Abrir no Google Planilhas</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {user && (
              <button
                onClick={onCreateSpreadsheet}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-amber-500" />
                <span>Criar Nova Planilha no Drive</span>
              </button>
            )}
          </div>
        </div>

        {/* Spreadsheet Details & ID */}
        {sheetConfig.spreadsheetId && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <span className="text-slate-400 font-medium">ID da Planilha no Google:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 truncate max-w-xs">
                  {sheetConfig.spreadsheetId}
                </span>
                <button
                  onClick={handleCopyId}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded"
                  title="Copiar ID"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-blue-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-slate-400 font-medium">Status de Gravação:</span>
              <p className="text-slate-700 dark:text-slate-300">
                Bidirecional: Toda alteração feita aqui pode ser sincronizada na planilha, e qualquer edição feita na planilha pelo Google Drive é importada.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Estrutura das Abas da Planilha */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Estrutura de Tabelas (Abas da Planilha Google)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Organização das abas que compõem o banco de dados no Google Sheets
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-emerald-600">Aba: Transacoes</span>
              <span className="font-mono text-xs text-slate-500">{transactions.length} linhas</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Registros de receitas, despesas, vencimentos, pagamentos, favorecidos e status.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-blue-600">Aba: Empresas</span>
              <span className="font-mono text-xs text-slate-500">{companies.length} linhas</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Cadastro de CNPJs, Razões Sociais, regimes tributários e configurações de cada ambiente.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-purple-600">Aba: ContasBancarias</span>
              <span className="font-mono text-xs text-slate-500">{bankAccounts.length} linhas</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Bancos cadastrados, agências, números de conta e saldos iniciais de abertura.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-amber-600">Aba: Categorias</span>
              <span className="font-mono text-xs text-slate-500">{categories.length} linhas</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Plano de contas e categorias contábeis vinculadas aos grupos do DRE.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-indigo-600">Aba: Usuarios</span>
              <span className="font-mono text-xs text-slate-500">{appUsers.length} linhas</span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Usuários autorizados, perfis de acesso e credenciais protegidas para login no sistema.
            </p>
          </div>
        </div>
      </div>

      {/* Selecionar Planilha Existente no Google Drive */}
      {user && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Planilhas Encontradas no seu Google Drive
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Escolha uma planilha existente na sua conta para conectar
              </p>
            </div>
            <button
              onClick={onLoadDriveSpreadsheets}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Atualizar Lista do Drive</span>
            </button>
          </div>

          {driveSpreadsheets.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              {driveSpreadsheets.map((sheet) => {
                const isCurrent = sheetConfig.spreadsheetId === sheet.id;
                return (
                  <div
                    key={sheet.id}
                    className="p-3 flex items-center justify-between gap-4 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-white truncate block">
                          {sheet.name}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400 truncate block">
                          ID: {sheet.id}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isCurrent ? (
                        <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5 text-amber-500" />
                          <span>Ativa</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => onSelectExistingSheet(sheet.id, sheet.name)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                        >
                          Conectar Esta
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">
              Clique em "Atualizar Lista do Drive" para buscar suas planilhas ou crie uma nova diretamente no topo.
            </p>
          )}

          {/* Ou Vincular Manualmente por ID */}
          <form onSubmit={handleApplyManualId} className="pt-2 flex items-center gap-2">
            <input
              type="text"
              placeholder="Ou cole o ID de uma planilha Google existente..."
              value={manualSheetId}
              onChange={(e) => setManualSheetId(e.target.value)}
              className="text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 flex-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap"
            >
              Vincular ID
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
