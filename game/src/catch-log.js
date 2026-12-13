// The catch log: every fish landed today, newest first, with the running
// value of the day. This is the "what was the day worth" ledger shown in
// the sidebar and on the end-of-day summary.
export function freshCatchLog() {
  return { entries: [], dayValue: 0, dayCount: 0, bestKg: 0, bestName: '' };
}

export function recordCatch(log, species, kg, coins, hourLabel) {
  log.entries.unshift({ name: species.name, body: species.body, kg, coins, hourLabel });
  log.dayValue += coins;
  log.dayCount += 1;
  if (kg > log.bestKg) {
    log.bestKg = kg;
    log.bestName = species.name;
  }
}

export function resetDayLog(log) {
  log.entries = [];
  log.dayValue = 0;
  log.dayCount = 0;
  log.bestKg = 0;
  log.bestName = '';
}
