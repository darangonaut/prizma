/** Uložený postup: odomknuté úrovne, najlepšie časy, počet pokusov a nastavenia. */
export interface SaveData {
  /** Index najvzdialenejšej odomknutej úrovne. */
  unlocked: number;
  /** Najlepší čas úrovne v sekundách (podľa id). */
  best: Record<string, number>;
  deaths: number;
  /** Už zobrazené príbehové texty. */
  seen: string[];
  finished: boolean;
  lang: string;
  muted: boolean;
}

const KEY = 'prizma-save-v3';

export function emptySave(lang = 'en'): SaveData {
  return { unlocked: 0, best: {}, deaths: 0, seen: [], finished: false, lang, muted: false };
}

export function loadSave(store: Storage | null, lang: string): SaveData {
  try {
    const raw = store?.getItem(KEY);
    if (!raw) return emptySave(lang);
    const data = JSON.parse(raw) as Partial<SaveData>;
    return sanitize({ ...emptySave(lang), ...data }, lang);
  } catch {
    return emptySave(lang);
  }
}

/** Poškodené alebo ručne upravené uloženie nesmie zhodiť hru: zlé polia sa vrátia na predvolené. */
function sanitize(data: SaveData, lang: string): SaveData {
  const empty = emptySave(lang);
  const best: Record<string, number> = {};
  if (data.best && typeof data.best === 'object')
    for (const [id, v] of Object.entries(data.best))
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) best[id] = v;
  const int = (v: unknown, d: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : d;
  return {
    unlocked: int(data.unlocked, empty.unlocked),
    best,
    deaths: int(data.deaths, empty.deaths),
    seen: Array.isArray(data.seen) ? data.seen.filter((s) => typeof s === 'string') : empty.seen,
    finished: data.finished === true,
    lang: typeof data.lang === 'string' ? data.lang : empty.lang,
    muted: data.muted === true,
  };
}

export function writeSave(store: Storage | null, data: SaveData): void {
  try {
    store?.setItem(KEY, JSON.stringify(data));
  } catch {
    // Úložisko môže byť plné alebo zakázané; hra beží ďalej bez ukladania.
  }
}

/** Zapíše dokončenie úrovne: odomkne ďalšiu a uloží lepší čas. Vráti true pri novom rekorde. */
export function recordWin(
  save: SaveData,
  index: number,
  id: string,
  time: number,
  count: number,
): boolean {
  save.unlocked = Math.max(save.unlocked, Math.min(count - 1, index + 1));
  if (index === count - 1) save.finished = true;
  // Porovnáva sa zaokrúhlený čas, aby rovnaký zobrazený čas nebol „nový rekord“.
  const rounded = Math.round(time * 100) / 100;
  const old = save.best[id];
  if (old !== undefined && old <= rounded) return false;
  save.best[id] = rounded;
  return true;
}
