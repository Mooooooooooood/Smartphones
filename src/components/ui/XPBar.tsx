/** Gradient XP / progress bar. `value` is 0..1. Give a `label` when the text around it doesn't say the same. */
export default function XPBar({
  value,
  label,
  className = "",
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div
      className={`px-track h-3 w-full ${className}`}
      {...(label ? { role: "progressbar", "aria-label": label, "aria-valuenow": Math.round(pct) } : {})}
    >
      <div className="px-track-fill" style={{ width: `${pct}%`, "--fill": "var(--color-brass)" } as React.CSSProperties} />
    </div>
  );
}
