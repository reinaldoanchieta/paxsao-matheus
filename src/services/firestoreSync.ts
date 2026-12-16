import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  AppUser,
  BankAccount,
  Category,
  Company,
  DREGroup,
  PaymentMethod,
  RegimeTributario,
  Transaction,
  TransactionStatus,
  TransactionType,
  UserRole,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_10_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const REGIMES: RegimeTributario[] = ['Simples Nacional', 'Lucro Presumido', 'Lucro Real', 'MEI'];
const DRE_GROUPS: DREGroup[] = [
  'RECEITA_BRUTA',
  'DEDUCAO_RECEITA',
  'CUSTO_OPERACIONAL',
  'DESPESA_ADMINISTRATIVA',
  'DESPESA_COMERCIAL',
  'DESPESA_PESSOAL',
  'DESPESA_TRIBUTARIA',
  'DESPESA_FINANCEIRA',
  'OUTRAS',
];
const BANK_TYPES: BankAccount['tipoConta'][] = ['CORRENTE', 'POUPANCA', 'INVESTIMENTO', 'CAIXA_FISICO'];
const TX_TYPES: TransactionType[] = ['RECEITA', 'DESPESA'];
const TX_STATUSES: TransactionStatus[] = ['PAGO', 'PENDENTE', 'ATRASADO', 'CANCELADO'];
const PAYMENT_METHODS: PaymentMethod[] = [
  'PIX',
  'BOLETO',
  'CARTAO_CREDITO',
  'CARTAO_DEBITO',
  'TED',
  'DINHEIRO',
  'OUTRO',
];
const USER_ROLES: UserRole[] = ['ADMIN', 'GERENTE', 'OPERADOR'];

let ensuredWorkspaceUid: string | null = null;

