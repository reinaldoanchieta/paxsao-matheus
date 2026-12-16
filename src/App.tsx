import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User } from 'firebase/auth';
import { Sidebar, NavTab } from './components/Sidebar';
import { HeaderBar } from './components/HeaderBar';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { ReportsView } from './components/ReportsView';
import { PrestacaoContasView } from './components/PrestacaoContasView';
import { SettingsView, SettingsSubTab } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { LoginView } from './components/LoginView';

import { Company, Transaction, BankAccount, Category, GoogleSheetConfig, TransactionType, TransactionStatus, AppUser } from './types';
import {
  getLocalCompanies,
  saveLocalCompanies,
  getLocalTransactions,
  saveLocalTransactions,
  getLocalAccounts,
  saveLocalAccounts,
  getLocalCategories,
  saveLocalCategories,
  getLocalSheetConfig,
  saveLocalSheetConfig,
  getSelectedCompanyId,
  setSelectedCompanyId,
  getLocalUsers,
  saveLocalUsers,
} from './services/storage';

import { 
  initAuth, 
  googleSignIn, 
  logout, 
  getAccessToken,
  setAccessToken
} from './services/auth';

import {
  deleteAppUserFirestore,
  deleteBankAccountFirestore,
  deleteCategoryFirestore,
  deleteCompanyCascadeFirestore,
  deleteTransactionFirestore,
  loadWorkspaceFromFirestore,
  resetWorkspaceCache,
  syncAllToFirestore,
  toggleTransactionStatusFirestore,
  upsertAppUserFirestore,
  upsertBankAccountFirestore,
  upsertCategoryFirestore,
  upsertCompanyFirestore,
  upsertTransactionFirestore,
} from './services/firestoreSync';

import { 
  createFinancialSpreadsheet, 
  readSpreadsheetData, 
  writeAllDataToSpreadsheet, 
  listUserSpreadsheets,
  DriveSpreadsheetItem 
} from './services/googleSheets';

import { formatBRL, formatDateBR } from './utils/formatters';

