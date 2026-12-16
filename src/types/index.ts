export type RegimeTributario = 'Simples Nacional' | 'Lucro Presumido' | 'Lucro Real' | 'MEI';

export interface Company {
  id: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  regimeTributario: RegimeTributario;
  segmento: string;
  inscricaoEstadual?: string;
  inscricaoMunicipal?: string;
  telefone?: string;
  email?: string;
  corTema: string;
  logoUrl?: string;
  saldoInicial?: number;
  criadoEm: string;
}

export type TransactionType = 'RECEITA' | 'DESPESA';
export type TransactionStatus = 'PAGO' | 'PENDENTE' | 'ATRASADO' | 'CANCELADO';
export type PaymentMethod = 'PIX' | 'BOLETO' | 'CARTAO_CREDITO' | 'CARTAO_DEBITO' | 'TED' | 'DINHEIRO' | 'OUTRO';

export type DREGroup = 
  | 'RECEITA_BRUTA'
  | 'DEDUCAO_RECEITA'
  | 'CUSTO_OPERACIONAL'
  | 'DESPESA_ADMINISTRATIVA'
  | 'DESPESA_COMERCIAL'
  | 'DESPESA_PESSOAL'
  | 'DESPESA_TRIBUTARIA'
  | 'DESPESA_FINANCEIRA'
  | 'OUTRAS';

export interface Category {
  id: string;
  empresaId?: string; // se undefined, é global
  nome: string;
  tipo: TransactionType;
  grupoDRE: DREGroup;
  cor?: string;
}

export interface BankAccount {
  id: string;
  empresaId: string;
  nomeBanco: string;
  tipoConta: 'CORRENTE' | 'POUPANCA' | 'INVESTIMENTO' | 'CAIXA_FISICO';
  agencia?: string;
  numeroConta?: string;
  saldoInicial: number;
}

export interface Transaction {
  id: string;
  empresaId: string;
  cnpj: string;
  tipo: TransactionType;
  descricao: string;
  categoria: string;
  centroDeCusto: string;
  valor: number;
  dataVencimento: string; // YYYY-MM-DD
  dataCompetencia: string; // YYYY-MM-DD
  dataPagamento?: string; // YYYY-MM-DD
  status: TransactionStatus;
  formaPagamento: PaymentMethod;
  contaBancaria: string;
  favorecidoCliente: string;
  numeroDocumento?: string;
  observacoes?: string;
  criadoEm: string;
}

export interface GoogleSheetConfig {
  spreadsheetId: string | null;
  spreadsheetUrl: string | null;
  spreadsheetTitle: string;
  lastSyncTime: string | null;
  isSyncing: boolean;
  syncError: string | null;
}

export type UserRole = 'ADMIN' | 'GERENTE' | 'OPERADOR';

export interface AppUser {
  id: string;
  username: string;
  nomeCompleto: string;
  cargo: UserRole;
  senhaHash: string;
  ativo: boolean;
  criadoEm: string;
}

