import { Company, Transaction, BankAccount, Category, GoogleSheetConfig, AppUser } from '../types';

const STORAGE_KEYS = {
  COMPANIES: 'pax_finance_companies',
  TRANSACTIONS: 'pax_finance_transactions',
  ACCOUNTS: 'pax_finance_accounts',
  CATEGORIES: 'pax_finance_categories',
  USERS: 'pax_finance_users',
  SHEET_CONFIG: 'pax_finance_sheet_config',
  SELECTED_COMPANY: 'pax_finance_selected_company',
  MIGRATION_V2: 'pax_finance_mig_v2_lanchonete',
};

export const INITIAL_COMPANIES: Company[] = [
  {
    id: 'emp-1',
    cnpj: '14.285.912/0001-44',
    razaoSocial: 'Pax São Matheus Planos de Assistência e Serviços Ltda',
    nomeFantasia: 'Pax São Matheus - Planos & Assistência',
    regimeTributario: 'Simples Nacional',
    segmento: 'Planos Assistenciais & Convênios',
    inscricaoEstadual: 'ISENTO',
    inscricaoMunicipal: '984512-0',
    telefone: '(27) 3763-1200',
    email: 'financeiro@paxsaomatheus.com.br',
    corTema: '#059669',
    saldoInicial: 45000,
    criadoEm: '2026-01-10T10:00:00Z',
  },
  {
    id: 'emp-2',
    cnpj: '28.914.731/0001-08',
    razaoSocial: 'São Matheus Centro Médico e Odontológico Ltda',
    nomeFantasia: 'Clínica & Centro Médico São Matheus',
    regimeTributario: 'Lucro Presumido',
    segmento: 'Serviços Médicos, Odontologia & Diagnóstico',
    inscricaoEstadual: 'ISENTO',
    inscricaoMunicipal: '451280-4',
    telefone: '(27) 3763-8890',
    email: 'clinica@paxsaomatheus.com.br',
    corTema: '#2563EB',
    saldoInicial: 68500,
    criadoEm: '2026-01-15T10:00:00Z',
  },
  {
    id: 'emp-3',
    cnpj: '35.102.844/0001-92',
    razaoSocial: 'SM Memorial Parque e Crematório Ltda',
    nomeFantasia: 'Memorial Parque São Matheus',
    regimeTributario: 'Simples Nacional',
    segmento: 'Crematório e Serviços Cemiteriais',
    inscricaoEstadual: 'ISENTO',
    inscricaoMunicipal: '312984-7',
    telefone: '(27) 3767-4000',
    email: 'memorial@paxsaomatheus.com.br',
    corTema: '#7C3AED',
    saldoInicial: 32000,
    criadoEm: '2026-02-01T10:00:00Z',
  },
  {
    id: 'emp-lanchonete',
    cnpj: '42.789.315/0001-00',
    razaoSocial: 'Lanchonete e Cafeteria São Matheus Ltda',
    nomeFantasia: 'Lanchonete São Matheus',
    regimeTributario: 'Simples Nacional',
    segmento: 'Lanchonete, Cafeteria & Alimentação',
    inscricaoEstadual: '083.412.905',
    inscricaoMunicipal: '519204-2',
    telefone: '(27) 3763-4410',
    email: 'lanchonete@paxsaomatheus.com.br',
    corTema: '#F59E0B',
    saldoInicial: 12500,
    criadoEm: '2026-03-01T10:00:00Z',
  },
];

