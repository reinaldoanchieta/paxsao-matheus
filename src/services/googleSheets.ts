import { Company, Transaction, BankAccount, Category, AppUser } from '../types';

export const SPREADSHEET_TITLE_DEFAULT = 'Gestão Financeira Multi-Empresa (CNPJ)';

const EMPRESAS_HEADER = [
  'ID',
  'CNPJ',
  'RazaoSocial',
  'NomeFantasia',
  'RegimeTributario',
  'Segmento',
  'InscricaoEstadual',
  'InscricaoMunicipal',
  'Telefone',
  'Email',
  'CorTema',
  'SaldoInicial',
  'CriadoEm',
];

const TRANSACOES_HEADER = [
  'ID',
  'EmpresaID',
  'CNPJ',
  'Tipo',
  'Descricao',
  'Categoria',
  'CentroDeCusto',
  'Valor',
  'DataVencimento',
  'DataCompetencia',
  'DataPagamento',
  'Status',
  'FormaPagamento',
  'ContaBancaria',
  'FavorecidoCliente',
  'NumeroDocumento',
  'Observacoes',
  'CriadoEm',
];

const CONTAS_HEADER = [
  'ID',
  'EmpresaID',
  'NomeBanco',
  'TipoConta',
  'Agencia',
  'NumeroConta',
  'SaldoInicial',
];

const CATEGORIAS_HEADER = [
  'ID',
  'EmpresaID',
  'Nome',
  'Tipo',
  'GrupoDRE',
  'Cor',
];

const USUARIOS_HEADER = [
  'ID',
  'NomeUsuario',
  'NomeCompleto',
  'Cargo',
  'SenhaHash',
  'Ativo',
  'CriadoEm',
];

export interface DriveSpreadsheetItem {
  id: string;
  name: string;
  webViewLink?: string;
  modifiedTime?: string;
}

/**
 * Searches user Google Drive for spreadsheets that match financial management
 */
