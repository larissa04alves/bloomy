import type { CandidateState } from "@/lib/activity-overlap";
import type { ActivityRegistration, HealthActivityInput } from "@/lib/api-types";

/** Pode marcar: não está registrada, nada do mesmo horário já foi gravado e nenhuma
 *  do mesmo horário já foi marcada (senão kcal e tempo somam em dobro). */
export function canSelect(state: CandidateState, selected: Set<string>): boolean {
  return !state.registered && !state.conflictsWith.some((c) => c.registered || selected.has(c.id));
}

export function toggleSelected(selected: Set<string>, hcId: string, states: CandidateState[]): Set<string> {
  const next = new Set(selected);
  if (next.has(hcId)) {
    next.delete(hcId);
    return next;
  }
  const state = states.find((s) => s.hcId === hcId);
  if (state && canSelect(state, selected)) next.add(hcId);
  return next;
}

/** Corpo do POST: as marcadas, com a sessão do Bloomy salvo se o interruptor foi desligado. */
export function buildRegistrations(
  candidates: HealthActivityInput[],
  states: CandidateState[],
  selected: Set<string>,
  unlinked: Set<string>,
): ActivityRegistration[] {
  const byId = new Map(states.map((s) => [s.hcId, s]));
  return candidates
    .filter((c) => selected.has(c.hcId))
    .map((c) => ({
      ...c,
      linkSessionId: unlinked.has(c.hcId) ? null : (byId.get(c.hcId)?.linkSessionId ?? null),
    }));
}
