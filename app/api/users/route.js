import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import { requireRole } from "@/lib/permissions";
import { getUsers, createUser, updateUser, appendLog } from "@/lib/googleSheets";

export async function GET() {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canManageUsers");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const users = await getUsers();
  // nunca expor o hash da senha para o front-end
  return NextResponse.json(users.map(({ senhaHash, ...u }) => u));
}

export async function POST(request) {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canManageUsers");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const { email, nome, senha, role } = await request.json();
  if (!email || !senha || !role) {
    return NextResponse.json({ error: "email, senha e role são obrigatórios" }, { status: 400 });
  }

  const senhaHash = await bcrypt.hash(senha, 10);
  await createUser({ email, nome, senhaHash, role });

  await appendLog({
    usuario: session.user.email,
    tipo: "CRIACAO_USUARIO",
    registro: email,
    campo: "role",
    valorAnterior: "",
    valorNovo: role,
    origem: "site"
  });

  return NextResponse.json({ ok: true });
}

export async function PATCH(request) {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canManageUsers");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const { rowNumber, nome, role, ativo, novaSenha } = await request.json();
  const senhaHash = novaSenha ? await bcrypt.hash(novaSenha, 10) : undefined;

  await updateUser({ rowNumber, nome, role, ativo, senhaHash });

  await appendLog({
    usuario: session.user.email,
    tipo: "EDICAO_USUARIO",
    registro: `linha ${rowNumber}`,
    campo: "role/ativo",
    valorAnterior: "",
    valorNovo: `role=${role} ativo=${ativo}`,
    origem: "site"
  });

  return NextResponse.json({ ok: true });
}
