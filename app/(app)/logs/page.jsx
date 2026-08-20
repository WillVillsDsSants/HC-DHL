"use client";

import { useEffect, useState } from "react";

export default function LogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/logs")
      .then((r) => r.json())
      .then((data) => {
        setLogs(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, []);

  return (
    <div>
      <h1 style={{ margin: 0, fontSize: "1.4rem", marginBottom: 4 }}>Logs de auditoria</h1>
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: 20 }}>
        Histórico de todas as alterações realizadas pelo site
      </p>

      <div className="card" style={{ padding: 0, overflow: "auto", maxHeight: "75vh" }}>
        {loading ? (
          <div style={{ padding: 20 }}>Carregando...</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Data/Hora</th>
                <th>Usuário</th>
                <th>Tipo</th>
                <th>Registro</th>
                <th>Campo</th>
                <th>Valor anterior</th>
                <th>Valor novo</th>
                <th>Origem</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, i) => (
                <tr key={i}>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {new Date(log.dataHora).toLocaleString("pt-BR")}
                  </td>
                  <td>{log.usuario}</td>
                  <td>
                    <span className="badge" style={{ background: "var(--bg-surface-3)", color: "var(--text-secondary)" }}>
                      {log.tipo}
                    </span>
                  </td>
                  <td>{log.registro}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{log.campo}</td>
                  <td style={{ color: "var(--negative)" }}>{log.valorAnterior || "—"}</td>
                  <td style={{ color: "var(--positive)" }}>{log.valorNovo || "—"}</td>
                  <td style={{ color: "var(--text-tertiary)" }}>{log.origem}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
