import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireRole } from "@/lib/permissions";
import {
  getEmployeesWithPresence,
  upsertEmployeeCadastro,
  removeEmployee,
  appendLog
} from "@/lib/googleSheets";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const data = await getEmployeesWithPresence();
  return NextResponse.json(data);
}

export async function POST(request) {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canEditCadastro");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const body = await request.json();
  const { rowNumber, cadastro, tipo } = body; // tipo: "criar" | "editar"

  const result = await upsertEmployeeCadastro({ rowNumber, cadastro });

  await appendLog({
    usuario: session.user.email,
    tipo: tipo === "criar" ? "CRIACAO_COLABORADOR" : "EDICAO_CADASTRO",
    registro: cadastro.nome,
    campo: "cadastro",
    valorAnterior: "",
    valorNovo: JSON.stringify(cadastro),
    origem: "site"
  });

  return NextResponse.json(result);
}

export async function DELETE(request) {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canEditCadastro");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const { rowNumber, nome } = await request.json();
  await removeEmployee({ rowNumber });

  await appendLog({
    usuario: session.user.email,
    tipo: "REMOCAO_COLABORADOR",
    registro: nome,
    campo: "cadastro",
    valorAnterior: nome,
    valorNovo: "",
    origem: "site"
  });

  return NextResponse.json({ ok: true });
}