export function resetWorkspaceCache() {
  ensuredWorkspaceUid = null;
}

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 128);
  if (cleaned && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

function truncateStr(val: unknown, maxLen: number, fallback = ''): string {
  const trimmed = String(val ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function optionalStr(val: unknown, maxLen: number): string | undefined {
  const trimmed = String(val ?? '').trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function toIsoDate10(val: unknown): string {
  const s = String(val ?? '').trim().slice(0, 10);
  if (DATE_10_REGEX.test(s)) return s;
  return new Date().toISOString().slice(0, 10);
}

function optionalIsoDate10(val: unknown): string | undefined {
  const s = String(val ?? '').trim().slice(0, 10);
  if (DATE_10_REGEX.test(s)) return s;
  return undefined;
}

function ensureEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(val as T) ? (val as T) : fallback;
}

function buildCompanyFields(
  uid: string,
  comp: Company,
  forUpdate: boolean
): Record<string, unknown> {
  const rawCnpj = truncateStr(comp.cnpj, 18, '00.000.000/0001-00');
  const cnpj = rawCnpj.length >= 14 ? rawCnpj : rawCnpj.padEnd(14, '0');
  const corTemaRaw = truncateStr(comp.corTema, 20, '#2563EB');
  const corTema = corTemaRaw.length >= 4 ? corTemaRaw : '#2563EB';

  const payload: Record<string, unknown> = {
    cnpj,
    razaoSocial: truncateStr(comp.razaoSocial, 200, 'Empresa'),
    nomeFantasia: truncateStr(comp.nomeFantasia, 200, 'Empresa'),
    regimeTributario: ensureEnum(comp.regimeTributario, REGIMES, 'Simples Nacional'),
    segmento: truncateStr(comp.segmento, 120, 'Serviços'),
    corTema,
    saldoInicial: Number.isFinite(Number(comp.saldoInicial)) ? Number(comp.saldoInicial) : 0,
  };

  if (!forUpdate) {
    payload.ownerId = uid;
    payload.criadoEm = truncateStr(comp.criadoEm, 40, new Date().toISOString());
  }

  const optFields: Array<[string, string | undefined]> = [
    ['inscricaoEstadual', optionalStr(comp.inscricaoEstadual, 40)],
    ['inscricaoMunicipal', optionalStr(comp.inscricaoMunicipal, 40)],
    ['telefone', optionalStr(comp.telefone, 30)],
    ['email', optionalStr(comp.email, 160)],
    ['logoUrl', optionalStr(comp.logoUrl, 500)],
  ];

  for (const [key, val] of optFields) {
    if (val !== undefined) {
      payload[key] = val;
    } else if (forUpdate) {
      payload[key] = deleteField();
    }
  }

  return payload;
}

function buildCategoryFields(
  uid: string,
  cat: Category,
  forUpdate: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    nome: truncateStr(cat.nome, 120, 'Categoria'),
    tipo: ensureEnum(cat.tipo, TX_TYPES, 'DESPESA'),
    grupoDRE: ensureEnum(cat.grupoDRE, DRE_GROUPS, 'OUTRAS'),
  };

  if (!forUpdate) {
    payload.ownerId = uid;
  }

  const empresaId = optionalStr(cat.empresaId, 128);
  const cor = optionalStr(cat.cor, 20);

  if (empresaId !== undefined) {
    payload.empresaId = sanitizeId(empresaId, 'emp');
  } else if (forUpdate) {
    payload.empresaId = deleteField();
  }

  if (cor !== undefined) {
    payload.cor = cor;
  } else if (forUpdate) {
    payload.cor = deleteField();
  }

  return payload;
}

function buildBankAccountFields(
  uid: string,
  acc: BankAccount,
  forUpdate: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    empresaId: sanitizeId(acc.empresaId, 'emp'),
    nomeBanco: truncateStr(acc.nomeBanco, 140, 'Conta Bancária'),
    tipoConta: ensureEnum(acc.tipoConta, BANK_TYPES, 'CORRENTE'),
    saldoInicial: Number.isFinite(Number(acc.saldoInicial)) ? Number(acc.saldoInicial) : 0,
  };

  if (!forUpdate) {
    payload.ownerId = uid;
  }

  const agencia = optionalStr(acc.agencia, 20);
  const numeroConta = optionalStr(acc.numeroConta, 40);

  if (agencia !== undefined) {
    payload.agencia = agencia;
  } else if (forUpdate) {
    payload.agencia = deleteField();
  }

  if (numeroConta !== undefined) {
    payload.numeroConta = numeroConta;
  } else if (forUpdate) {
    payload.numeroConta = deleteField();
  }

  return payload;
}

function buildTransactionFields(
  uid: string,
  tx: Transaction,
  forUpdate: boolean
): Record<string, unknown> {
  const rawValor = Number(tx.valor);
  const payload: Record<string, unknown> = {
    empresaId: sanitizeId(tx.empresaId, 'emp'),
    cnpj: truncateStr(tx.cnpj, 18, '00.000.000/0001-00'),
    tipo: ensureEnum(tx.tipo, TX_TYPES, 'DESPESA'),
    descricao: truncateStr(tx.descricao, 250, ''),
    categoria: truncateStr(tx.categoria, 120, 'Outras'),
    centroDeCusto: truncateStr(tx.centroDeCusto, 120, ''),
    valor: Number.isFinite(rawValor) ? Math.max(0, rawValor) : 0,
    dataVencimento: toIsoDate10(tx.dataVencimento),
    dataCompetencia: toIsoDate10(tx.dataCompetencia),
    status: ensureEnum(tx.status, TX_STATUSES, 'PENDENTE'),
    formaPagamento: ensureEnum(tx.formaPagamento, PAYMENT_METHODS, 'OUTRO'),
    contaBancaria: truncateStr(tx.contaBancaria, 140, ''),
    favorecidoCliente: truncateStr(tx.favorecidoCliente, 160, ''),
  };

  if (!forUpdate) {
    payload.ownerId = uid;
    payload.criadoEm = truncateStr(tx.criadoEm, 40, new Date().toISOString());
  }

  const optFields: Array<[string, string | undefined]> = [
    ['dataPagamento', optionalIsoDate10(tx.dataPagamento)],
    ['numeroDocumento', optionalStr(tx.numeroDocumento, 80)],
    ['observacoes', optionalStr(tx.observacoes, 500)],
  ];

  for (const [key, val] of optFields) {
    if (val !== undefined) {
      payload[key] = val;
    } else if (forUpdate) {
      payload[key] = deleteField();
    }
  }

  return payload;
}

function buildAppUserFields(
  uid: string,
  usr: AppUser,
  forUpdate: boolean
): Record<string, unknown> {
  const cleanUsername = truncateStr(usr.username, 60, 'usuario')
    .toLowerCase()
    .replace(/[^a-zA-Z0-9_.-]/g, '_');
  const username = cleanUsername.length >= 3 ? cleanUsername : cleanUsername.padEnd(3, '0');
  const rawHash = truncateStr(usr.senhaHash, 256, '');
  const senhaHash = rawHash.length >= 32 ? rawHash : rawHash.padEnd(32, '0');

  const payload: Record<string, unknown> = {
    username,
    nomeCompleto: truncateStr(usr.nomeCompleto, 140, 'Usuário'),
    cargo: ensureEnum(usr.cargo, USER_ROLES, 'OPERADOR'),
    senhaHash,
    ativo: Boolean(usr.ativo),
  };

  if (!forUpdate) {
    payload.ownerId = uid;
    payload.criadoEm = truncateStr(usr.criadoEm, 40, new Date().toISOString());
  }

  return payload;
}

export async function ensureUserWorkspace(firebaseUser: User): Promise<void> {
  const uid = firebaseUser.uid;
  if (!uid || !firebaseUser.emailVerified) return;
  if (ensuredWorkspaceUid === uid) return;

  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const email = truncateStr(firebaseUser.email, 200, `${uid}@firebase.local`);
  const displayName = optionalStr(firebaseUser.displayName, 120);

  if (!snap.exists()) {
    try {
      await setDoc(docRef, {
        ownerId: uid,
        email,
        ...(displayName !== undefined ? { displayName } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      ensuredWorkspaceUid = uid;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const existing = snap.data();
    const needsUpdate =
      existing.email !== email ||
      (displayName !== undefined && existing.displayName !== displayName);
    if (needsUpdate) {
      try {
        await updateDoc(docRef, {
          email,
          displayName: displayName !== undefined ? displayName : deleteField(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    ensuredWorkspaceUid = uid;
  }
}

export interface WorkspaceDataSnapshot {
  companies: Company[];
  categories: Category[];
  bankAccounts: BankAccount[];
  transactions: Transaction[];
  appUsers: AppUser[];
}

export async function loadWorkspaceFromFirestore(
  firebaseUser: User
): Promise<WorkspaceDataSnapshot> {
  const uid = firebaseUser.uid;
  await ensureUserWorkspace(firebaseUser);

  const loadSubcollection = async <T>(
    subName: string,
    mapper: (id: string, data: Record<string, any>) => T
  ): Promise<T[]> => {
    const path = `users/${uid}/${subName}`;
    try {
      const q = query(
        collection(db, path),
        where('ownerId', '==', uid),
        limit(500)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapper(d.id, d.data()));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [companies, categories, bankAccounts, transactions, appUsers] = await Promise.all([
    loadSubcollection<Company>('companies', (id, d) => ({
      id,
      cnpj: d.cnpj,
      razaoSocial: d.razaoSocial,
      nomeFantasia: d.nomeFantasia,
      regimeTributario: d.regimeTributario,
      segmento: d.segmento,
      ...(d.inscricaoEstadual !== undefined ? { inscricaoEstadual: d.inscricaoEstadual } : {}),
      ...(d.inscricaoMunicipal !== undefined ? { inscricaoMunicipal: d.inscricaoMunicipal } : {}),
      ...(d.telefone !== undefined ? { telefone: d.telefone } : {}),
      ...(d.email !== undefined ? { email: d.email } : {}),
      corTema: d.corTema,
      ...(d.logoUrl !== undefined ? { logoUrl: d.logoUrl } : {}),
      ...(d.saldoInicial !== undefined ? { saldoInicial: Number(d.saldoInicial) } : {}),
      criadoEm: d.criadoEm,
    })),
    loadSubcollection<Category>('categories', (id, d) => ({
      id,
      ...(d.empresaId !== undefined ? { empresaId: d.empresaId } : {}),
      nome: d.nome,
      tipo: d.tipo,
      grupoDRE: d.grupoDRE,
      ...(d.cor !== undefined ? { cor: d.cor } : {}),
    })),
    loadSubcollection<BankAccount>('bankAccounts', (id, d) => ({
      id,
      empresaId: d.empresaId,
      nomeBanco: d.nomeBanco,
      tipoConta: d.tipoConta,
      ...(d.agencia !== undefined ? { agencia: d.agencia } : {}),
      ...(d.numeroConta !== undefined ? { numeroConta: d.numeroConta } : {}),
      saldoInicial: Number(d.saldoInicial) || 0,
    })),
    loadSubcollection<Transaction>('transactions', (id, d) => ({
      id,
      empresaId: d.empresaId,
      cnpj: d.cnpj,
      tipo: d.tipo,
      descricao: d.descricao,
      categoria: d.categoria,
      centroDeCusto: d.centroDeCusto,
      valor: Number(d.valor) || 0,
      dataVencimento: d.dataVencimento,
      dataCompetencia: d.dataCompetencia,
      ...(d.dataPagamento !== undefined ? { dataPagamento: d.dataPagamento } : {}),
      status: d.status,
      formaPagamento: d.formaPagamento,
      contaBancaria: d.contaBancaria,
      favorecidoCliente: d.favorecidoCliente,
      ...(d.numeroDocumento !== undefined ? { numeroDocumento: d.numeroDocumento } : {}),
      ...(d.observacoes !== undefined ? { observacoes: d.observacoes } : {}),
      criadoEm: d.criadoEm,
    })),
    loadSubcollection<AppUser>('appUsers', (id, d) => ({
      id,
      username: d.username,
      nomeCompleto: d.nomeCompleto,
      cargo: d.cargo,
      senhaHash: d.senhaHash,
      ativo: Boolean(d.ativo),
      criadoEm: d.criadoEm,
    })),
  ]);

  return {
    companies,
    categories,
    bankAccounts,
    transactions,
    appUsers,
  };
}

async function upsertSubDoc(
  firebaseUser: User,
  subName: string,
  docId: string,
  createData: Record<string, unknown>,
  updateData: Record<string, unknown>
): Promise<void> {
  await ensureUserWorkspace(firebaseUser);
  const uid = firebaseUser.uid;
  const safeId = sanitizeId(docId, subName.slice(0, 3));
  const path = `users/${uid}/${subName}/${safeId}`;
  const docRef = doc(db, path);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(docRef, {
        ...createData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(docRef, {
        ...updateData,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

async function deleteSubDoc(firebaseUser: User, subName: string, docId: string): Promise<void> {
  const uid = firebaseUser.uid;
  const safeId = sanitizeId(docId, subName.slice(0, 3));
  const path = `users/${uid}/${subName}/${safeId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCompanyFirestore(firebaseUser: User, company: Company): Promise<void> {
  await upsertSubDoc(
    firebaseUser,
    'companies',
    company.id,
    buildCompanyFields(firebaseUser.uid, company, false),
    buildCompanyFields(firebaseUser.uid, company, true)
  );
}

export async function deleteCompanyCascadeFirestore(
  firebaseUser: User,
  companyId: string,
  relatedTransactionIds: string[],
  relatedAccountIds: string[],
  relatedCategoryIds: string[]
): Promise<void> {
  const safeCompId = sanitizeId(companyId, 'emp');
  const ops: Array<() => Promise<void>> = [
    () => deleteSubDoc(firebaseUser, 'companies', safeCompId),
    ...relatedTransactionIds.map((id) => () => deleteSubDoc(firebaseUser, 'transactions', id)),
    ...relatedAccountIds.map((id) => () => deleteSubDoc(firebaseUser, 'bankAccounts', id)),
    ...relatedCategoryIds.map((id) => () => deleteSubDoc(firebaseUser, 'categories', id)),
  ];
  const batchSize = 15;
  for (let i = 0; i < ops.length; i += batchSize) {
    await Promise.all(ops.slice(i, i + batchSize).map((fn) => fn()));
  }
}

export async function upsertCategoryFirestore(firebaseUser: User, category: Category): Promise<void> {
  await upsertSubDoc(
    firebaseUser,
    'categories',
    category.id,
    buildCategoryFields(firebaseUser.uid, category, false),
    buildCategoryFields(firebaseUser.uid, category, true)
  );
}

export async function deleteCategoryFirestore(firebaseUser: User, categoryId: string): Promise<void> {
  await deleteSubDoc(firebaseUser, 'categories', categoryId);
}

export async function upsertBankAccountFirestore(
  firebaseUser: User,
  account: BankAccount
): Promise<void> {
  await upsertSubDoc(
    firebaseUser,
    'bankAccounts',
    account.id,
    buildBankAccountFields(firebaseUser.uid, account, false),
    buildBankAccountFields(firebaseUser.uid, account, true)
  );
}

export async function deleteBankAccountFirestore(
  firebaseUser: User,
  accountId: string
): Promise<void> {
  await deleteSubDoc(firebaseUser, 'bankAccounts', accountId);
}

export async function upsertTransactionFirestore(
  firebaseUser: User,
  tx: Transaction
): Promise<void> {
  await upsertSubDoc(
    firebaseUser,
    'transactions',
    tx.id,
    buildTransactionFields(firebaseUser.uid, tx, false),
    buildTransactionFields(firebaseUser.uid, tx, true)
  );
}

export async function toggleTransactionStatusFirestore(
  firebaseUser: User,
  tx: Transaction
): Promise<void> {
  await ensureUserWorkspace(firebaseUser);
  const uid = firebaseUser.uid;
  const safeId = sanitizeId(tx.id, 'tx');
  const path = `users/${uid}/transactions/${safeId}`;
  const docRef = doc(db, path);

  let snap;
  try {
    snap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(docRef, {
        ...buildTransactionFields(uid, tx, false),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const dataPagamento = optionalIsoDate10(tx.dataPagamento);
    try {
      await updateDoc(docRef, {
        status: ensureEnum(tx.status, TX_STATUSES, 'PENDENTE'),
        dataPagamento: dataPagamento !== undefined ? dataPagamento : deleteField(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function deleteTransactionFirestore(
  firebaseUser: User,
  txId: string
): Promise<void> {
  await deleteSubDoc(firebaseUser, 'transactions', txId);
}

export async function upsertAppUserFirestore(firebaseUser: User, appUser: AppUser): Promise<void> {
  await upsertSubDoc(
    firebaseUser,
    'appUsers',
    appUser.id,
    buildAppUserFields(firebaseUser.uid, appUser, false),
    buildAppUserFields(firebaseUser.uid, appUser, true)
  );
}

export async function deleteAppUserFirestore(
  firebaseUser: User,
  appUserId: string
): Promise<void> {
  await deleteSubDoc(firebaseUser, 'appUsers', appUserId);
}

export async function syncAllToFirestore(
  firebaseUser: User,
  data: WorkspaceDataSnapshot
): Promise<number> {
  await ensureUserWorkspace(firebaseUser);
  const uid = firebaseUser.uid;

  const getExistingIds = async (subName: string): Promise<Set<string>> => {
    const path = `users/${uid}/${subName}`;
    try {
      const q = query(collection(db, path), where('ownerId', '==', uid), limit(500));
      const snap = await getDocs(q);
      return new Set(snap.docs.map((d) => d.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [existingComp, existingCat, existingAcc, existingTx, existingUsr] = await Promise.all([
    getExistingIds('companies'),
    getExistingIds('categories'),
    getExistingIds('bankAccounts'),
    getExistingIds('transactions'),
    getExistingIds('appUsers'),
  ]);

  type BatchOp = {
    path: string;
    isUpdate: boolean;
    createData: Record<string, unknown>;
    updateData: Record<string, unknown>;
  };

  const operations: BatchOp[] = [];

  for (const comp of data.companies) {
    const safeId = sanitizeId(comp.id, 'emp');
    operations.push({
      path: `users/${uid}/companies/${safeId}`,
      isUpdate: existingComp.has(safeId),
      createData: buildCompanyFields(uid, comp, false),
      updateData: buildCompanyFields(uid, comp, true),
    });
  }

  for (const cat of data.categories) {
    const safeId = sanitizeId(cat.id, 'cat');
    operations.push({
      path: `users/${uid}/categories/${safeId}`,
      isUpdate: existingCat.has(safeId),
      createData: buildCategoryFields(uid, cat, false),
      updateData: buildCategoryFields(uid, cat, true),
    });
  }

  for (const acc of data.bankAccounts) {
    const safeId = sanitizeId(acc.id, 'acc');
    operations.push({
      path: `users/${uid}/bankAccounts/${safeId}`,
      isUpdate: existingAcc.has(safeId),
      createData: buildBankAccountFields(uid, acc, false),
      updateData: buildBankAccountFields(uid, acc, true),
    });
  }

  for (const tx of data.transactions) {
    const safeId = sanitizeId(tx.id, 'tx');
    operations.push({
      path: `users/${uid}/transactions/${safeId}`,
      isUpdate: existingTx.has(safeId),
      createData: buildTransactionFields(uid, tx, false),
      updateData: buildTransactionFields(uid, tx, true),
    });
  }

  for (const usr of data.appUsers) {
    const safeId = sanitizeId(usr.id, 'usr');
    operations.push({
      path: `users/${uid}/appUsers/${safeId}`,
      isUpdate: existingUsr.has(safeId),
      createData: buildAppUserFields(uid, usr, false),
      updateData: buildAppUserFields(uid, usr, true),
    });
  }

  const chunkSize = 400;
  for (let i = 0; i < operations.length; i += chunkSize) {
    const chunk = operations.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const ref = doc(db, op.path);
      if (op.isUpdate) {
        batch.update(ref, { ...op.updateData, updatedAt: serverTimestamp() });
      } else {
        batch.set(ref, {
          ...op.createData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }

  return operations.length;
}
