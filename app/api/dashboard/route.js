import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getEmployeesWithPresence } from "@/lib/googleSheets";
import { buildDashboardMetrics } from "@/lib/metrics";

export async function GET(request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const filters = {
    setor: searchParams.get("setor") || undefined,
    turno: searchParams.get("turno") || undefined,
    gestao: searchParams.get("gestao") || undefined,
    colaborador: searchParams.get("colaborador") || undefined,
    status: searchParams.get("status") || undefined,
    dataDe: searchParams.get("de") || undefined,
    dataAte: searchParams.get("ate") || undefined
  };

  const { employees, dateColumns } = await getEmployeesWithPresence();
  const metrics = buildDashboardMetrics(employees, dateColumns, filters);

  return NextResponse.json(metrics);
}
