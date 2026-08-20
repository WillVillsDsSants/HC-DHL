import { STATUS_LEGEND } from "@/lib/sheetsSchema";

const KIND_COLORS = {
  positivo: { bg: "var(--positive-muted)", text: "var(--positive)" },
  negativo: { bg: "var(--negative-muted)", text: "var(--negative)" },
  atencao: { bg: "var(--warning-muted)", text: "var(--warning)" },
  info: { bg: "var(--info-muted)", text: "var(--info)" },
  neutro: { bg: "var(--bg-surface-3)", text: "var(--text-secondary)" }
};

export default function StatusBadge({ status }) {
  if (!status) {
    return <span className="badge" style={{ background: "var(--bg-surface-3)", color: "var(--text-tertiary)" }}>—</span>;
  }
  const legend = STATUS_LEGEND[status];
  const colors = KIND_COLORS[legend?.kind || "neutro"];

  return (
    <span className="badge" style={{ background: colors.bg, color: colors.text }} title={legend?.label || status}>
      {status}
    </span>
  );
}
