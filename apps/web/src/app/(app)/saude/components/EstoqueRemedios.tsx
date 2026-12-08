"use client";

import type { Medication } from "@/lib/api-types";
import { formatDose } from "@/lib/dose";

import { buyByLabel, daysLeftLabel, stockRows } from "../hooks/format";

export function EstoqueRemedios({
  medications,
  today,
  onRegister,
}: {
  medications: Medication[];
  today: string;
  onRegister: (m: Medication) => void;
}) {
  if (medications.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-base font-bold text-ink">Estoque dos remédios</h2>
      <div className="flex flex-col gap-3 rounded-card bg-white p-4 shadow-card">
        {stockRows(medications, today).map(({ med, forecast }) =>
          forecast.kind === "none" ? (
            <div
              key={med.id}
              className="flex items-center justify-between rounded-control bg-lilac-tint-soft px-3 py-2.5"
            >
              <span className="text-xs font-semibold text-ink-read">
                {med.name} sem estoque cadastrado
              </span>
              <button
                type="button"
                onClick={() => onRegister(med)}
                className="text-xs font-bold text-coral"
              >
                Cadastrar
              </button>
            </div>
          ) : (
            <div key={med.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-ink">{med.name}</span>
                <span className="text-xs font-extrabold text-coral">
                  {forecast.kind === "empty" ? "sem estoque" : daysLeftLabel(forecast.daysLeft)}
                </span>
              </div>
              <div className="h-1.75 w-full overflow-hidden rounded-full bg-coral-tint">
                <div
                  className="h-full rounded-full bg-coral"
                  style={{ width: `${forecast.kind === "ok" ? forecast.ratio * 100 : 0}%` }}
                />
              </div>
              {forecast.kind === "ok" && (
                <span className="text-xs font-semibold text-ink-read">
                  {formatDose(med.stock ?? 0, med.doseUnit)} · {forecast.perDay} por dia · compre
                  até {buyByLabel(forecast.buyBy)}
                </span>
              )}
            </div>
          ),
        )}
      </div>
    </section>
  );
}
