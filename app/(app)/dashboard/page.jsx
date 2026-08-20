"use client";

import { useEffect, useState, useCallback } from "react";
import MetricCard from "@/components/MetricCard";
import EvolucaoChart from "@/components/EvolucaoChart";
import RankingChart from "@/components/RankingChart";

export default function DashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ setor: "", turno: "", de: "", ate: "" });

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    const res = await fetch(`/api/dashboard?${params.toString()}`);
    const data = await res.json();
    setMetrics(data);
    setLoading(false);
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.4rem" }}>Dashboard</h1>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: "4px 0 0" }}>
            Visão geral de presença e faltas operacionais
          </p>
        </div>
      </div>

      <div className="card" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <input
          className="input"
          type="text"
          placeholder="Setor"
          value={filters.setor}
          onChange={(e) => setFilters({ ...filters, setor: e.target.value })}
        />
        <input
          className="input"
          type="text"
          placeholder="Turno"
          value={filters.turno}
          onChange={(e) => setFilters({ ...filters, turno: e.target.value })}
        />
        <input
          className="input"
          type="date"
          value={filters.de}
          onChange={(e) => setFilters({ ...filters, de: e.target.value })}
        />
        <input
          className="input"
          type="date"
          value={filters.ate}
          onChange={(e) => setFilters({ ...filters, ate: e.target.value })}
        />
        <button className="btn btn-primary" onClick={load}>
          Aplicar filtros
        </button>
      </div>

      {loading || !metrics ? (
        <div style={{ color: "var(--text-secondary)" }}>Carregando indicadores...</div>
      ) : (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
              marginBottom: 20
            }}
          >
            <MetricCard label="Colaboradores ativos" value={metrics.colaboradoresAtivos} />
            <MetricCard label="Total de faltas" value={metrics.totalFaltas} tone="negative" />
            <MetricCard label="% Presença" value={`${metrics.percentualPresenca}%`} tone="positive" />
            <MetricCard label="% Absenteísmo" value={`${metrics.percentualAbsenteismo}%`} tone="negative" />
            <MetricCard label="Aderência" value={`${metrics.aderencia}%`} tone="info" />
            <MetricCard label="Registros no período" value={metrics.totalRegistros} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 16, marginBottom: 16 }}>
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>Evolução diária</h3>
              <EvolucaoChart data={metrics.evolucaoDiaria} />
            </div>
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>Faltas por turno</h3>
              <RankingChart data={metrics.porTurno} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>Ranking de absenteísmo por setor</h3>
              <RankingChart data={metrics.porSetor} />
            </div>
            <div className="card">
              <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>Ranking de absenteísmo por gestão</h3>
              <RankingChart data={metrics.porGestao} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