export async function listUserSpreadsheets(accessToken: string): Promise<DriveSpreadsheetItem[]> {
  try {
    const query = encodeURIComponent("mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false");
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink,modifiedTime)&orderBy=modifiedTime desc&pageSize=15`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Falha ao buscar planilhas no Google Drive.');
    }

    const data = await response.json();
    return data.files || [];
  } catch (err: any) {
    console.error('Erro ao listar planilhas no Drive:', err);
    throw err;
  }
}

/**
 * Creates a new Google Spreadsheet formatted with the 4 tabs required for multi-company financial management
 */
export async function createFinancialSpreadsheet(
  accessToken: string,
  customTitle: string = SPREADSHEET_TITLE_DEFAULT
): Promise<{ id: string; url: string; title: string }> {
  try {
    const payload = {
      properties: {
        title: customTitle,
      },
      sheets: [
        {
          properties: {
            title: 'Transacoes',
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'Empresas',
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'ContasBancarias',
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'Categorias',
            gridProperties: { frozenRowCount: 1 },
          },
        },
        {
          properties: {
            title: 'Usuarios',
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    };

    const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Não foi possível criar a planilha no Google Sheets.');
    }

    const data = await response.json();
    const spreadsheetId = data.spreadsheetId;
    const spreadsheetUrl = data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

    // Now populate initial headers
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: [
            { range: 'Empresas!A1:M1', values: [EMPRESAS_HEADER] },
            { range: 'Transacoes!A1:R1', values: [TRANSACOES_HEADER] },
            { range: 'ContasBancarias!A1:G1', values: [CONTAS_HEADER] },
            { range: 'Categorias!A1:F1', values: [CATEGORIAS_HEADER] },
            { range: 'Usuarios!A1:G1', values: [USUARIOS_HEADER] },
          ],
        }),
      }
    );

    return {
      id: spreadsheetId,
      url: spreadsheetUrl,
      title: data.properties?.title || customTitle,
    };
  } catch (error: any) {
    console.error('Erro ao criar planilha:', error);
    throw error;
  }
}

/**
 * Reads all data from the active Google Spreadsheet
 */
export async function readSpreadsheetData(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  companies: Company[];
  transactions: Transaction[];
  bankAccounts: BankAccount[];
  categories: Category[];
  users: AppUser[];
}> {
  try {
    const ranges = ['Empresas!A1:Z', 'Transacoes!A1:Z', 'ContasBancarias!A1:Z', 'Categorias!A1:Z'];
    const rangeParams = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');

    const response = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${rangeParams}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Falha ao ler dados da planilha.');
    }

    const data = await response.json();
    const valueRanges: { range: string; values?: any[][] }[] = data.valueRanges || [];

    const getValuesForSheet = (sheetName: string): any[][] => {
      const match = valueRanges.find((vr) => vr.range.toLowerCase().includes(sheetName.toLowerCase()));
      return match?.values || [];
    };

    // 1. Parse Empresas
    const empresasRows = getValuesForSheet('Empresas');
    const companies: Company[] = [];
    if (empresasRows.length > 1) {
      for (let i = 1; i < empresasRows.length; i++) {
        const row = empresasRows[i];
        if (!row[0] && !row[1]) continue;
        companies.push({
          id: String(row[0] || `emp-${i}`),
          cnpj: String(row[1] || ''),
          razaoSocial: String(row[2] || ''),
          nomeFantasia: String(row[3] || row[2] || ''),
          regimeTributario: (row[4] || 'Simples Nacional') as any,
          segmento: String(row[5] || 'Serviços'),
          inscricaoEstadual: row[6] ? String(row[6]) : undefined,
          inscricaoMunicipal: row[7] ? String(row[7]) : undefined,
          telefone: row[8] ? String(row[8]) : undefined,
          email: row[9] ? String(row[9]) : undefined,
          corTema: String(row[10] || '#10B981'),
          saldoInicial: row[11] ? Number(String(row[11]).replace(',', '.')) : 0,
          criadoEm: String(row[12] || new Date().toISOString()),
        });
      }
    }

    // 2. Parse Transacoes
    const transacoesRows = getValuesForSheet('Transacoes');
    const transactions: Transaction[] = [];
    if (transacoesRows.length > 1) {
      for (let i = 1; i < transacoesRows.length; i++) {
        const row = transacoesRows[i];
        if (!row[0] && !row[4]) continue;
        const rawValor = row[7];
        const numValor = typeof rawValor === 'number' ? rawValor : parseFloat(String(rawValor || '0').replace('R$', '').replace(/\./g, '').replace(',', '.').trim()) || 0;

        transactions.push({
          id: String(row[0] || `tx-${i}`),
          empresaId: String(row[1] || ''),
          cnpj: String(row[2] || ''),
          tipo: (row[3] === 'RECEITA' ? 'RECEITA' : 'DESPESA'),
          descricao: String(row[4] || 'Sem descrição'),
          categoria: String(row[5] || 'Geral'),
          centroDeCusto: String(row[6] || 'Principal'),
          valor: numValor,
          dataVencimento: String(row[8] || new Date().toISOString().slice(0, 10)),
          dataCompetencia: String(row[9] || row[8] || new Date().toISOString().slice(0, 10)),
          dataPagamento: row[10] ? String(row[10]) : undefined,
          status: (row[11] || 'PENDENTE') as any,
          formaPagamento: (row[12] || 'PIX') as any,
          contaBancaria: String(row[13] || 'Principal'),
          favorecidoCliente: String(row[14] || ''),
          numeroDocumento: row[15] ? String(row[15]) : undefined,
          observacoes: row[16] ? String(row[16]) : undefined,
          criadoEm: String(row[17] || new Date().toISOString()),
        });
      }
    }

    // 3. Parse Contas Bancárias
    const contasRows = getValuesForSheet('ContasBancarias');
    const bankAccounts: BankAccount[] = [];
    if (contasRows.length > 1) {
      for (let i = 1; i < contasRows.length; i++) {
        const row = contasRows[i];
        if (!row[0] && !row[2]) continue;
        bankAccounts.push({
          id: String(row[0] || `acc-${i}`),
          empresaId: String(row[1] || ''),
          nomeBanco: String(row[2] || 'Conta Principal'),
          tipoConta: (row[3] || 'CORRENTE') as any,
          agencia: row[4] ? String(row[4]) : undefined,
          numeroConta: row[5] ? String(row[5]) : undefined,
          saldoInicial: row[6] ? Number(String(row[6]).replace(',', '.')) : 0,
        });
      }
    }

    // 4. Parse Categorias
    const categoriasRows = getValuesForSheet('Categorias');
    const categories: Category[] = [];
    if (categoriasRows.length > 1) {
      for (let i = 1; i < categoriasRows.length; i++) {
        const row = categoriasRows[i];
        if (!row[0] && !row[2]) continue;
        categories.push({
          id: String(row[0] || `cat-${i}`),
          empresaId: row[1] ? String(row[1]) : undefined,
          nome: String(row[2] || ''),
          tipo: (row[3] === 'RECEITA' ? 'RECEITA' : 'DESPESA'),
          grupoDRE: (row[4] || (row[3] === 'RECEITA' ? 'RECEITA_BRUTA' : 'DESPESA_ADMINISTRATIVA')) as any,
          cor: row[5] ? String(row[5]) : undefined,
        });
      }
    }

    // 5. Parse Usuarios (safe optional read for backwards compatibility)
    const users: AppUser[] = [];
    try {
      const usersResp = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent('Usuarios!A1:Z')}`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (usersResp.ok) {
        const usersJson = await usersResp.json();
        const usuariosRows: any[][] = usersJson.values || [];
        if (usuariosRows.length > 1) {
          for (let i = 1; i < usuariosRows.length; i++) {
            const row = usuariosRows[i];
            if (!row[0] && !row[1]) continue;
            users.push({
              id: String(row[0] || `usr-${i}`),
              username: String(row[1] || '').trim(),
              nomeCompleto: String(row[2] || row[1] || ''),
              cargo: (row[3] || 'OPERADOR') as any,
              senhaHash: String(row[4] || ''),
              ativo: String(row[5]).toUpperCase() !== 'FALSE' && row[5] !== false,
              criadoEm: String(row[6] || new Date().toISOString()),
            });
          }
        }
      }
    } catch {
      // Ignore if Usuarios tab does not exist yet
    }

    return { companies, transactions, bankAccounts, categories, users };
  } catch (error: any) {
    console.error('Erro ao ler dados da planilha:', error);
    throw error;
  }
}

