// Rode com: npm run seed
// Cria o primeiro usuário administrador na aba Usuarios_Sistema, chamando
// o Google Apps Script (o mesmo backend que o site usa).
//
// Pré-requisitos:
//   1. Já ter colado apps-script/Code.gs na planilha e rodado "ensureSetup"
//      uma vez pelo editor do Apps Script (isso cria as abas necessárias).
//   2. Já ter implantado o Apps Script como Web App e copiado a URL.
//   3. Ter preenchido o .env com APPS_SCRIPT_URL, APPS_SCRIPT_API_KEY,
//      SEED_ADMIN_EMAIL, SEED_ADMIN_NOME, SEED_ADMIN_SENHA.

import "dotenv/config";
import bcrypt from "bcryptjs";

const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL;
const APPS_SCRIPT_API_KEY = process.env.APPS_SCRIPT_API_KEY;

async function call(action, body = {}) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, apiKey: APPS_SCRIPT_API_KEY, ...body })
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data;
}

async function main() {
  if (!APPS_SCRIPT_URL || !APPS_SCRIPT_API_KEY) {
    throw new Error("Configure APPS_SCRIPT_URL e APPS_SCRIPT_API_KEY no .env");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminNome = process.env.SEED_ADMIN_NOME || "Administrador";
  const adminSenha = process.env.SEED_ADMIN_SENHA;

  if (!adminEmail || !adminSenha) {
    console.log("SEED_ADMIN_EMAIL/SEED_ADMIN_SENHA não definidos — nada a fazer.");
    return;
  }

  console.log("Garantindo que as abas Usuarios_Sistema e Logs_Sistema existem...");
  await call("ensureSetup");

  const existing = await call("getUserByEmail", { email: adminEmail });
  if (existing) {
    console.log(`Usuário admin "${adminEmail}" já existe, pulando.`);
    return;
  }

  const senhaHash = await bcrypt.hash(adminSenha, 10);
  await call("createUser", { email: adminEmail, nome: adminNome, senhaHash, role: "admin" });

  console.log(`Usuário admin "${adminEmail}" criado com sucesso.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
