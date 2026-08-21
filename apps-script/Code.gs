/**
 * DINÂMICA DE PRESENÇA — Backend em Google Apps Script
 * ------------------------------------------------------
 * Este arquivo roda DENTRO da própria planilha (Extensões > Apps Script).
 * Não usa Google Cloud, não usa Service Account, não tem custo.
 *
 * Como instalar:
 * 1. Abra a planilha "Lista de presença Bauru".
 * 2. Menu Extensões > Apps Script.
 * 3. Apague o conteúdo de Code.gs e cole este arquivo inteiro.
 * 4. Menu Configurações (ícone de engrenagem) > Propriedades do script >
 *    "Adicionar propriedade do script": nome API_KEY, valor = uma senha
 *    longa qualquer que só você conhece (ex: gere em passwordsgenerator.net).
 *    Essa chave protege sua planilha de qualquer pessoa que descubra a URL.
 * 5. Rode a função "ensureSetup" uma vez manualmente (selecione ela no
 *    dropdown ao lado de "Depurar" e clique em "Executar"). Ela cria as
 *    abas Usuarios_Sistema e Logs_Sistema, sem mexer nas abas existentes.
 *    Na primeira execução, o Google vai pedir autorização — aceite.
 * 6. Menu Implantar > Nova implantação > tipo "App da Web".
 *      - Executar como: Eu (sua conta)
 *      - Quem pode acessar: Qualquer pessoa
 *    Clique em Implantar e copie a URL gerada (termina em /exec).
 *    Essa é a APPS_SCRIPT_URL usada no site.
 * 7. Sempre que editar este código, gere uma NOVA implantação (ou "Gerenciar
 *    implantações" > editar > nova versão) para as mudanças valerem.
 */

// ── Configuração / mapeamento (equivalente a lib/sheetsSchema.js no site) ──
const SHEET_CHAMADA = "Chamada_Geral";
const SHEET_USERS = "Usuarios_Sistema";
const SHEET_LOGS = "Logs_Sistema";

const HEADER_ROW = 2;
const DATA_START_ROW = 3;
const FIRST_DATE_COL = 16; // coluna P

const CADASTRO_COLS = [
  "nome", "dataEntrada", "operacao", "cargo", "funcao", "setor",
  "escala", "turno", "ciclo", "agencia", "coordenador", "gerente",
  "supervisor", "idGroot"
];

