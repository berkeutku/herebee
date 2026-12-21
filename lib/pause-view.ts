import { activePause, MAX_PAUSE_DAYS, nextTermEve, readPauses, trDate } from "./pause";
import { istanbulParts, shiftDate } from "./time";

/** PauseCard için hazır bilgiler (sunucuda hesaplanır, saat dilimi İstanbul) */
export function pauseProps(meta: Record<string, unknown> | undefined | null) {
  const today = istanbulParts().date;
  const active = activePause(readPauses(meta), today);
  const termEve = nextTermEve(today);
  return {
    active: active ? { until: active.until } : null,
    activeLabel: active ? trDate(active.until) : null,
    today,
    maxDate: shiftDate(today, MAX_PAUSE_DAYS).date,
    termEve,
    termEveLabel: trDate(termEve),
  };
}