export default function App() {
  // Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('pax_finance_dark_mode') === 'true';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('pax_finance_dark_mode', 'true');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('pax_finance_dark_mode', 'false');
    }
  }, [isDarkMode]);

  // Financial Data State
  const [companies, setCompanies] = useState<Company[]>(getLocalCompanies);
  const [transactions, setTransactions] = useState<Transaction[]>(getLocalTransactions);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>(getLocalAccounts);
  const [categories, setCategories] = useState<Category[]>(getLocalCategories);
  const [appUsers, setAppUsers] = useState<AppUser[]>(getLocalUsers);
  const [currentAppUser, setCurrentAppUser] = useState<AppUser | null>(null);
  const [selectedCompanyId, setSelectedCompanyIdState] = useState<string>(getSelectedCompanyId);
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [settingsSubTab, setSettingsSubTab] = useState<SettingsSubTab | undefined>(undefined);

  // Google Sheets & Firebase Auth State
  const [sheetConfig, setSheetConfig] = useState<GoogleSheetConfig>(getLocalSheetConfig);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncingFirebase, setIsSyncingFirebase] = useState(false);
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);
  const [driveSpreadsheets, setDriveSpreadsheets] = useState<DriveSpreadsheetItem[]>([]);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const loadedFirestoreUidRef = useRef<string | null>(null);

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  // Modals
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txModalDefaultTipo, setTxModalDefaultTipo] = useState<TransactionType>('DESPESA');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  // Destructive Confirmation Modal
  const [deleteModalState, setDeleteModalState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    itemDetails?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Sync to localStorage on changes
  const updateCompanies = (newCompanies: Company[]) => {
    setCompanies(newCompanies);
    saveLocalCompanies(newCompanies);
  };

  const updateTransactions = (newTransactions: Transaction[]) => {
    setTransactions(newTransactions);
    saveLocalTransactions(newTransactions);
  };

  const updateBankAccounts = (newAccounts: BankAccount[]) => {
    setBankAccounts(newAccounts);
    saveLocalAccounts(newAccounts);
  };

  const updateSheetConfig = (newConfig: GoogleSheetConfig) => {
    setSheetConfig(newConfig);
    saveLocalSheetConfig(newConfig);
  };

  const updateAppUsers = (newUsers: AppUser[]) => {
    setAppUsers(newUsers);
    saveLocalUsers(newUsers);
  };

  const handleSelectCompany = (id: string) => {
    setSelectedCompanyIdState(id);
    setSelectedCompanyId(id);
  };

  // Auth Initialization
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        resetWorkspaceCache();
        loadedFirestoreUidRef.current = null;
      },
      () => {
        setAuthReady(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const applyWorkspaceSnapshot = useCallback(
    (remote: Awaited<ReturnType<typeof loadWorkspaceFromFirestore>>) => {
      if (remote.companies.length > 0) {
        setCompanies(remote.companies);
        saveLocalCompanies(remote.companies);
      }
      if (remote.transactions.length > 0) {
        setTransactions(remote.transactions);
        saveLocalTransactions(remote.transactions);
      }
      if (remote.bankAccounts.length > 0) {
        setBankAccounts(remote.bankAccounts);
        saveLocalAccounts(remote.bankAccounts);
      }
      if (remote.categories.length > 0) {
        setCategories(remote.categories);
        saveLocalCategories(remote.categories);
      }
      if (remote.appUsers.length > 0) {
        setAppUsers(remote.appUsers);
        saveLocalUsers(remote.appUsers);
      }
    },
    []
  );

  // Hydrate workspace from Firestore once when verified Firebase user signs in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    if (loadedFirestoreUidRef.current === user.uid) return;
    loadedFirestoreUidRef.current = user.uid;

    let cancelled = false;
    (async () => {
      try {
        const remote = await loadWorkspaceFromFirestore(user);
        if (cancelled) return;
        const hasAnyRemote =
          remote.companies.length > 0 ||
          remote.transactions.length > 0 ||
          remote.bankAccounts.length > 0 ||
          remote.categories.length > 0 ||
          remote.appUsers.length > 0;
        if (hasAnyRemote) {
          applyWorkspaceSnapshot(remote);
        }
      } catch (err) {
        if (!cancelled) {
          setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, applyWorkspaceSnapshot]);

  const handleSignIn = async () => {
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        // Load user spreadsheets
        try {
          const files = await listUserSpreadsheets(res.accessToken);
          setDriveSpreadsheets(files);
        } catch (e) {
          console.warn('Não foi possível listar planilhas:', e);
        }
      }
    } catch (err: any) {
      alert(`Falha ao conectar conta Google: ${err.message || err}`);
    }
  };

  const handleSignOut = async () => {
    await logout();
    resetWorkspaceCache();
    loadedFirestoreUidRef.current = null;
    setUser(null);
  };

  const runFirestoreMutation = useCallback(
    (task: (verifiedUser: User) => Promise<void>) => {
      if (!user || !user.emailVerified) return;
      void task(user).catch((err) => {
        setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
      });
    },
    [user]
  );

  const handleSyncFirebase = async () => {
    if (!user || !user.emailVerified) {
      alert('Conecte uma conta Google verificada para sincronizar com o Firebase.');
      return;
    }
    setIsSyncingFirebase(true);
    try {
      const snap = latestDataRef.current;
      const count = await syncAllToFirestore(user, {
        companies: snap.companies,
        categories: snap.categories,
        bankAccounts: snap.bankAccounts,
        transactions: snap.transactions,
        appUsers: snap.appUsers,
      });
      setSyncStatusMsg(`${count} registros enviados para o Firebase Firestore!`);
      setTimeout(() => setSyncStatusMsg(null), 4000);
    } catch (err) {
      setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSyncingFirebase(false);
    }
  };

  const handlePullFirebase = async () => {
    if (!user || !user.emailVerified) {
      alert('Conecte uma conta Google verificada para carregar dados do Firebase.');
      return;
    }
    setIsSyncingFirebase(true);
    try {
      const remote = await loadWorkspaceFromFirestore(user);
      const hasAnyRemote =
        remote.companies.length > 0 ||
        remote.transactions.length > 0 ||
        remote.bankAccounts.length > 0 ||
        remote.categories.length > 0 ||
        remote.appUsers.length > 0;
      if (hasAnyRemote) {
        applyWorkspaceSnapshot(remote);
        setSyncStatusMsg('Dados atualizados a partir do Firebase Firestore!');
      } else {
        setSyncStatusMsg('Nenhum registro encontrado na nuvem Firebase ainda.');
      }
      setTimeout(() => setSyncStatusMsg(null), 4000);
    } catch (err) {
      setFatalFirestoreError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSyncingFirebase(false);
    }
  };

  const isSyncingRef = useRef(false);
  const latestDataRef = useRef({
    companies,
    transactions,
    bankAccounts,
    categories,
    appUsers,
    sheetConfig,
  });

  useEffect(() => {
    latestDataRef.current = {
      companies,
      transactions,
      bankAccounts,
      categories,
      appUsers,
      sheetConfig,
    };
  }, [companies, transactions, bankAccounts, categories, appUsers, sheetConfig]);

  // Sync with Google Sheets (manual or silent auto-sync)
  const syncWithGoogleSheets = useCallback(async (silent: boolean = false) => {
    if (isSyncingRef.current) return;

    const current = latestDataRef.current;
    const token = await getAccessToken();

    if (!token) {
      if (!silent) {
        alert('Por favor, faça login com a conta Google para sincronizar com o Google Planilhas.');
      }
      return;
    }

    if (!current.sheetConfig.spreadsheetId) {
      if (!silent) {
        alert('Nenhuma planilha vinculada. Crie uma nova planilha ou selecione uma existente em Configurações > Google Planilha.');
        setSettingsSubTab('planilha');
        setCurrentTab('settings');
      }
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return;
    }

    isSyncingRef.current = true;
    if (!silent) {
      updateSheetConfig({ ...current.sheetConfig, isSyncing: true, syncError: null });
      setSyncStatusMsg('Sincronizando com a planilha do Google...');
    }

    try {
      // 1. Push local data to Google Sheets
      await writeAllDataToSpreadsheet(token, current.sheetConfig.spreadsheetId, {
        companies: current.companies,
        transactions: current.transactions,
        bankAccounts: current.bankAccounts,
        categories: current.categories,
        users: current.appUsers,
      });

      // 2. Read back to keep full alignment
      const remote = await readSpreadsheetData(token, current.sheetConfig.spreadsheetId);
      if (remote.companies.length > 0) updateCompanies(remote.companies);
      if (remote.transactions.length > 0) updateTransactions(remote.transactions);
      if (remote.bankAccounts.length > 0) updateBankAccounts(remote.bankAccounts);
      if (remote.categories.length > 0) {
        setCategories(remote.categories);
        saveLocalCategories(remote.categories);
      }
      if (remote.users.length > 0) updateAppUsers(remote.users);

      updateSheetConfig({
        ...latestDataRef.current.sheetConfig,
        isSyncing: false,
        lastSyncTime: new Date().toISOString(),
        syncError: null,
      });

      if (!silent) {
        setSyncStatusMsg('Dados sincronizados com sucesso na sua Planilha Google!');
        setTimeout(() => setSyncStatusMsg(null), 4000);
      }
    } catch (err: any) {
      console.error('Erro de sincronização:', err);
      updateSheetConfig({
        ...latestDataRef.current.sheetConfig,
        isSyncing: false,
        syncError: err.message || 'Erro ao sincronizar',
      });
      if (!silent) {
        alert(`Erro na sincronização: ${err.message || 'Falha ao conectar com o Google Sheets'}`);
        setSyncStatusMsg(null);
      }
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  const handleSyncSheets = useCallback(() => {
    void syncWithGoogleSheets(false);
  }, [syncWithGoogleSheets]);

  // Automatic synchronization every 1 minute (60,000 ms)
  useEffect(() => {
    if (!currentAppUser) return;

    const intervalId = window.setInterval(() => {
      // Ensure local persistence is always flushed and sync remotely if spreadsheet is connected
      const snap = latestDataRef.current;
      saveLocalCompanies(snap.companies);
      saveLocalTransactions(snap.transactions);
      saveLocalAccounts(snap.bankAccounts);
      saveLocalCategories(snap.categories);
      saveLocalUsers(snap.appUsers);

      if (snap.sheetConfig.spreadsheetId) {
        void syncWithGoogleSheets(true);
      }
    }, 60000);

    return () => window.clearInterval(intervalId);
  }, [currentAppUser, syncWithGoogleSheets]);

  // Create new Google Spreadsheet
  const handleCreateSpreadsheet = async () => {
    const token = await getAccessToken();
    if (!token) {
      alert('Conecte sua conta Google primeiro para criar a planilha no seu Drive.');
      return;
    }

    try {
      updateSheetConfig({ ...sheetConfig, isSyncing: true });
      const newSheet = await createFinancialSpreadsheet(token);

      // Populate initial data immediately
      await writeAllDataToSpreadsheet(token, newSheet.id, {
        companies,
        transactions,
        bankAccounts,
        categories,
        users: appUsers,
      });

      updateSheetConfig({
        spreadsheetId: newSheet.id,
        spreadsheetUrl: newSheet.url,
        spreadsheetTitle: newSheet.title,
        lastSyncTime: new Date().toISOString(),
        isSyncing: false,
        syncError: null,
      });

      alert(`Planilha criada com sucesso no seu Google Drive!\nTítulo: ${newSheet.title}`);
    } catch (err: any) {
      alert(`Falha ao criar planilha: ${err.message}`);
      updateSheetConfig({ ...sheetConfig, isSyncing: false });
    }
  };

  // Select existing spreadsheet
  const handleSelectExistingSheet = async (id: string, title: string) => {
    const token = await getAccessToken();
    if (!token) {
      alert('Conecte sua conta Google primeiro.');
      return;
    }

    try {
      updateSheetConfig({ ...sheetConfig, isSyncing: true });
      const remote = await readSpreadsheetData(token, id);

      if (remote.companies.length > 0) updateCompanies(remote.companies);
      if (remote.transactions.length > 0) updateTransactions(remote.transactions);
      if (remote.bankAccounts.length > 0) updateBankAccounts(remote.bankAccounts);
      if (remote.users.length > 0) updateAppUsers(remote.users);

      updateSheetConfig({
        spreadsheetId: id,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${id}`,
        spreadsheetTitle: title,
        lastSyncTime: new Date().toISOString(),
        isSyncing: false,
        syncError: null,
      });

      alert(`Planilha vinculada com sucesso! Dados importados.`);
    } catch (err: any) {
      alert(`Erro ao vincular planilha: ${err.message}`);
      updateSheetConfig({ ...sheetConfig, isSyncing: false });
    }
  };

  const handleLoadDriveSpreadsheets = async () => {
    const token = await getAccessToken();
    if (!token) return;
    try {
      const files = await listUserSpreadsheets(token);
      setDriveSpreadsheets(files);
    } catch (err: any) {
      alert(`Falha ao buscar planilhas no Drive: ${err.message}`);
    }
  };

  const handleLoadUsersFromSheet = async (
    targetSpreadsheetId?: string,
    targetTitle?: string
  ): Promise<AppUser[]> => {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Conecte sua conta Google para carregar usuários da planilha.');
    }

    const spreadsheetId = targetSpreadsheetId || sheetConfig.spreadsheetId;
    if (!spreadsheetId) {
      throw new Error('Selecione uma planilha do seu Google Drive primeiro.');
    }

    const remote = await readSpreadsheetData(token, spreadsheetId);
    if (remote.companies.length > 0) updateCompanies(remote.companies);
    if (remote.transactions.length > 0) updateTransactions(remote.transactions);
    if (remote.bankAccounts.length > 0) updateBankAccounts(remote.bankAccounts);
    if (remote.categories.length > 0) {
      setCategories(remote.categories);
      saveLocalCategories(remote.categories);
    }
    if (remote.users.length > 0) updateAppUsers(remote.users);

    if (targetSpreadsheetId) {
      updateSheetConfig({
        spreadsheetId: targetSpreadsheetId,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${targetSpreadsheetId}`,
        spreadsheetTitle: targetTitle || sheetConfig.spreadsheetTitle || 'Planilha Financeira',
        lastSyncTime: new Date().toISOString(),
        isSyncing: false,
        syncError: null,
      });
    }

    return remote.users;
  };

  // Transaction CRUD
  const handleNewTransaction = (tipo: TransactionType = 'DESPESA') => {
    setEditingTransaction(null);
    setTxModalDefaultTipo(tipo);
    setIsTxModalOpen(true);
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setIsTxModalOpen(true);
  };

  const handleDuplicateTransaction = (tx: Transaction) => {
    const newTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}`,
      descricao: `${tx.descricao} (Cópia)`,
      status: 'PENDENTE',
      dataPagamento: undefined,
      criadoEm: new Date().toISOString(),
    };
    updateTransactions([newTx, ...transactions]);
    runFirestoreMutation((u) => upsertTransactionFirestore(u, newTx));
  };

  const handleToggleStatus = (id: string) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    let toggledTx: Transaction | null = null;
    const updated: Transaction[] = transactions.map((t) => {
      if (t.id === id) {
        const nextStatus: TransactionStatus = t.status === 'PAGO' ? 'PENDENTE' : 'PAGO';
        toggledTx = {
          ...t,
          status: nextStatus,
          dataPagamento: nextStatus === 'PAGO' ? todayStr : undefined,
        };
        return toggledTx;
      }
      return t;
    });
    updateTransactions(updated);
    if (toggledTx) {
      const target = toggledTx;
      runFirestoreMutation((u) => toggleTransactionStatusFirestore(u, target));
    }
  };

  const handleSaveTransaction = (
    txData: Omit<Transaction, 'id' | 'criadoEm'> & { id?: string }
  ) => {
    if (txData.id) {
      let updatedTx: Transaction | null = null;
      const updated = transactions.map((t) => {
        if (t.id === txData.id) {
          updatedTx = { ...t, ...txData } as Transaction;
          return updatedTx;
        }
        return t;
      });
      updateTransactions(updated);
      if (updatedTx) {
        const target = updatedTx;
        runFirestoreMutation((u) => upsertTransactionFirestore(u, target));
      }
    } else {
      const newTx: Transaction = {
        ...txData,
        id: `tx-${Date.now()}`,
        criadoEm: new Date().toISOString(),
      };
      updateTransactions([newTx, ...transactions]);
      runFirestoreMutation((u) => upsertTransactionFirestore(u, newTx));
    }
  };

  // Destructive delete transaction with confirmation dialog
  const handleDeleteTransaction = (tx: Transaction) => {
    setDeleteModalState({
      isOpen: true,
      title: 'Excluir Lançamento Financeiro',
      message: `Tem certeza que deseja excluir o lançamento "${tx.descricao}" no valor de ${formatBRL(tx.valor)}? Esta ação não poderá ser desfeita.`,
      itemDetails: `ID: ${tx.id} · Vencimento: ${formatDateBR(tx.dataVencimento)} · CNPJ: ${tx.cnpj}`,
      onConfirm: () => {
        const updated = transactions.filter((t) => t.id !== tx.id);
        updateTransactions(updated);
        runFirestoreMutation((u) => deleteTransactionFirestore(u, tx.id));
        setDeleteModalState((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  // Company CRUD
  const handleSaveCompany = (
    compData: Omit<Company, 'id' | 'criadoEm'> & { id?: string }
  ) => {
    if (compData.id) {
      let updatedComp: Company | null = null;
      const updated = companies.map((c) => {
        if (c.id === compData.id) {
          updatedComp = { ...c, ...compData } as Company;
          return updatedComp;
        }
        return c;
      });
      updateCompanies(updated);
      if (updatedComp) {
        const target = updatedComp;
        runFirestoreMutation((u) => upsertCompanyFirestore(u, target));
      }
    } else {
      const newComp: Company = {
        ...compData,
        id: `emp-${Date.now()}`,
        criadoEm: new Date().toISOString(),
      };
      updateCompanies([...companies, newComp]);
      const defaultAcc: BankAccount = {
        id: `acc-${Date.now()}`,
        empresaId: newComp.id,
        nomeBanco: `${newComp.nomeFantasia} - Caixa Operacional`,
        tipoConta: 'CORRENTE',
        saldoInicial: compData.saldoInicial || 0,
      };
      updateBankAccounts([...bankAccounts, defaultAcc]);
      runFirestoreMutation(async (u) => {
        await upsertCompanyFirestore(u, newComp);
        await upsertBankAccountFirestore(u, defaultAcc);
      });
    }
  };

  const handleDeleteCompany = (comp: Company) => {
    if (companies.length <= 1) {
      alert('O sistema precisa ter ao menos uma empresa cadastrada.');
      return;
    }

    setDeleteModalState({
      isOpen: true,
      title: 'Excluir Empresa / CNPJ',
      message: `Atenção: Você está prestes a excluir o ambiente da empresa "${comp.nomeFantasia}" (CNPJ: ${comp.cnpj}). Todas as contas e lançamentos vinculados a este CNPJ serão removidos permanentemente.`,
      itemDetails: `Razão Social: ${comp.razaoSocial} · CNPJ: ${comp.cnpj}`,
      onConfirm: () => {
        const relatedTxIds = transactions.filter((t) => t.empresaId === comp.id).map((t) => t.id);
        const relatedAccIds = bankAccounts.filter((a) => a.empresaId === comp.id).map((a) => a.id);
        const relatedCatIds = categories.filter((c) => c.empresaId === comp.id).map((c) => c.id);

        const updatedCompanies = companies.filter((c) => c.id !== comp.id);
        const updatedTransactions = transactions.filter((t) => t.empresaId !== comp.id);
        const updatedAccounts = bankAccounts.filter((a) => a.empresaId !== comp.id);
        const updatedCategories = categories.filter((c) => c.empresaId !== comp.id);
        updateCompanies(updatedCompanies);
        updateTransactions(updatedTransactions);
        updateBankAccounts(updatedAccounts);
        setCategories(updatedCategories);
        saveLocalCategories(updatedCategories);
        if (selectedCompanyId === comp.id) {
          handleSelectCompany('ALL');
        }
        runFirestoreMutation((u) =>
          deleteCompanyCascadeFirestore(u, comp.id, relatedTxIds, relatedAccIds, relatedCatIds)
        );
        setDeleteModalState((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleSaveCategory = (catData: Omit<Category, 'id'> & { id?: string }) => {
    if (catData.id) {
      let updatedCat: Category | null = null;
      const updated = categories.map((c) => {
        if (c.id === catData.id) {
          updatedCat = { ...c, ...catData } as Category;
          return updatedCat;
        }
        return c;
      });
      setCategories(updated);
      saveLocalCategories(updated);
      if (updatedCat) {
        const target = updatedCat;
        runFirestoreMutation((u) => upsertCategoryFirestore(u, target));
      }
    } else {
      const newCat: Category = {
        ...catData,
        id: `cat-${Date.now()}`,
      };
      const updated = [...categories, newCat];
      setCategories(updated);
      saveLocalCategories(updated);
      runFirestoreMutation((u) => upsertCategoryFirestore(u, newCat));
    }
  };

  const handleDeleteCategory = (catId: string) => {
    const updated = categories.filter((c) => c.id !== catId);
    setCategories(updated);
    saveLocalCategories(updated);
    runFirestoreMutation((u) => deleteCategoryFirestore(u, catId));
  };

  const handleSaveAccount = (accData: Omit<BankAccount, 'id'> & { id?: string }) => {
    const newAcc: BankAccount = {
      ...accData,
      id: accData.id || `acc-${Date.now()}`,
    };
    const updated = [...bankAccounts, newAcc];
    updateBankAccounts(updated);
    runFirestoreMutation((u) => upsertBankAccountFirestore(u, newAcc));
  };

  const handleDeleteAccount = (acc: BankAccount) => {
    setDeleteModalState({
      isOpen: true,
      title: 'Remover Conta Bancária',
      message: `Deseja remover a conta "${acc.nomeBanco}"?`,
      itemDetails: `Tipo: ${acc.tipoConta} · Saldo Inicial: ${formatBRL(acc.saldoInicial)}`,
      onConfirm: () => {
        updateBankAccounts(bankAccounts.filter((a) => a.id !== acc.id));
        runFirestoreMutation((u) => deleteBankAccountFirestore(u, acc.id));
        setDeleteModalState((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  // System Users CRUD & Auth Session
  const handleRegisterFirstAdmin = (admin: AppUser) => {
    const updated = [admin];
    updateAppUsers(updated);
    setCurrentAppUser(admin);
    runFirestoreMutation((u) => upsertAppUserFirestore(u, admin));
  };

  const handleSaveAppUser = (
    userData: Omit<AppUser, 'id' | 'criadoEm'> & { id?: string }
  ) => {
    if (userData.id) {
      let updatedUser: AppUser | null = null;
      const updated = appUsers.map((u) => {
        if (u.id === userData.id) {
          updatedUser = { ...u, ...userData } as AppUser;
          return updatedUser;
        }
        return u;
      });
      updateAppUsers(updated);
      if (currentAppUser?.id === userData.id) {
        const refreshed = updated.find((u) => u.id === userData.id) || null;
        setCurrentAppUser(refreshed);
      }
      if (updatedUser) {
        const target = updatedUser;
        runFirestoreMutation((u) => upsertAppUserFirestore(u, target));
      }
    } else {
      const newUser: AppUser = {
        ...userData,
        id: `usr-${Date.now()}`,
        criadoEm: new Date().toISOString(),
      };
      updateAppUsers([...appUsers, newUser]);
      runFirestoreMutation((u) => upsertAppUserFirestore(u, newUser));
    }
  };

  const handleDeleteAppUser = (usr: AppUser) => {
    if (currentAppUser?.id === usr.id) {
      alert('Você não pode excluir o usuário que está conectado no momento.');
      return;
    }
    const otherAdmins = appUsers.filter(
      (u) => u.id !== usr.id && u.cargo === 'ADMIN' && u.ativo
    );
    if (usr.cargo === 'ADMIN' && usr.ativo && otherAdmins.length === 0) {
      alert('É obrigatório manter ao menos um administrador ativo no sistema.');
      return;
    }

    setDeleteModalState({
      isOpen: true,
      title: 'Remover Usuário do Sistema',
      message: `Deseja remover o acesso do usuário "${usr.nomeCompleto}" (@${usr.username})?`,
      itemDetails: `Perfil: ${usr.cargo}`,
      onConfirm: () => {
        updateAppUsers(appUsers.filter((u) => u.id !== usr.id));
        runFirestoreMutation((u) => deleteAppUserFirestore(u, usr.id));
        setDeleteModalState((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleSystemLogout = () => {
    setCurrentAppUser(null);
  };

  if (!currentAppUser) {
    return (
      <LoginView
        users={appUsers}
        sheetConfig={sheetConfig}
        googleUser={user}
        driveSpreadsheets={driveSpreadsheets}
        onLoginSuccess={(loggedUser) => setCurrentAppUser(loggedUser)}
        onRegisterFirstAdmin={handleRegisterFirstAdmin}
        onGoogleSignIn={handleSignIn}
        onLoadUsersFromSheet={handleLoadUsersFromSheet}
        onLoadDriveSpreadsheets={handleLoadDriveSpreadsheets}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex">
      {/* Toast Notification */}
      {syncStatusMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-4 py-2.5 rounded-lg shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 duration-200">
          {syncStatusMsg}
        </div>
      )}

      {/* Sidebar on the Left */}
      <Sidebar
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        companies={companies}
        selectedCompanyId={selectedCompanyId}
        onSelectCompany={handleSelectCompany}
        onNewTransaction={() => handleNewTransaction('DESPESA')}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        currentAppUser={currentAppUser}
        onSystemLogout={handleSystemLogout}
      />

      {/* Main Content Area (Offset on lg screens by sidebar width) */}
      <div className="flex-1 lg:pl-72 print:pl-0 flex flex-col min-w-0 min-h-screen">
        <HeaderBar onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)} />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 print:max-w-none print:p-0">
          {currentTab === 'dashboard' && (
            <DashboardView
              companies={companies}
              transactions={transactions}
              selectedCompanyId={selectedCompanyId}
              onNewTransaction={handleNewTransaction}
              onPayTransaction={handleToggleStatus}
              onSelectCompany={handleSelectCompany}
              onViewTransactions={() => setCurrentTab('transactions')}
            />
          )}

          {currentTab === 'transactions' && (
            <TransactionsView
              companies={companies}
              transactions={transactions}
              categories={categories}
              bankAccounts={bankAccounts}
              selectedCompanyId={selectedCompanyId}
              onNewTransaction={handleNewTransaction}
              onEditTransaction={handleEditTransaction}
              onDuplicateTransaction={handleDuplicateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onToggleStatus={handleToggleStatus}
            />
          )}

          {currentTab === 'reports' && (
            <ReportsView
              companies={companies}
              transactions={transactions}
              categories={categories}
              selectedCompanyId={selectedCompanyId}
              onSelectCompany={handleSelectCompany}
            />
          )}

          {currentTab === 'prestacao_contas' && (
            <PrestacaoContasView
              companies={companies}
              transactions={transactions}
              selectedCompanyId={selectedCompanyId}
            />
          )}

          {currentTab === 'settings' && (
            <SettingsView
              companies={companies}
              categories={categories}
              bankAccounts={bankAccounts}
              transactions={transactions}
              onSaveCompany={handleSaveCompany}
              onDeleteCompany={handleDeleteCompany}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              onSaveAccount={handleSaveAccount}
              onDeleteAccount={handleDeleteAccount}
              appUsers={appUsers}
              currentAppUser={currentAppUser}
              onSaveAppUser={handleSaveAppUser}
              onDeleteAppUser={handleDeleteAppUser}
              sheetConfig={sheetConfig}
              googleUser={user}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onSyncFirebase={handleSyncFirebase}
              onPullFirebase={handlePullFirebase}
              isSyncingFirebase={isSyncingFirebase}
              onSyncSheets={handleSyncSheets}
              onCreateSpreadsheet={handleCreateSpreadsheet}
              onSelectExistingSheet={handleSelectExistingSheet}
              driveSpreadsheets={driveSpreadsheets}
              onLoadDriveSpreadsheets={handleLoadDriveSpreadsheets}
              requestedSubTab={settingsSubTab}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="no-print mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 px-6 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            <span>Gestão Financeira Multi-CNPJ</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Google Planilhas como Banco de Dados Integrado</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            {companies.length} Empresas · {transactions.length} Lançamentos · BRL (R$)
          </div>
        </footer>
      </div>

      {/* Transaction Modal (New / Edit) */}
      <TransactionModal
        isOpen={isTxModalOpen}
        onClose={() => setIsTxModalOpen(false)}
        onSave={handleSaveTransaction}
        companies={companies}
        categories={categories}
        bankAccounts={bankAccounts}
        initialData={editingTransaction}
        defaultEmpresaId={selectedCompanyId}
        defaultTipo={txModalDefaultTipo}
      />

      {/* Destructive Confirm Modal */}
      <DeleteConfirmModal
        isOpen={deleteModalState.isOpen}
        title={deleteModalState.title}
        message={deleteModalState.message}
        itemDetails={deleteModalState.itemDetails}
        onConfirm={deleteModalState.onConfirm}
        onCancel={() => setDeleteModalState((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
