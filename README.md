# Dinâmica de Presença — Sistema de Controle de Faltas Operacionais

Sistema web para acompanhamento de presença/faltas, usando o **Google Sheets
como banco de dados principal** (a mesma planilha `Chamada_Geral` que já é
usada hoje). Feito em Next.js 14, pronto para deploy na Vercel.

**Sem Google Cloud, sem Service Account, sem custo de infraestrutura extra.**
Toda a comunicação com a planilha passa por um script do **Google Apps
Script** rodando dentro da própria planilha.

## O que já está pronto nesta v1

- **Dashboard** com KPIs (colaboradores ativos, % presença, % absenteísmo,
  aderência, total de faltas), evolução diária e rankings por setor/gestão/turno,
  com filtros por setor, turno e período.
- **Presença**: grade colaborador × data igual à planilha, editável direto no
  site (com controle de permissão), navegação por semana.
- **Colaboradores**: listagem, cadastro, edição e remoção (soft-delete,
  preservando o histórico).
- **Usuários e permissões**: perfis `admin`, `user` e `viewer` (login
  usuário/senha, criado apenas por administradores, guardado na própria
  planilha).
- **Logs de auditoria**: toda alteração feita pelo site é registrada
  (quem, quando, o que mudou, valor antes/depois, origem) numa aba própria.
- **Sincronização Planilha → Site**: toda leitura é feita direto da planilha
  em tempo real. Se você adicionar uma nova coluna de data ou editar uma
  célula direto no Sheets, o site já reflete na próxima atualização de tela.
- **Sincronização Site → Planilha**: toda edição feita pelo site grava
  diretamente nas células correspondentes da planilha.
- **Proteção contra conflito**: antes de gravar uma alteração de presença, o
  sistema relê a célula; se o valor mudou entre a abertura da tela e o clique
  em salvar (por exemplo, alguém editou a mesma célula direto no Sheets nesse
  meio tempo), a gravação é recusada e o usuário é avisado.

## Arquitetura

```
Google Sheets (planilha atual, fonte de dados)
        ↕  SpreadsheetApp (nativo, sem API externa)
Google Apps Script  (apps-script/Code.gs, roda DENTRO da planilha)
        ↕  fetch (HTTP), servidor-a-servidor — sem CORS, sem Cloud Console
Next.js API Routes  (lib/googleSheets.js é só um client HTTP fino)
        ↕
Next.js App Router (dashboard, presença, colaboradores, usuários, logs)
        ↕
Vercel (hospedagem)
```

**Usuários** e **Logs** moram em abas próprias da própria planilha
(`Usuarios_Sistema` e `Logs_Sistema`), mantendo tudo centralizado em um único
lugar, sem banco de dados separado. As senhas são armazenadas com hash
(bcrypt), nunca em texto puro.

A estrutura foi pensada para crescer sem retrabalho:
- Novas colunas cadastrais na planilha aparecem automaticamente
  (`apps-script/Code.gs` → `CADASTRO_COLS` é o único lugar que precisa mudar).
- Novos tipos de ocorrência (atraso, saída antecipada, etc.) podem reutilizar
  o mesmo mecanismo de "status por data" já existente.
- Novos perfis de permissão podem ser adicionados em `ROLES`
  (`lib/sheetsSchema.js`) sem alterar as telas.
- Cada funcionalidade futura (justificativas, atestados, banco de horas,
  relatórios, exportação, alertas...) vira uma nova aba + uma nova ação no
  Apps Script + uma nova rota de API, seguindo o mesmo padrão das existentes.

## Passo a passo para colocar no ar

### 1. Instalar o Apps Script na planilha (uma vez só)

1. Abra a planilha `Lista de presença Bauru` no Google Sheets.
2. Menu **Extensões → Apps Script**.
3. Apague o conteúdo padrão de `Code.gs` e cole o conteúdo do arquivo
   `apps-script/Code.gs` deste projeto.
4. No editor do Apps Script, clique no ícone de engrenagem
   (**Configurações do projeto**) → **Propriedades do script** →
   **Adicionar propriedade do script**:
   - Nome: `API_KEY`
   - Valor: uma senha longa qualquer, só sua (essa chave impede que qualquer
     pessoa que descubra a URL do Apps Script acesse os dados).
5. No topo do editor, no menu suspenso de funções, selecione **ensureSetup**
   e clique em **Executar**. Na primeira vez o Google vai pedir autorização
   — aceite (é a sua própria conta acessando a sua própria planilha). Isso
   cria as abas `Usuarios_Sistema` e `Logs_Sistema`, sem mexer em nada que
   já existe.