// ── Entrada HTTP ─────────────────────────────────────────────────────────
function doGet(e) {
  return handleRequest(e);
}
function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  let action, body, apiKey;
  try {
    const params = (e && e.parameter) || {};
    const postBody = e && e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    // Mescla query params + corpo do POST, assim a API também pode ser
    // testada direto pelo navegador (GET) e não só a partir do site.
    body = Object.assign({}, params, postBody);
    action = params.action || body.action;
    apiKey = params.apiKey || body.apiKey;

    if (action === "ping") {
      // Não exige API_KEY — só confirma que a implantação está no ar.
      return jsonOut({ ok: true, mensagem: "Apps Script respondendo.", hora: new Date().toISOString() });
    }

    const expectedKey = String(
      PropertiesService.getScriptProperties().getProperty("API_KEY") || ""
    ).trim();
    const providedKey = String(apiKey || "").trim();

    if (!expectedKey) {
      return jsonOut({ error: "API_KEY não foi configurada nas Propriedades do script." });
    }
    if (providedKey !== expectedKey) {
      return jsonOut({
        error: "Não autorizado: apiKey enviada não confere com a configurada.",
        debug: {
          tamanhoEsperado: expectedKey.length,
          tamanhoRecebido: providedKey.length,
          inicioEsperado: expectedKey.slice(0, 3),
          inicioRecebido: providedKey.slice(0, 3)
        }
      });
    }

    const handlers = {
      ensureSetup, getEmployees, setPresence, upsertEmployee, removeEmployee,
      getUsers, getUserByEmail, createUser, updateUser, appendLog, getLogs
    };

    if (!handlers[action]) {
      return jsonOut({ error: "Ação desconhecida: " + action });
    }

    const result = handlers[action](body || {});
    return jsonOut(result);
  } catch (err) {
    return jsonOut({ error: err.message });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────
function ss() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function colToLetter(col) {
  let letter = "";
  let n = col;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function formatDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  const parsed = new Date(value);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return null;
}

// ── Setup inicial (rodar uma vez, manualmente, pelo editor do Apps Script) ─
function ensureSetup() {
  const spreadsheet = ss();

  if (!spreadsheet.getSheetByName(SHEET_USERS)) {
    const sheet = spreadsheet.insertSheet(SHEET_USERS);
    sheet.getRange(1, 1, 1, 6).setValues([
      ["EMAIL", "NOME", "SENHA_HASH", "ROLE", "ATIVO", "CRIADO_EM"]
    ]);
    sheet.setFrozenRows(1);
  }

  if (!spreadsheet.getSheetByName(SHEET_LOGS)) {
    const sheet = spreadsheet.insertSheet(SHEET_LOGS);
    sheet.getRange(1, 1, 1, 8).setValues([
      ["DATA_HORA", "USUARIO", "TIPO", "REGISTRO", "CAMPO", "VALOR_ANTERIOR", "VALOR_NOVO", "ORIGEM"]
    ]);
    sheet.setFrozenRows(1);
  }

  return { ok: true, mensagem: "Abas Usuarios_Sistema e Logs_Sistema prontas." };
}

// ── Colunas de data existentes na planilha (lidas dinamicamente) ──────────
function getDateColumns() {
  const sheet = ss().getSheetByName(SHEET_CHAMADA);
  const lastCol = sheet.getLastColumn();
  const width = Math.max(1, lastCol - FIRST_DATE_COL + 1);
  const header = sheet.getRange(HEADER_ROW, FIRST_DATE_COL, 1, width).getValues()[0];

  const cols = [];
  header.forEach((val, i) => {
    const dateStr = formatDate(val);
    if (!dateStr) return;
    const colIndex = FIRST_DATE_COL + i;
    cols.push({ colIndex: colIndex, colLetter: colToLetter(colIndex), date: dateStr });
  });
  return cols;
}

// ── Colaboradores + presença ────────────────────────────────────────────
function getEmployees() {
  const sheet = ss().getSheetByName(SHEET_CHAMADA);
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  const dateColumns = getDateColumns();

  if (lastRow < DATA_START_ROW) return { employees: [], dateColumns: dateColumns };

  const numRows = lastRow - DATA_START_ROW + 1;
  const values = sheet.getRange(DATA_START_ROW, 2, numRows, lastCol - 1).getValues();

  const employees = [];
  values.forEach((row, i) => {
    const nome = row[0];
    if (!nome || String(nome).trim() === "") return;

    const rowNumber = DATA_START_ROW + i;
    const cadastro = {};
    CADASTRO_COLS.forEach((key, idx) => {
      let v = row[idx];
      if (v instanceof Date) v = formatDate(v);
      cadastro[key] = v === "" ? null : v;
    });

    const presenca = {};
    dateColumns.forEach((dc) => {
      const idxInRow = dc.colIndex - 2;
      const v = row[idxInRow];
      presenca[dc.date] = v ? String(v) : null;
    });

    const employee = { id: rowNumber, rowNumber: rowNumber, presenca: presenca };
    Object.keys(cadastro).forEach((k) => (employee[k] = cadastro[k]));
    employees.push(employee);
  });

  return { employees: employees, dateColumns: dateColumns };
}

function setPresence(body) {
  const rowNumber = body.rowNumber;
  const date = body.date;
  const newStatus = body.newStatus;
  const expectedPreviousValue = body.expectedPreviousValue;

  const dateColumns = getDateColumns();
  const dc = dateColumns.filter(function (d) { return d.date === date; })[0];
  if (!dc) throw new Error("Data " + date + " não existe como coluna na planilha.");

  const sheet = ss().getSheetByName(SHEET_CHAMADA);
  const cell = sheet.getRange(rowNumber, dc.colIndex);
  const currentValue = cell.getValue();
  const currentStr = currentValue ? String(currentValue) : null;

  if (
    expectedPreviousValue !== undefined &&
    expectedPreviousValue !== null &&
    String(currentStr || "") !== String(expectedPreviousValue || "")
  ) {
    return {
      error: "CONFLITO: o valor foi alterado por outra origem antes desta gravação.",
      code: "CONFLICT",
      currentValue: currentStr
    };
  }

  cell.setValue(newStatus);
  return { previousValue: currentStr, newValue: newStatus, cell: dc.colLetter + rowNumber };
}

// ── Cadastro de colaborador ─────────────────────────────────────────────
function upsertEmployee(body) {
  const cadastro = body.cadastro || {};
  const sheet = ss().getSheetByName(SHEET_CHAMADA);
  const values = [CADASTRO_COLS.map(function (key) { return cadastro[key] || ""; })];

  let rowNumber = body.rowNumber;
  if (!rowNumber) {
    const lastRow = sheet.getLastRow();
    rowNumber = lastRow >= DATA_START_ROW ? lastRow + 1 : DATA_START_ROW;
  }

  sheet.getRange(rowNumber, 2, 1, CADASTRO_COLS.length).setValues(values);
  return { rowNumber: rowNumber };
}

function removeEmployee(body) {
  const sheet = ss().getSheetByName(SHEET_CHAMADA);
  const lastCol = sheet.getLastColumn();
  // Limpa a linha (não deleta fisicamente) para preservar o histórico.
  sheet.getRange(body.rowNumber, 2, 1, lastCol - 1).clearContent();
  return { ok: true };
}

// ── Usuários do sistema ──────────────────────────────────────────────────
function getUsers() {
  const sheet = ss().getSheetByName(SHEET_USERS);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const values = sheet.getRange(2, 1, lastRow - 1, 6).getValues();
  const users = [];
  values.forEach((row, i) => {
    if (!row[0]) return;
    users.push({
      rowNumber: i + 2,
      email: String(row[0]),
      nome: String(row[1] || ""),
      // Sheets pode interpretar uma senha só de números como valor numérico
      // em vez de texto — forçamos String() para nunca quebrar o site.
      senhaHash: String(row[2] == null ? "" : row[2]),
      role: String(row[3] || "viewer"),
      ativo: String(row[4]).toUpperCase() !== "FALSE",
      criadoEm: row[5] || null
    });
  });
  return users;
}

function getUserByEmail(body) {
  const email = String(body.email || "").toLowerCase();
  const users = getUsers();
  const found = users.filter(function (u) { return u.email.toLowerCase() === email; })[0];
  return found || null;
}

function createUser(body) {
  const sheet = ss().getSheetByName(SHEET_USERS);
  sheet.appendRow([
    body.email, body.nome, body.senhaHash, body.role, "TRUE", new Date().toISOString()
  ]);
  return { ok: true };
}

function updateUser(body) {
  const sheet = ss().getSheetByName(SHEET_USERS);
  const rowNumber = body.rowNumber;
  const current = sheet.getRange(rowNumber, 1, 1, 6).getValues()[0];

  const nome = body.nome !== undefined ? body.nome : current[1];
  const senhaHash = body.senhaHash !== undefined ? body.senhaHash : current[2];
  const role = body.role !== undefined ? body.role : current[3];
  const ativo = body.ativo !== undefined ? (body.ativo ? "TRUE" : "FALSE") : current[4];

  sheet.getRange(rowNumber, 2, 1, 4).setValues([[nome, senhaHash, role, ativo]]);
  return { ok: true };
}

// ── Logs de auditoria ────────────────────────────────────────────────────
function appendLog(body) {
  const sheet = ss().getSheetByName(SHEET_LOGS);
  sheet.appendRow([
    new Date().toISOString(),
    body.usuario || "",
    body.tipo || "",
    body.registro || "",
    body.campo || "",
    body.valorAnterior || "",
    body.valorNovo || "",
    body.origem || ""
  ]);
  return { ok: true };
}

function getLogs(body) {
  const sheet = ss().getSheetByName(SHEET_LOGS);
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const limit = body.limit || 500;
  const values = sheet.getRange(2, 1, lastRow - 1, 8).getValues();

  const logs = values
    .filter(function (r) { return r[0]; })
    .map(function (r) {
      return {
        dataHora: r[0],
        usuario: r[1],
        tipo: r[2],
        registro: r[3],
        campo: r[4],
        valorAnterior: r[5],
        valorNovo: r[6],
        origem: r[7]
      };
    })
    .reverse();

  return logs.slice(0, limit);
}
