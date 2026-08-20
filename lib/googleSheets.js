// Todo o acesso à planilha passa por aqui, chamando o Google Apps Script
// implantado como Web App (veja /apps-script/Code.gs). Não usamos a API
// oficial do Google nem Service Account — apenas a URL do Apps Script,
// que já roda com as permissões da conta dona da planilha.
//
// Como essas chamadas acontecem sempre no servidor (rotas de API do
// Next.js, nunca direto do navegador), não existe problema de CORS.

const APPS_SCRIPT_URL = (process.env.APPS_SCRIPT_URL || "").trim();
const APPS_SCRIPT_API_KEY = (process.env.APPS_SCRIPT_API_KEY || "").trim();

async function callAppsScript(action, body = {}) {
  if (!APPS_SCRIPT_URL || !APPS_SCRIPT_API_KEY) {
    throw new Error(
      "APPS_SCRIPT_URL / APPS_SCRIPT_API_KEY não configurados. Veja .env.example."
    );
  }

  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, apiKey: APPS_SCRIPT_API_KEY, ...body }),
    cache: "no-store"
  });

  if (!res.ok) {
    throw new Error(`Falha ao chamar o Apps Script (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (data && data.error && data.code !== "CONFLICT") {
    throw new Error(data.error);
  }
  return data;
}

// ── Colaboradores + presença ─────────────────────────────────────────────
export async function getEmployeesWithPresence() {
  return callAppsScript("getEmployees");
}

export async function setPresenceStatus({ rowNumber, date, newStatus, expectedPreviousValue }) {
  const result = await callAppsScript("setPresence", {
    rowNumber,
    date,
    newStatus,
    expectedPreviousValue
  });

  if (result && result.code === "CONFLICT") {
    const err = new Error(result.error);
    err.code = "CONFLICT";
    err.currentValue = result.currentValue;
    throw err;
  }

  return result;
}

export async function upsertEmployeeCadastro({ rowNumber, cadastro }) {
  return callAppsScript("upsertEmployee", { rowNumber, cadastro });
}

export async function removeEmployee({ rowNumber }) {
  return callAppsScript("removeEmployee", { rowNumber });
}

// ── Usuários do sistema ───────────────────────────────────────────────────
export async function getUsers() {
  return callAppsScript("getUsers");
}

export async function getUserByEmail(email) {
  return callAppsScript("getUserByEmail", { email });
}

export async function createUser({ email, nome, senhaHash, role }) {
  return callAppsScript("createUser", { email, nome, senhaHash, role });
}

export async function updateUser({ rowNumber, nome, role, ativo, senhaHash }) {
  return callAppsScript("updateUser", { rowNumber, nome, role, ativo, senhaHash });
}

// ── Logs de auditoria ──────────────────────────────────────────────────────
export async function appendLog({ usuario, tipo, registro, campo, valorAnterior, valorNovo, origem }) {
  return callAppsScript("appendLog", {
    usuario,
    tipo,
    registro,
    campo,
    valorAnterior,
    valorNovo,
    origem
  });
}

export async function getLogs({ limit = 500 } = {}) {
  return callAppsScript("getLogs", { limit });
}