export const INITIAL_CATEGORIES: Category[] = [
  // Empresa 1: Pax São Matheus - Planos & Assistência
  { id: 'cat-1', empresaId: 'emp-1', nome: 'Mensalidades de Planos', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#059669' },
  { id: 'cat-5', empresaId: 'emp-1', nome: 'Rendimentos Financeiros', tipo: 'RECEITA', grupoDRE: 'OUTRAS', cor: '#10B981' },
  { id: 'cat-6', empresaId: 'emp-1', nome: 'Simples Nacional (DAS) / ISS', tipo: 'DESPESA', grupoDRE: 'DEDUCAO_RECEITA', cor: '#DC2626' },
  { id: 'cat-7', empresaId: 'emp-1', nome: 'Fornecedores de Urnas e Materiais', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#EA580C' },
  { id: 'cat-9', empresaId: 'emp-1', nome: 'Folha de Pagamento & Pró-Labore', tipo: 'DESPESA', grupoDRE: 'DESPESA_PESSOAL', cor: '#C026D3' },
  { id: 'cat-10', empresaId: 'emp-1', nome: 'Encargos Trabalhistas (INSS/FGTS)', tipo: 'DESPESA', grupoDRE: 'DESPESA_PESSOAL', cor: '#9333EA' },
  { id: 'cat-11', empresaId: 'emp-1', nome: 'Aluguel & Condomínio Sedes', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#64748B' },
  { id: 'cat-12', empresaId: 'emp-1', nome: 'Energia Elétrica, Água e Internet', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#475569' },
  { id: 'cat-13', empresaId: 'emp-1', nome: 'Sistemas, TI e Hospedagem', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#2563EB' },
  { id: 'cat-14', empresaId: 'emp-1', nome: 'Combustível e Manutenção da Frota', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#D97706' },
  { id: 'cat-15', empresaId: 'emp-1', nome: 'Marketing, Publicidade e Rádio', tipo: 'DESPESA', grupoDRE: 'DESPESA_COMERCIAL', cor: '#F59E0B' },
  { id: 'cat-16', empresaId: 'emp-1', nome: 'Tarifas Bancárias e Boletos', tipo: 'DESPESA', grupoDRE: 'DESPESA_FINANCEIRA', cor: '#78716C' },

  // Empresa 2: Clínica & Centro Médico São Matheus
  { id: 'cat-2', empresaId: 'emp-2', nome: 'Consultas & Procedimentos Médicos', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#0284C7' },
  { id: 'cat-8', empresaId: 'emp-2', nome: 'Insumos Médicos e Laboratoriais', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#E11D48' },
  { id: 'cat-201', empresaId: 'emp-2', nome: 'Honorários Médicos e Plantões', tipo: 'DESPESA', grupoDRE: 'DESPESA_PESSOAL', cor: '#7C3AED' },
  { id: 'cat-202', empresaId: 'emp-2', nome: 'Impostos & ISS Clínica', tipo: 'DESPESA', grupoDRE: 'DEDUCAO_RECEITA', cor: '#DC2626' },
  { id: 'cat-203', empresaId: 'emp-2', nome: 'Energia, Água e Manutenção Clínica', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#475569' },

  // Empresa 3: Memorial Parque São Matheus
  { id: 'cat-3', empresaId: 'emp-3', nome: 'Serviços de Velório e Cremação', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#7C3AED' },
  { id: 'cat-4', empresaId: 'emp-3', nome: 'Venda de Jazigos & Urnas', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#D97706' },
  { id: 'cat-301', empresaId: 'emp-3', nome: 'Manutenção e Paisagismo Memorial', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#059669' },
  { id: 'cat-302', empresaId: 'emp-3', nome: 'Energia, Água e Segurança Memorial', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#475569' },

  // Empresa 4 (Nova): Lanchonete São Matheus
  { id: 'cat-401', empresaId: 'emp-lanchonete', nome: 'Venda de Lanches, Salgados e Porções', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#F59E0B' },
  { id: 'cat-402', empresaId: 'emp-lanchonete', nome: 'Venda de Cafés, Sucos e Bebidas', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#0284C7' },
  { id: 'cat-403', empresaId: 'emp-lanchonete', nome: 'Pedidos Delivery & Balcão', tipo: 'RECEITA', grupoDRE: 'RECEITA_BRUTA', cor: '#10B981' },
  { id: 'cat-404', empresaId: 'emp-lanchonete', nome: 'Compra de Insumos (Pães, Carnes, Frios)', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#EA580C' },
  { id: 'cat-405', empresaId: 'emp-lanchonete', nome: 'Reposição de Bebidas e Refrigerantes', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#DC2626' },
  { id: 'cat-406', empresaId: 'emp-lanchonete', nome: 'Embalagens, Guardanapos e Descartáveis', tipo: 'DESPESA', grupoDRE: 'CUSTO_OPERACIONAL', cor: '#D97706' },
  { id: 'cat-407', empresaId: 'emp-lanchonete', nome: 'Gás de Cozinha, Energia e Água', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#475569' },
  { id: 'cat-408', empresaId: 'emp-lanchonete', nome: 'Salários Balconistas e Chapeiro', tipo: 'DESPESA', grupoDRE: 'DESPESA_PESSOAL', cor: '#9333EA' },
  { id: 'cat-409', empresaId: 'emp-lanchonete', nome: 'Aluguel Ponto Comercial Lanchonete', tipo: 'DESPESA', grupoDRE: 'DESPESA_ADMINISTRATIVA', cor: '#64748B' },
  { id: 'cat-410', empresaId: 'emp-lanchonete', nome: 'Simples Nacional (DAS) Lanchonete', tipo: 'DESPESA', grupoDRE: 'DEDUCAO_RECEITA', cor: '#E11D48' },
  { id: 'cat-411', empresaId: 'emp-lanchonete', nome: 'Taxas Maquininha, PIX e Apps', tipo: 'DESPESA', grupoDRE: 'DESPESA_FINANCEIRA', cor: '#78716C' },
];

export const INITIAL_BANK_ACCOUNTS: BankAccount[] = [
  { id: 'acc-1', empresaId: 'emp-1', nomeBanco: 'Banco do Brasil - CC 14502-3', tipoConta: 'CORRENTE', agencia: '0189', numeroConta: '14502-3', saldoInicial: 28000 },
  { id: 'acc-2', empresaId: 'emp-1', nomeBanco: 'Sicoob Cooperativa - CC 4410-9', tipoConta: 'CORRENTE', agencia: '3201', numeroConta: '4410-9', saldoInicial: 17000 },
  { id: 'acc-3', empresaId: 'emp-2', nomeBanco: 'Itaú Unibanco - CC 98210-5', tipoConta: 'CORRENTE', agencia: '0412', numeroConta: '98210-5', saldoInicial: 45000 },
  { id: 'acc-4', empresaId: 'emp-2', nomeBanco: 'Santander Empresas - CC 33021-8', tipoConta: 'CORRENTE', agencia: '1240', numeroConta: '33021-8', saldoInicial: 23500 },
  { id: 'acc-5', empresaId: 'emp-3', nomeBanco: 'Bradesco Prime - CC 77801-4', tipoConta: 'CORRENTE', agencia: '2210', numeroConta: '77801-4', saldoInicial: 32000 },
  { id: 'acc-lanchonete', empresaId: 'emp-lanchonete', nomeBanco: 'Caixa Balcão & Mercado Pago - Lanchonete', tipoConta: 'CAIXA_FISICO', saldoInicial: 12500 },
];

const today = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const curY = today.getFullYear();
const curM = pad(today.getMonth() + 1);
const curD = pad(today.getDate());

export const INITIAL_TRANSACTIONS: Transaction[] = [
  // Transações Empresa 1 (Pax Planos)
  {
    id: 'tx-101',
    empresaId: 'emp-1',
    cnpj: '14.285.912/0001-44',
    tipo: 'RECEITA',
    descricao: 'Lote Mensalidades Planos Familiares (Débito e Carnês)',
    categoria: 'Mensalidades de Planos',
    centroDeCusto: 'Arrecadação Matriz',
    valor: 42800.0,
    dataVencimento: `${curY}-${curM}-10`,
    dataCompetencia: `${curY}-${curM}-01`,
    dataPagamento: `${curY}-${curM}-10`,
    status: 'PAGO',
    formaPagamento: 'BOLETO',
    contaBancaria: 'Banco do Brasil - CC 14502-3',
    favorecidoCliente: 'Associados Pax São Matheus (Lote 01)',
    numeroDocumento: 'RET-004819',
    observacoes: 'Recebimento de mensalidades arrecadadas no dia 10',
    criadoEm: `${curY}-${curM}-01T08:00:00Z`,
  },
  {
    id: 'tx-102',
    empresaId: 'emp-1',
    cnpj: '14.285.912/0001-44',
    tipo: 'RECEITA',
    descricao: 'Adesões de Novos Planos Ouro e Prata (Balcão)',
    categoria: 'Mensalidades de Planos',
    centroDeCusto: 'Comercial & Vendas',
    valor: 7450.0,
    dataVencimento: `${curY}-${curM}-12`,
    dataCompetencia: `${curY}-${curM}-05`,
    dataPagamento: `${curY}-${curM}-12`,
    status: 'PAGO',
    formaPagamento: 'PIX',
    contaBancaria: 'Sicoob Cooperativa - CC 4410-9',
    favorecidoCliente: 'Novos Contratantes',
    numeroDocumento: 'CONTRATOS-M12',
    observacoes: '15 novas famílias cadastradas',
    criadoEm: `${curY}-${curM}-05T10:00:00Z`,
  },
  {
    id: 'tx-103',
    empresaId: 'emp-1',
    cnpj: '14.285.912/0001-44',
    tipo: 'DESPESA',
    descricao: 'Folha de Pagamento Colaboradores e Agentes',
    categoria: 'Folha de Pagamento & Pró-Labore',
    centroDeCusto: 'Recursos Humanos',
    valor: 16800.0,
    dataVencimento: `${curY}-${curM}-05`,
    dataCompetencia: `${curY}-${curM}-01`,
    dataPagamento: `${curY}-${curM}-05`,
    status: 'PAGO',
    formaPagamento: 'TED',
    contaBancaria: 'Banco do Brasil - CC 14502-3',
    favorecidoCliente: 'Equipe Operacional e Atendimento',
    numeroDocumento: 'FOLHA-05',
    observacoes: 'Salários pagos no 5º dia útil',
    criadoEm: `${curY}-${curM}-01T09:00:00Z`,
  },
  {
    id: 'tx-104',
    empresaId: 'emp-1',
    cnpj: '14.285.912/0001-44',
    tipo: 'DESPESA',
    descricao: 'DAS Simples Nacional - Guia Unificada',
    categoria: 'Simples Nacional (DAS) / ISS',
    centroDeCusto: 'Fiscal / Tributário',
    valor: 3420.0,
    dataVencimento: `${curY}-${curM}-20`,
    dataCompetencia: `${curY}-${curM}-01`,
    status: 'PENDENTE',
    formaPagamento: 'PIX',
    contaBancaria: 'Banco do Brasil - CC 14502-3',
    favorecidoCliente: 'Receita Federal do Brasil',
    numeroDocumento: 'DAS-2026',
    observacoes: 'Tributo competência anterior',
    criadoEm: `${curY}-${curM}-02T11:00:00Z`,
  },
  {
    id: 'tx-105',
    empresaId: 'emp-1',
    cnpj: '14.285.912/0001-44',
    tipo: 'DESPESA',
    descricao: 'Combustível da Frota de Atendimento Funerário',
    categoria: 'Combustível e Manutenção da Frota',
    centroDeCusto: 'Operacional & Veículos',
    valor: 2650.0,
    dataVencimento: `${curY}-${curM}-15`,
    dataCompetencia: `${curY}-${curM}-10`,
    dataPagamento: `${curY}-${curM}-15`,
    status: 'PAGO',
    formaPagamento: 'CARTAO_CREDITO',
    contaBancaria: 'Sicoob Cooperativa - CC 4410-9',
    favorecidoCliente: 'Posto Petrobras São Matheus Ltda',
    numeroDocumento: 'NF-e 88120',
    observacoes: 'Abastecimento dos veículos oficiais',
    criadoEm: `${curY}-${curM}-10T14:00:00Z`,
  },

  // Transações Empresa 2 (Clínica São Matheus)
  {
    id: 'tx-201',
    empresaId: 'emp-2',
    cnpj: '28.914.731/0001-08',
    tipo: 'RECEITA',
    descricao: 'Repasse Convênios e Consultas Particulares Especialidades',
    categoria: 'Consultas & Procedimentos Médicos',
    centroDeCusto: 'Ambulatório Geral',
    valor: 58900.0,
    dataVencimento: `${curY}-${curM}-10`,
    dataCompetencia: `${curY}-${curM}-01`,
    dataPagamento: `${curY}-${curM}-10`,
    status: 'PAGO',
    formaPagamento: 'TED',
    contaBancaria: 'Itaú Unibanco - CC 98210-5',
    favorecidoCliente: 'Operadoras de Saúde & Pacientes Particulares',
    numeroDocumento: 'FAT-MED-224',
    observacoes: 'Consultas eletivas e exames laboratoriais',
    criadoEm: `${curY}-${curM}-01T08:30:00Z`,
  },
  {
    id: 'tx-202',
    empresaId: 'emp-2',
    cnpj: '28.914.731/0001-08',
    tipo: 'DESPESA',
    descricao: 'Honorários Corpo Clínico e Plantonistas',
    categoria: 'Honorários Médicos e Plantões',
    centroDeCusto: 'Corpo Médico',
    valor: 22400.0,
    dataVencimento: `${curY}-${curM}-15`,
    dataCompetencia: `${curY}-${curM}-01`,
    dataPagamento: `${curY}-${curM}-15`,
    status: 'PAGO',
    formaPagamento: 'PIX',
    contaBancaria: 'Itaú Unibanco - CC 98210-5',
    favorecidoCliente: 'Médicos e Especialistas Prestadores',
    numeroDocumento: 'RPA-LOTE-MED',
    observacoes: 'Honorários médicos plantonistas',
    criadoEm: `${curY}-${curM}-02T09:00:00Z`,
  },
  {
    id: 'tx-203',
    empresaId: 'emp-2',
    cnpj: '28.914.731/0001-08',
    tipo: 'DESPESA',
    descricao: 'Fornecimento Insumos Odontológicos e Descartáveis',
    categoria: 'Insumos Médicos e Laboratoriais',
    centroDeCusto: 'Farmácia & Almoxarifado',
    valor: 4350.0,
    dataVencimento: `${curY}-${curM}-18`,
    dataCompetencia: `${curY}-${curM}-08`,
    status: 'PENDENTE',
    formaPagamento: 'BOLETO',
    contaBancaria: 'Santander Empresas - CC 33021-8',
    favorecidoCliente: 'Dental & Médica Distribuidora Ltda',
    numeroDocumento: 'NF-e 44901',
    observacoes: 'Luvas, seringas e resinas odontológicas',
    criadoEm: `${curY}-${curM}-08T11:00:00Z`,
  },

  // Transações Empresa 3 (Memorial Parque)
  {
    id: 'tx-301',
    empresaId: 'emp-3',
    cnpj: '35.102.844/0001-92',
    tipo: 'RECEITA',
    descricao: 'Locação de Salas Velatórias & Serviços de Cremação',
    categoria: 'Serviços de Velório e Cremação',
    centroDeCusto: 'Complexo Memorial',
    valor: 24700.0,
    dataVencimento: `${curY}-${curM}-08`,
    dataCompetencia: `${curY}-${curM}-01`,
    dataPagamento: `${curY}-${curM}-08`,
    status: 'PAGO',
    formaPagamento: 'PIX',
    contaBancaria: 'Bradesco Prime - CC 77801-4',
    favorecidoCliente: 'Famílias Atendidas no Período',
    numeroDocumento: 'NFS-e 1192',
    observacoes: 'Serviços realizados no crematório e capelas',
    criadoEm: `${curY}-${curM}-01T10:00:00Z`,
  },
  {
    id: 'tx-302',
    empresaId: 'emp-3',
    cnpj: '35.102.844/0001-92',
    tipo: 'DESPESA',
    descricao: 'Manutenção e Paisagismo do Parque Memorial',
    categoria: 'Manutenção e Paisagismo Memorial',
    centroDeCusto: 'Manutenção Predial',
    valor: 3800.0,
    dataVencimento: `${curY}-${curM}-16`,
    dataCompetencia: `${curY}-${curM}-05`,
    status: 'PENDENTE',
    formaPagamento: 'BOLETO',
    contaBancaria: 'Bradesco Prime - CC 77801-4',
    favorecidoCliente: 'Verde Vale Paisagismo e Serviços',
    numeroDocumento: 'FAT-5510',
    observacoes: 'Poda, jardinagem e conservação dos jazigos',
    criadoEm: `${curY}-${curM}-05T14:30:00Z`,
  },

  // Transações Empresa 4 (Lanchonete São Matheus)
  {
    id: 'tx-401',
    empresaId: 'emp-lanchonete',
    cnpj: '42.789.315/0001-00',
    tipo: 'RECEITA',
    descricao: 'Vendas Balcão Lanches e Salgados (Caixa Dinheiro)',
    categoria: 'Venda de Lanches, Salgados e Porções',
    centroDeCusto: 'Balcão',
    valor: 1850.0,
    dataVencimento: `${curY}-${curM}-${curD}`,
    dataCompetencia: `${curY}-${curM}-${curD}`,
    dataPagamento: `${curY}-${curM}-${curD}`,
    status: 'PAGO',
    formaPagamento: 'DINHEIRO',
    contaBancaria: 'Caixa Balcão & Mercado Pago - Lanchonete',
    favorecidoCliente: 'Clientes Balcão',
    criadoEm: `${curY}-${curM}-${curD}T12:00:00Z`,
  },
  {
    id: 'tx-402',
    empresaId: 'emp-lanchonete',
    cnpj: '42.789.315/0001-00',
    tipo: 'RECEITA',
    descricao: 'Vendas Cafés, Sucos e Bebidas via PIX',
    categoria: 'Venda de Cafés, Sucos e Bebidas',
    centroDeCusto: 'Balcão',
    valor: 1340.0,
    dataVencimento: `${curY}-${curM}-${curD}`,
    dataCompetencia: `${curY}-${curM}-${curD}`,
    dataPagamento: `${curY}-${curM}-${curD}`,
    status: 'PAGO',
    formaPagamento: 'PIX',
    contaBancaria: 'Caixa Balcão & Mercado Pago - Lanchonete',
    favorecidoCliente: 'Clientes Balcão',
    criadoEm: `${curY}-${curM}-${curD}T13:00:00Z`,
  },
  {
    id: 'tx-403',
    empresaId: 'emp-lanchonete',
    cnpj: '42.789.315/0001-00',
    tipo: 'DESPESA',
    descricao: 'Compra de Pães, Frios e Carnes (Distribuidora)',
    categoria: 'Compra de Insumos (Pães, Carnes, Frios)',
    centroDeCusto: 'Cozinha',
    valor: 620.0,
    dataVencimento: `${curY}-${curM}-${curD}`,
    dataCompetencia: `${curY}-${curM}-${curD}`,
    dataPagamento: `${curY}-${curM}-${curD}`,
    status: 'PAGO',
    formaPagamento: 'DINHEIRO',
    contaBancaria: 'Caixa Balcão & Mercado Pago - Lanchonete',
    favorecidoCliente: 'Atacadão Alimentos',
    criadoEm: `${curY}-${curM}-${curD}T09:30:00Z`,
  },
  {
    id: 'tx-404',
    empresaId: 'emp-lanchonete',
    cnpj: '42.789.315/0001-00',
    tipo: 'DESPESA',
    descricao: 'Reposição de Refrigerantes e Sucos',
    categoria: 'Reposição de Bebidas e Refrigerantes',
    centroDeCusto: 'Estoque Bebidas',
    valor: 480.0,
    dataVencimento: `${curY}-${curM}-${curD}`,
    dataCompetencia: `${curY}-${curM}-${curD}`,
    dataPagamento: `${curY}-${curM}-${curD}`,
    status: 'PAGO',
    formaPagamento: 'PIX',
    contaBancaria: 'Caixa Balcão & Mercado Pago - Lanchonete',
    favorecidoCliente: 'Distribuidora Bebidas Vale',
    criadoEm: `${curY}-${curM}-${curD}T10:00:00Z`,
  },
];

function ensureV2Migration() {
  try {
    if (localStorage.getItem(STORAGE_KEYS.MIGRATION_V2) === 'done') return;

    const rawCompanies = localStorage.getItem(STORAGE_KEYS.COMPANIES);
    const rawCategories = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    const rawAccounts = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
    const rawTransactions = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);

    if (rawCompanies) {
      const savedCompanies: Company[] = JSON.parse(rawCompanies);
      const hasLanchonete = savedCompanies.some(
        (c) => c.id === 'emp-lanchonete' || c.nomeFantasia.toLowerCase().includes('lanchonete')
      );
      const lanchoneteComp = INITIAL_COMPANIES.find((c) => c.id === 'emp-lanchonete')!;
      if (!hasLanchonete) {
        savedCompanies.push(lanchoneteComp);
        localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(savedCompanies));
      }

      const defaultTargetCompanyId = savedCompanies[0]?.id || 'emp-1';

      if (rawCategories) {
        const savedCategories: Category[] = JSON.parse(rawCategories);
        const migratedCategories = savedCategories.map((cat) => {
          if (cat.empresaId) return cat;
          // Associate existing unassigned categories to their matching company or current primary company
          if (cat.id === 'cat-2' || cat.id === 'cat-8') {
            return {
              ...cat,
              empresaId: savedCompanies.some((c) => c.id === 'emp-2') ? 'emp-2' : defaultTargetCompanyId,
            };
          }
          if (cat.id === 'cat-3' || cat.id === 'cat-4') {
            return {
              ...cat,
              empresaId: savedCompanies.some((c) => c.id === 'emp-3') ? 'emp-3' : defaultTargetCompanyId,
            };
          }
          return { ...cat, empresaId: defaultTargetCompanyId };
        });

        // Add Lanchonete categories + extra company categories if not present
        INITIAL_CATEGORIES.forEach((initCat) => {
          if (!migratedCategories.some((c) => c.id === initCat.id)) {
            const targetExists = savedCompanies.some((c) => c.id === initCat.empresaId);
            if (targetExists || initCat.empresaId === 'emp-lanchonete') {
              migratedCategories.push(initCat);
            }
          }
        });

        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(migratedCategories));
      }

      if (rawAccounts) {
        const savedAccounts: BankAccount[] = JSON.parse(rawAccounts);
        const lanchoneteAcc = INITIAL_BANK_ACCOUNTS.find((a) => a.id === 'acc-lanchonete')!;
        if (!savedAccounts.some((a) => a.empresaId === 'emp-lanchonete')) {
          savedAccounts.push(lanchoneteAcc);
          localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(savedAccounts));
        }
      }

      if (rawTransactions) {
        const savedTx: Transaction[] = JSON.parse(rawTransactions);
        if (!savedTx.some((t) => t.empresaId === 'emp-lanchonete')) {
          const lanchoneteTx = INITIAL_TRANSACTIONS.filter((t) => t.empresaId === 'emp-lanchonete');
          localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([...savedTx, ...lanchoneteTx]));
        }
      }
    }

    localStorage.setItem(STORAGE_KEYS.MIGRATION_V2, 'done');
  } catch (err) {
    console.warn('Erro ao migrar empresas/categorias v2:', err);
  }
}

export function getLocalCompanies(): Company[] {
  ensureV2Migration();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COMPANIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(INITIAL_COMPANIES));
      return INITIAL_COMPANIES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_COMPANIES;
  }
}

export function saveLocalCompanies(companies: Company[]) {
  localStorage.setItem(STORAGE_KEYS.COMPANIES, JSON.stringify(companies));
}

export function getLocalTransactions(): Transaction[] {
  ensureV2Migration();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(INITIAL_TRANSACTIONS));
      return INITIAL_TRANSACTIONS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_TRANSACTIONS;
  }
}

export function saveLocalTransactions(transactions: Transaction[]) {
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

export function getLocalAccounts(): BankAccount[] {
  ensureV2Migration();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(INITIAL_BANK_ACCOUNTS));
      return INITIAL_BANK_ACCOUNTS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_BANK_ACCOUNTS;
  }
}

export function saveLocalAccounts(accounts: BankAccount[]) {
  localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

export function getLocalCategories(): Category[] {
  ensureV2Migration();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
      return INITIAL_CATEGORIES;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_CATEGORIES;
  }
}

export function saveLocalCategories(categories: Category[]) {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

export function getLocalSheetConfig(): GoogleSheetConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHEET_CONFIG);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    spreadsheetId: null,
    spreadsheetUrl: null,
    spreadsheetTitle: 'Gestão Financeira Multi-Empresa (CNPJ)',
    lastSyncTime: null,
    isSyncing: false,
    syncError: null,
  };
}

export function saveLocalSheetConfig(config: GoogleSheetConfig) {
  localStorage.setItem(STORAGE_KEYS.SHEET_CONFIG, JSON.stringify(config));
}

export function getSelectedCompanyId(): string {
  return localStorage.getItem(STORAGE_KEYS.SELECTED_COMPANY) || 'ALL';
}

export function setSelectedCompanyId(companyId: string) {
  localStorage.setItem(STORAGE_KEYS.SELECTED_COMPANY, companyId);
}

export function getLocalUsers(): AppUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalUsers(users: AppUser[]) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}
