"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

const CAMPOS = [
  { key: "nome", label: "Nome" },
  { key: "operacao", label: "Operação" },
  { key: "cargo", label: "Cargo" },
  { key: "funcao", label: "Função" },
  { key: "setor", label: "Setor" },
  { key: "escala", label: "Escala" },
  { key: "turno", label: "Turno" },
  { key: "ciclo", label: "Ciclo" },
  { key: "agencia", label: "Agência" },
  { key: "coordenador", label: "Coordenador" },
  { key: "gerente", label: "Gerente" },
  { key: "supervisor", label: "Supervisor" },
  { key: "idGroot", label: "ID_GROOT" }
];

const EMPTY_FORM = CAMPOS.reduce((acc, c) => ({ ...acc, [c.key]: "" }), {});

export default function ColaboradoresPage() {
  const { data: session } = useSession();
  const canEdit = session?.user?.role === "admin";

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // rowNumber ou "novo"
  const [form, setForm] = useState(EMPTY_FORM);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/employees");
    const data = await res.json();
    setEmployees(data.employees || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search) return employees;
    const s = search.toLowerCase();
    return employees.filter((e) => (e.nome || "").toLowerCase().includes(s));
  }, [employees, search]);

  function startEdit(emp) {
    setEditing(emp.rowNumber);
    setForm(CAMPOS.reduce((acc, c) => ({ ...acc, [c.key]: emp[c.key] || "" }), {}));
  }

  function startNew() {
    setEditing("novo");
    setForm(EMPTY_FORM);
  }

  async function handleSave() {
    const rowNumber = editing === "novo" ? null : editing;
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowNumber, cadastro: form, tipo: editing === "novo" ? "criar" : "editar" })
    });
    if (!res.ok) {
      const err = await res.json();
      alert(err.error || "Erro ao salvar.");
      return;
    }
    setEditing(null);
    load();
  }

  async function handleRemove(emp) {
    if (!confirm(`Remover ${emp.nome} da base?`)) return;
    const res = await fetch("/api/employees", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowNumber: emp.rowNumber, nome: emp.nome })
    });
    if (!res.ok) {
      const err = await res.json();
      alert(err.error || "Erro ao remover.");
      return;
    }
    load();
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.4rem" }}>Colaboradores</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: "4px 0 0" }}>
            {employees.length} colaboradores cadastrados
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <input
            className="input"
            placeholder="Buscar..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {canEdit && (
            <button className="btn btn-primary" onClick={startNew}>
              + Novo colaborador
            </button>
          )}
        </div>
      </div>

      {editing && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>
            {editing === "novo" ? "Novo colaborador" : "Editar colaborador"}
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
            {CAMPOS.map((c) => (
              <label key={c.key} style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                {c.label}
                <input
                  className="input"
                  style={{ width: "100%", marginTop: 4 }}
                  value={form[c.key]}
                  onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                />
              </label>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="btn btn-primary" onClick={handleSave}>
              Salvar
            </button>
            <button className="btn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: "auto", maxHeight: "65vh" }}>
        {loading ? (
          <div style={{ padding: 20, color: "var(--text-secondary)" }}>Carregando...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Setor</th>
                <th>Turno</th>
                <th>Cargo</th>
                <th>Supervisor</th>
                {canEdit && <th></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((emp) => (
                <tr key={emp.rowNumber}>
                  <td style={{ fontWeight: 500 }}>{emp.nome}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{emp.setor || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{emp.turno || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{emp.cargo || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{emp.supervisor || "—"}</td>
                  {canEdit && (
                    <td style={{ display: "flex", gap: 8 }}>
                      <button className="btn" onClick={() => startEdit(emp)}>
                        Editar
                      </button>
                      <button className="btn" style={{ color: "var(--negative)" }} onClick={() => handleRemove(emp)}>
                        Remover
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
