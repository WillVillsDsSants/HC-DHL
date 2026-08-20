export default function MetricCard({ label, value, sublabel, tone = "neutral" }) {
  const toneColor =
    {
      positive: "var(--positive)",
      negative: "var(--negative)",
      warning: "var(--warning)",
      info: "var(--info)",
      neutral: "var(--text-primary)"
    }[tone] || "var(--text-primary)";

  return (
    <div className="card">
      <div style={{ color: "var(--text-secondary)", fontSize: "0.78rem", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: "1.9rem", fontWeight: 700, color: toneColor, lineHeight: 1 }}>{value}</div>
      {sublabel && (
        <div style={{ color: "var(--text-tertiary)", fontSize: "0.72rem", marginTop: 8 }}>{sublabel}</div>
      )}
    </div>
  );
}
