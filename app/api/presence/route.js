import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireRole } from "@/lib/permissions";
import { setPresenceStatus, appendLog } from "@/lib/googleSheets";

export async function PATCH(request) {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canEditPresenca");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const { rowNumber, nome, date, newStatus, previousValue } = await request.json();

  if (!rowNumber || !date || !newStatus) {
    return NextResponse.json({ error: "Campos obrigatórios: rowNumber, date, newStatus" }, { status: 400 });
  }

  try {
    const result = await setPresenceStatus({
      rowNumber,
      date,
      newStatus,
      expectedPreviousValue: previousValue
    });

    await appendLog({
      usuario: session.user.email,
      tipo: "ALTERACAO_PRESENCA",
      registro: nome || `linha ${rowNumber}`,
      campo: date,
      valorAnterior: result.previousValue,
      valorNovo: result.newValue,
      origem: "site"
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    if (e.code === "CONFLICT") {
      return NextResponse.json(
        {
          error: e.message,
          code: "CONFLICT",
          currentValue: e.currentValue
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
