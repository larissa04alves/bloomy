import type { DoseUnit } from "@/lib/api-types";

/** Rótulo singular/plural de cada unidade (abreviações e medidas não flexionam) e o
 *  nome extenso da lista de escolha. */
export const DOSE_UNIT_LABELS: Record<
  DoseUnit,
  { one: string; many: string; name: string }
> = {
  comp: { one: "comp.", many: "comp.", name: "comprimido" },
  capsula: { one: "cápsula", many: "cápsulas", name: "cápsula" },
  gotas: { one: "gota", many: "gotas", name: "gotas" },
  ml: { one: "ml", many: "ml", name: "ml" },
  g: { one: "g", many: "g", name: "g" },
  mg: { one: "mg", many: "mg", name: "mg" },
  scoop: { one: "scoop", many: "scoops", name: "scoop" },
};

export const DOSE_UNIT_OPTIONS = Object.keys(DOSE_UNIT_LABELS) as DoseUnit[];

/** Casas decimais aceitas no input e mostradas na tela; iguais para editar não arredondar
 *  (125 mcg = 0,125 mg). */
const DECIMALS = 3;

// Sem separador de milhar: "1.000" voltaria do input como 1.
const NUMBER = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: DECIMALS,
  useGrouping: false,
});

export function formatQuantity(amount: number): string {
  return NUMBER.format(amount);
}

/** Rótulo da unidade para uma quantidade (plural a partir de 2, como no PT). */
export function unitLabel(amount: number, unit: DoseUnit): string {
  const label = DOSE_UNIT_LABELS[unit];
  return amount >= 2 ? label.many : label.one;
}

/** "2 comp.", "1 scoop", "0,5 comp.", "20 gotas". */
export function formatDose(amount: number, unit: DoseUnit): string {
  return `${formatQuantity(amount)} ${unitLabel(amount, unit)}`;
}

/** "28 comp. em estoque", "sem estoque"; remédio sem estoque cadastrado → null. */
export function stockLabel(stock: number | null, unit: DoseUnit): string | null {
  if (stock === null) return null;
  return stock > 0 ? `${formatDose(stock, unit)} em estoque` : "sem estoque";
}

/** Abaixo disso (em doses, não em unidades) o estoque está acabando: 5 comp. de 1 por dose
 *  ou 50 ml de 10 por dose. */
export const LOW_STOCK_DOSES = 5;

/** Quantas doses o estoque rende. round(…, 4) como o estoque: 0,3 / 0,1 daria 2,999…, e a
 *  conta de 2 casas (0,45 / 0,09) erraria o limite. */
export function dosesLeft(stock: number, doseAmount: number): number {
  return Math.round((stock / doseAmount) * 1e4) / 1e4;
}

export function isLowStock(stock: number | null, doseAmount: number): boolean {
  return stock !== null && dosesLeft(stock, doseAmount) <= LOW_STOCK_DOSES;
}

/** Texto do input ("2,5", "10") → número; vazio ou inválido → null. */
export function parseQuantity(text: string): number | null {
  const n = Number(text.trim().replace(",", "."));
  return text.trim() === "" || !Number.isFinite(n) ? null : n;
}

/** Mantém só dígitos e uma vírgula decimal enquanto a pessoa digita. */
export function sanitizeQuantity(text: string): string {
  const [int, ...rest] = text.replace(".", ",").replace(/[^\d,]/g, "").split(",");
  return rest.length ? `${int},${rest.join("").slice(0, DECIMALS)}` : int;
}

/** Guarda do contrato da API: a mesma precisão que o input aceita. */
export function hasAtMostDecimals(n: number): boolean {
  const scaled = n * 10 ** DECIMALS;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}