/**
 * Writes all data to the Google Spreadsheet, overwriting the data rows safely
 */
export async function writeAllDataToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  data: {
    companies: Company[];
    transactions: Transaction[];
    bankAccounts: BankAccount[];
    categories: Category[];
    users?: AppUser[];
  }
): Promise<void> {
  try {
    // Ensure 'Usuarios' sheet exists on older spreadsheets
    try {
      const metaResp = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (metaResp.ok) {
        const meta = await metaResp.json();
        const titles: string[] = (meta.sheets || []).map((s: any) => s.properties?.title || '');
        if (!titles.includes('Usuarios')) {
          await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              requests: [
                {
                  addSheet: {
                    properties: {
                      title: 'Usuarios',
                      gridProperties: { frozenRowCount: 1 },
                    },
                  },
                },
              ],
            }),
          });
        }
      }
    } catch {
      // Best-effort tab creation
    }

    // 1. Build rows for Empresas
    const empresasRows: any[][] = [EMPRESAS_HEADER];
    for (const c of data.companies) {
      empresasRows.push([
        c.id,
        c.cnpj,
        c.razaoSocial,
        c.nomeFantasia,
        c.regimeTributario,
        c.segmento,
        c.inscricaoEstadual || '',
        c.inscricaoMunicipal || '',
        c.telefone || '',
        c.email || '',
        c.corTema,
        c.saldoInicial || 0,
        c.criadoEm,
      ]);
    }

    // 2. Build rows for Transacoes
    const transacoesRows: any[][] = [TRANSACOES_HEADER];
    for (const t of data.transactions) {
      transacoesRows.push([
        t.id,
        t.empresaId,
        t.cnpj,
        t.tipo,
        t.descricao,
        t.categoria,
        t.centroDeCusto,
        t.valor,
        t.dataVencimento,
        t.dataCompetencia,
        t.dataPagamento || '',
        t.status,
        t.formaPagamento,
        t.contaBancaria,
        t.favorecidoCliente,
        t.numeroDocumento || '',
        t.observacoes || '',
        t.criadoEm,
      ]);
    }

    // 3. Build rows for Contas
    const contasRows: any[][] = [CONTAS_HEADER];
    for (const a of data.bankAccounts) {
      contasRows.push([
        a.id,
        a.empresaId,
        a.nomeBanco,
        a.tipoConta,
        a.agencia || '',
        a.numeroConta || '',
        a.saldoInicial || 0,
      ]);
    }

    // 4. Build rows for Categorias
    const categoriasRows: any[][] = [CATEGORIAS_HEADER];
    for (const cat of data.categories) {
      categoriasRows.push([
        cat.id,
        cat.empresaId || '',
        cat.nome,
        cat.tipo,
        cat.grupoDRE,
        cat.cor || '',
      ]);
    }

    // 5. Build rows for Usuarios
    const usuariosRows: any[][] = [USUARIOS_HEADER];
    for (const u of data.users || []) {
      usuariosRows.push([
        u.id,
        u.username,
        u.nomeCompleto,
        u.cargo,
        u.senhaHash,
        u.ativo ? 'TRUE' : 'FALSE',
        u.criadoEm,
      ]);
    }

    // First clear old ranges to prevent ghost rows if items were deleted
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ranges: [
            'Empresas!A1:Z500',
            'Transacoes!A1:Z2000',
            'ContasBancarias!A1:Z200',
            'Categorias!A1:Z200',
            'Usuarios!A1:Z200',
          ],
        }),
      }
    );

    // Now write the new populated datasets
    const writeResponse = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: [
            { range: 'Empresas!A1', values: empresasRows },
            { range: 'Transacoes!A1', values: transacoesRows },
            { range: 'ContasBancarias!A1', values: contasRows },
            { range: 'Categorias!A1', values: categoriasRows },
            { range: 'Usuarios!A1', values: usuariosRows },
          ],
        }),
      }
    );

    if (!writeResponse.ok) {
      const err = await writeResponse.json();
      throw new Error(err.error?.message || 'Falha ao sincronizar dados na planilha.');
    }
  } catch (error: any) {
    console.error('Erro ao escrever dados na planilha:', error);
    throw error;
  }
}
