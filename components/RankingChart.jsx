"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function RankingChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 38)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 4 }}>
        <CartesianGrid stroke="var(--border-subtle)" horizontal={false} />
        <XAxis type="number" tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
        <YAxis
          dataKey="nome"
          type="category"
          width={140}
          tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            background: "var(--bg-surface-3)",
            border: "1px solid var(--border-default)",
            borderRadius: 8,
            fontSize: 12
          }}
        />
        <Bar dataKey="percentualAbsenteismo" fill="var(--accent-400)" radius={[0, 4, 4, 0]} name="% Absenteísmo" />
      </BarChart>
    </ResponsiveContainer>
  );
}
