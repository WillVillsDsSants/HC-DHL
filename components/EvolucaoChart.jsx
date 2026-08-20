"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function EvolucaoChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
        <XAxis
          dataKey="data"
          tick={{ fill: "var(--text-tertiary)", fontSize: 11 }}
          tickFormatter={(d) => d?.slice(5)}
          axisLine={{ stroke: "var(--border-subtle)" }}
          tickLine={false}
        />
        <YAxis tick={{ fill: "var(--text-tertiary)", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{
            background: "var(--bg-surface-3)",
            border: "1px solid var(--border-default)",
            borderRadius: 8,
            fontSize: 12
          }}
        />
        <Line type="monotone" dataKey="presentes" stroke="var(--positive)" strokeWidth={2} dot={false} name="Presentes" />
        <Line type="monotone" dataKey="faltas" stroke="var(--negative)" strokeWidth={2} dot={false} name="Faltas" />
      </LineChart>
    </ResponsiveContainer>
  );
}