6. Menu **Implantar → Nova implantação**:
   - Tipo: **App da Web**
   - Executar como: **Eu** (sua conta)
   - Quem pode acessar: **Qualquer pessoa**
   - Clique em **Implantar** e copie a URL gerada (termina em `/exec`) —
     essa é a sua `APPS_SCRIPT_URL`.

> Sempre que editar `Code.gs`, gere uma nova versão em
> **Gerenciar implantações → editar (ícone de lápis) → Nova versão** para as
> mudanças valerem na URL já publicada.

### 2. Criar o primeiro usuário administrador

Você tem duas opções — escolha a que for mais fácil pra você.

**Opção A — direto pela planilha, sem instalar nada (recomendado se você não
tem acesso a terminal/npm no seu computador):**

1. Rode a função `ensureSetup` uma vez pelo editor do Apps Script (passo 1.5
   acima), se ainda não rodou.
2. Abra a aba `Usuarios_Sistema` que foi criada na planilha.
3. Na linha 2, preencha manualmente:
   `EMAIL | NOME | SENHA_HASH | ROLE | ATIVO | CRIADO_EM`
   Exemplo: `voce@empresa.com | Seu Nome | Trocar123! | admin | TRUE | ` (pode
   deixar a última coluna vazia). Sim, pode digitar a senha em texto puro
   nessa primeira linha — o sistema aceita texto puro só para esse bootstrap
   inicial.
4. Depois de logar no site pela primeira vez com essa senha provisória, vá em
   **Usuários** (menu lateral) e defina uma senha nova para o seu próprio
   usuário por ali. Essa troca roda no servidor da Vercel e já salva
   corretamente criptografada (bcrypt), substituindo o texto puro.

**Opção B — pelo terminal, se você tiver Node.js instalado:**

```bash
npm install
cp .env.example .env
# preencha APPS_SCRIPT_URL, APPS_SCRIPT_API_KEY e os dados do admin (SEED_*)
npm run seed
```

### 3. Rodar localmente (opcional, para conferir antes do deploy)

```bash
npm run dev
```

Acesse `http://localhost:3000` e entre com o e-mail/senha do admin criado
no passo 2.

### 4. Deploy na Vercel

1. Suba este projeto para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com/), clique em **Add New… → Project** e
   importe o repositório.
3. Em **Environment Variables**, adicione (exceto as `SEED_*`, que só são
   usadas localmente para criar o primeiro admin):
   - `APPS_SCRIPT_URL`
   - `APPS_SCRIPT_API_KEY`
   - `NEXTAUTH_SECRET` (gere um novo com `openssl rand -base64 32`)
   - `NEXTAUTH_URL` → a URL final do projeto na Vercel
     (ex: `https://dinamica-presenca.vercel.app`)
4. Deploy. Pronto — o site já lê e escreve direto na planilha através do
   Apps Script.

## Estrutura de pastas

```
apps-script/
  Code.gs                 backend que roda dentro da planilha (Apps Script)
app/
  login/                  página de login
  (app)/                  área autenticada (sidebar)
    dashboard/             indicadores e gráficos
    presenca/               grade de presença editável
    colaboradores/           cadastro de colaboradores
    usuarios/                gestão de usuários (admin)
    logs/                    auditoria (admin)
  api/
    auth/[...nextauth]/    login
    employees/             listar/criar/editar/remover colaboradores
    presence/               editar status de presença
    dashboard/               métricas agregadas
    users/                   gestão de usuários
    logs/                    consulta de logs
lib/
  googleSheets.js          client HTTP fino que chama o Apps Script
  sheetsSchema.js          mapeamento de colunas, status e perfis de acesso
  metrics.js                cálculo dos indicadores do dashboard
  auth.js                   configuração do NextAuth
  permissions.js             checagem de permissão por perfil
scripts/
  seed-sheets.mjs          cria o primeiro admin chamando o Apps Script
```

## Próximos passos sugeridos (fora do escopo desta v1)

Justificativas de falta e anexos de atestado, tipos de ausência mais
detalhados, banco de horas, atrasos/saídas antecipadas, histórico individual
por colaborador, relatórios exportáveis, alertas/notificações, metas de
absenteísmo e comparação entre gestores — todos podem ser adicionados como
novas abas + novas ações no Apps Script + novas rotas de API seguindo o
mesmo padrão usado aqui, sem precisar reescrever o que já existe.
