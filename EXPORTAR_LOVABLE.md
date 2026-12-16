# Exportação do Sistema para o Lovable

Este projeto (**Gestão Financeira Multi-Empresa · Pax São Matheus**) é uma SPA **React + TypeScript + Vite + Tailwind CSS v4** compatível diretamente com o **Lovable** via importação de repositório GitHub (ou usando o resumo técnico abaixo como prompt inicial).

---

## Como importar no Lovable (Recomendado — Código Completo)

1. Baixe o arquivo **`sistema_pax_lovable.zip`** (gerado na raiz deste projeto) ou exporte este workspace diretamente para o **GitHub**.
2. Extraia o ZIP (se baixou o ZIP) e envie os arquivos para um repositório no seu **GitHub**.
   - **Nota sobre credenciais:** o arquivo `firebase-applet-config.json` contém as chaves públicas do cliente Web do Firebase (seguras para frontend). Se desejar usar outro projeto Firebase/Supabase no Lovable, atualize esse arquivo ou substitua a camada em `src/services/`.
3. No **Lovable**, clique em **Import from GitHub** e selecione o repositório.
4. O Lovable detectará automaticamente **Vite + React + TypeScript + Tailwind CSS** (`npm install` e `npm run dev` na porta padrão do Vite).
5. Caso publique em um novo domínio (ex.: `*.lovable.app`), adicione o domínio gerado em:
   - **Firebase Console > Authentication > Settings > Authorized domains**
   - **Google Cloud Console > Credenciais OAuth > Origens JavaScript autorizadas** (para usar a sincronização com o Google Planilhas).

---

## Estrutura dos Arquivos Incluídos no Pacote

- `package.json` — Dependências (`react`, `firebase`, `lucide-react`, `jspdf`, `jspdf-autotable`, `tailwindcss`, `vite`)
- `index.html`, `vite.config.ts`, `tsconfig.json` — Configuração React + Vite + Tailwind v4
- `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules` — Configuração, schema e regras de segurança do Firebase Firestore
- `src/App.tsx` & `src/main.tsx` — Estado principal, roteamento por abas, `ErrorBoundary` e sincronização
- `src/types/index.ts` — Tipagens (`Company`, `Transaction`, `Category`, `BankAccount`, `AppUser`, `GoogleSheetConfig`)
- `src/services/`
  - `firebase.ts` — Inicialização do Firebase App, Firestore (`firestoreDatabaseId`) e Auth
  - `auth.ts` — Login Google OAuth (Firebase Auth + escopos Drive/Sheets)
  - `firestoreSync.ts` — Leitura e gravação no Firestore (`/users/{uid}/companies|categories|bankAccounts|transactions|appUsers`)
  - `googleSheets.ts` — Sincronização bidirecional com Google Planilhas
  - `storage.ts` — Persistência local (`localStorage`) e dados iniciais multi-CNPJ
  - `userAuth.ts` — Hash PBKDF2 com salt e validação de força de senha para operadores locais
- `src/components/`
  - `LoginView.tsx` — Tela de login responsiva (imagens de fundo Web e Mobile em `src/assets/images/`), cadastro do primeiro administrador e importação via Planilha Google
  - `Sidebar.tsx` & `HeaderBar.tsx` — Menu lateral com seletor de empresa/CNPJ e card do usuário conectado
  - `DashboardView.tsx` — KPIs consolidados ou por CNPJ, vencimentos pendentes e despesas por categoria
  - `TransactionsView.tsx` & `TransactionModal.tsx` — Contas a Pagar/Receber com filtros, ordenação, liquidação rápida e exportação CSV
  - `PrestacaoContasView.tsx` — Prestação de contas em PIX e Dinheiro com apuração de valor a depositar, impressão e PDF (`jsPDF`)
  - `ReportsView.tsx` — DRE Contábil, Aging List e comparativo multi-CNPJ com exportação PDF e CSV
  - `SettingsView.tsx` & `GoogleSheetsView.tsx` — Abas de Empresas & CNPJs, Categorias Contábeis, Contas Bancárias, Usuários do Sistema, Google Planilha e Nuvem Firebase
  - `DeleteConfirmModal.tsx` & `ErrorBoundary.tsx` — Diálogo de confirmação de exclusão e tratamento global de erros

---

## Prompt Prontinho (Caso queira recriar/instruir o Lovable por texto)

> Crie uma aplicação web responsiva em React + TypeScript + Tailwind CSS para **Gestão Financeira Multi-Empresa (Multi-CNPJ)** da **Pax São Matheus**, em português (`pt-BR`), com modo claro/escuro:
>
> 1. **Autenticação e Usuários (`LoginView` + `Settings > Usuários do Sistema`):** Tela de login com usuário e senha (hash PBKDF2 com salt), fluxo de primeiro acesso para criação do administrador inicial, perfis `ADMIN`, `GERENTE` e `OPERADOR`, e botão opcional de conexão com conta Google.
> 2. **Navegação Lateral (`Sidebar`):** Seletor global de ambiente (Visão Consolidada ou por CNPJ específico), atalho "+ Novo Lançamento", abas **Dashboard Geral**, **Lançamentos & Contas**, **Prestação de Contas**, **DRE & Relatórios**, **Configurações**, e card no rodapé da barra lateral com dados do usuário conectado e logout.
> 3. **Dashboard Geral:** Cards de Total Receitas, Total Despesas e Resultado Operacional (recebido vs. a receber / pago vs. a pagar), alerta de contas atrasadas, lista de próximos vencimentos com liquidação rápida e gráfico de maiores despesas por categoria.
> 4. **Lançamentos & Contas (`TransactionsView` + `TransactionModal`):** CRUD de receitas e despesas por empresa/CNPJ, categoria, centro de custo, conta bancária, forma de pagamento (`PIX`, `BOLETO`, `CARTAO_CREDITO`, `CARTAO_DEBITO`, `TED`, `DINHEIRO`, `OUTRO`), vencimento, competência, pagamento, duplicação, alternância Pendente/Pago e exportação CSV.
> 5. **Prestação de Contas:** Relatório separado em **1. Receitas** e **2. Despesas** nas colunas **PIX (R$)** e **Dinheiro (R$)**, filtro por período (`Hoje`, `Este Mês`, `Mês Anterior`, `Escolher Mês`, `Personalizado`, `Todo o Período`) e status, apuração de caixa em espécie (**Valor a Depositar**), impressão e geração de PDF e CSV.
> 6. **DRE & Relatórios:** Demonstrativo do Resultado do Exercício (DRE Contábil), Aging List por faixa de vencimento e Comparativo Multi-CNPJ, com impressão e exportação PDF/CSV.
> 7. **Configurações:** Gerenciamento de **Empresas & CNPJs** (validação de CNPJ, regime tributário e logo), **Categorias Contábeis** (vinculadas ao grupo DRE), **Contas Bancárias**, **Usuários do Sistema**, integração com **Google Planilhas** e sincronização em nuvem com **Firebase Firestore**.
