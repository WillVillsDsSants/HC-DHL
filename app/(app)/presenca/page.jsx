"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import StatusBadge from "@/components/StatusBadge";
import { STATUS_LEGEND } from "@/lib/sheetsSchema";

const STATUS_OPTIONS = Object.keys(STATUS_LEGEND);

export default function PresencaPage() {
  const { data: session } = useSession();
  const canEdit = session?.user?.role === "admin" || session?.user?.role === "user";

  const [employees, setEmployees] = useState([]);
  const [dateColumns, setDateColumns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyCell, setBusyCell] = useState(null); // "rowNumber-date"
  const [search, setSearch] = useState("");
  const [windowStart, setWindowStart] = useState(0);
  const WINDOW_SIZE = 7;

  async function load() {
    setLoading(true);
    const res = await fetch("/api/employees");
    const data = await res.json();
    setEmployees(data.employees || []);
    setDateColumns(data.dateColumns || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const visibleDates = dateColumns.slice(windowStart, windowStart + WINDOW_SIZE);

  const filteredEmployees = useMemo(() => {
    if (!search) return employees;
    const s = search.toLowerCase();
    return employees.filter((e) => (e.nome || "").toLowerCase().includes(s));
  }, [employees, search]);

  async function handleChangeStatus(emp, date, currentValue, newStatus) {
    const key = `${emp.rowNumber}-${date}`;
    setBusyCell(key);

    const res = await fetch("/api/presence", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rowNumber: emp.rowNumber,
        nome: emp.nome,
        date,
        newStatus,
        previousValue: currentValue
      })
    });

    const result = await res.json();
    setBusyCell(null);

    if (!res.ok) {
      if (result.code === "CONFLICT") {
        alert(
          `Este registro foi alterado por outra origem (valor atual: "${result.currentValue || "vazio"}"). A tela será atualizada.`
        );
      } else {
        alert(result.error || "Erro ao salvar alteração.");
      }
      load();
      return;
    }

    setEmployees((prev) =>
      prev.map((e) =>
        e.rowNumber === emp.rowNumber
          ? { ...e, presenca: { ...e.presenca, [date]: newStatus } }
          : e
      )
    );
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.4rem" }}>Presença</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: "4px 0 0" }}>
            Registro de presença por colaborador e data — sincronizado com o Google Sheets
          </p>
        </div>
        <input
          className="input"
          placeholder="Buscar colaborador..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 240 }}
        />
      </div>

      <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button
          className="btn"
          onClick={() => setWindowStart((w) => Math.max(0, w - WINDOW_SIZE))}
          disabled={windowStart === 0}
        >
          ← Semana anterior
        </button>
        <div style={{ color: "var(--text-secondary)", fontSize: "0.8rem" }}>
          {visibleDates[0]?.date} a {visibleDates[visibleDates.length - 1]?.date}
        </div>
        <button
          className="btn"
          onClick={() => setWindowStart((w) => Math.min(dateColumns.length - WINDOW_SIZE, w + WINDOW_SIZE))}
          disabled={windowStart + WINDOW_SIZE >= dateColumns.length}
        >
          Próxima semana →
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: "auto", maxHeight: "70vh" }}>
        {loading ? (
          <div style={{ padding: 20, color: "var(--text-secondary)" }}>Carregando dados da planilha...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ position: "sticky", left: 0, background: "var(--bg-surface-2)", zIndex: 2 }}>Nome</th>
                <th>Setor</th>
                <th>Turno</th>
                <th>Gestão</th>
                {visibleDates.map((d) => (
                  <th key={d.date} style={{ textAlign: "center" }}>
                    {d.date.slice(8, 10)}/{d.date.slice(5, 7)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => (
                <tr key={emp.rowNumber}>
                  <td style={{ position: "sticky", left: 0, background: "var(--bg-surface-2)", fontWeight: 500 }}>
                    {emp.nome}
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>{emp.setor || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{emp.turno || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {emp.supervisor || emp.gerente || emp.coordenador || "—"}
                  </td>
                  {visibleDates.map((d) => {
                    const value = emp.presenca?.[d.date] || null;
                    const key = `${emp.rowNumber}-${d.date}`;
                    const isBusy = busyCell === key;
                    return (
                      <td key={d.date} style={{ textAlign: "center" }}>
                        {canEdit ? (
                          <select
                            value={value || ""}
                            disabled={isBusy}
                            onChange={(e) => handleChangeStatus(emp, d.date, value, e.target.value)}
                            style={{
                              background: "transparent",
                              border: "1px solid var(--border-default)",
                              borderRadius: 6,
                              color: "var(--text-primary)",
                              fontSize: "0.78rem",
                              padding: "3px 4px"
                            }}
                          >
                            <option value="">—</option>
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StatusBadge status={value} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
