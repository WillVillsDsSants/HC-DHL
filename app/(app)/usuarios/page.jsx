"use client";

import { useEffect, useState } from "react";

export default function UsuariosPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ email: "", nome: "", senha: "", role: "user" });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/users");
    if (res.ok) setUsers(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    if (!res.ok) {
      const err = await res.json();
      alert(err.error || "Erro ao criar usuário.");
      return;
    }
    setForm({ email: "", nome: "", senha: "", role: "user" });
    load();
  }

  async function toggleAtivo(user) {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowNumber: user.rowNumber, ativo: !user.ativo, role: user.role, nome: user.nome })
    });
    load();
  }

  async function changeRole(user, role) {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowNumber: user.rowNumber, role, ativo: user.ativo, nome: user.nome })
    });
    load();
  }

  return (
    <div>
      <h1 style={{ margin: 0, fontSize: "1.4rem", marginBottom: 4 }}>Usuários</h1>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 20 }}>
        Gerencie quem tem acesso ao sistema e com qual perfil
      </p>

      <form onSubmit={handleCreate} className="card" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        <input
          className="input"
          placeholder="Nome"
          value={form.nome}
          onChange={(e) => setForm({ ...form, nome: e.target.value })}
          required
        />
        <input
          className="input"
          placeholder="E-mail"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <input
          className="input"
          placeholder="Senha provisória"
          type="password"
          value={form.senha}
          onChange={(e) => setForm({ ...form, senha: e.target.value })}
          required
        />
        <select
          className="input"
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="admin">Administrador</option>
          <option value="user">Usuário</option>
          <option value="viewer">Visualizador</option>
        </select>
        <button className="btn btn-primary" type="submit">
          + Criar usuário
        </button>
      </form>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div style={{ padding: 20 }}>Carregando...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.rowNumber}>
                  <td>{u.nome}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{u.email}</td>
                  <td>
                    <select className="input" value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                      <option value="admin">Administrador</option>
                      <option value="user">Usuário</option>
                      <option value="viewer">Visualizador</option>
                    </select>
                  </td>
                  <td>
                    <span
                      className="badge"
                      style={{
                        background: u.ativo ? "var(--positive-muted)" : "var(--negative-muted)",
                        color: u.ativo ? "var(--positive)" : "var(--negative)"
                      }}
                    >
                      {u.ativo ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td>
                    <button className="btn" onClick={() => toggleAtivo(u)}>
                      {u.ativo ? "Desativar" : "Ativar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
