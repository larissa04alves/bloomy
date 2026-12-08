const WEEKDAY_LETTERS = ["S", "T", "Q", "Q", "S", "S", "D"];

/** Ansiedade de cada dia da semana (seg→dom), 0–100; dia sem registro fica fora da linha. */
export function AnsiedadeSemana({
  values,
  label,
}: {
  values: (number | null)[] | null;
  label: string | null;
}) {
  const points = (values ?? [])
    .map((v, i) => (v === null ? null : { x: 10 + i * 46.6, y: 85 - v * 0.8 }))
    .filter((p): p is { x: number; y: number } => p !== null);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">Ansiedade na semana</h2>
      <div className="rounded-card bg-white p-4 shadow-card">
        {values === null ? (
          <div aria-hidden="true" className="h-34" />
        ) : points.length === 0 ? (
          <p className="py-6 text-center text-sm font-semibold text-ink-read">
            Sem registros de ansiedade nesta semana
          </p>
        ) : (
          <>
            <svg
              viewBox="0 0 300 90"
              preserveAspectRatio="none"
              role="img"
              aria-label="Ansiedade de cada dia da semana"
              className="h-24 w-full"
            >
              <defs>
                <linearGradient id="anxiety-week" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="90">
                  <stop offset="0" stopColor="#f3b6d0" />
                  <stop offset="1" stopColor="#a8d5ba" />
                </linearGradient>
              </defs>
              {points.length > 1 ? (
                <polyline
                  fill="none"
                  stroke="url(#anxiety-week)"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points.map((p) => `${p.x},${p.y}`).join(" ")}
                />
              ) : null}
              {points.map((p) => (
                <circle
                  key={p.x}
                  cx={p.x}
                  cy={p.y}
                  r={5}
                  fill="#fff"
                  stroke="#a78bd0"
                  strokeWidth={2.5}
                />
              ))}
            </svg>
            <div className="flex justify-between px-1 text-xs font-extrabold text-ink-faint">
              {WEEKDAY_LETTERS.map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs font-semibold text-ink-read">
              <span>{label}</span>
              <span>Tranquilo ↓ · Agitado ↑</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
