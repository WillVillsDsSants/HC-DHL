import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { requireRole } from "@/lib/permissions";
import { getLogs } from "@/lib/googleSheets";

export async function GET() {
  const session = await getServerSession(authOptions);
  try {
    requireRole(session, "canViewLogs");
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 403 });
  }

  const logs = await getLogs({ limit: 500 });
  return NextResponse.json(logs);
}
