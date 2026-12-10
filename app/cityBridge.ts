export const GAME_ID = 'ratio' as const;
export const GAME_TITLE = '比與比值' as const;
export const SUBJECT = 'math' as const;
export const CITY_URL = 'https://kc03162003.github.io/hspsLG_6a/';
export const COLLECTION_URL = `${CITY_URL}?view=collection`;
export const GAME_PUBLIC_URL = 'https://kc03162003.github.io/6A-5_exam/';
export const LAUNCH_STORAGE_KEY = 'hsps-lg-ratio-launch-v1';
export const SYNC_SENT_STORAGE_KEY = 'hsps-lg-ratio-sync-sent-v1';
export const SYNC_STORAGE_KEY = 'hsps-lg-ratio-pending-sync-v1';

export type CityLaunch = {
  schemaVersion: 1;
  playerId: string;
  playerName: string;
  gameId: typeof GAME_ID;
  cityReturnUrl: string;
};

export type CityFigure = {
  figureId: string;
  name: string;
  gameId: typeof GAME_ID;
  gameTitle: typeof GAME_TITLE;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  imageUrl: string;
  description: string;
  obtainedAt: string;
};

export type CitySyncPayload = {
  schemaVersion: 1;
  eventId: string;
  playerId: string;
  playerName: string;
  gameId: typeof GAME_ID;
  gameTitle: typeof GAME_TITLE;
  subject: typeof SUBJECT;
  completed: true;
  completedAt: string;
  score: number;
  figure?: CityFigure;
};

const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0;

export function isValidCityReturnUrl(value: unknown): value is string {
  if (!text(value)) return false;
  try {
    const url = new URL(value as string);
    const expected = new URL(CITY_URL);
    return url.protocol === 'https:' && url.origin === expected.origin && url.pathname === expected.pathname && !url.search && !url.hash;
  } catch {
    return false;
  }
}

export function validateLaunch(value: unknown): CityLaunch | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (item.schemaVersion !== 1 || item.gameId !== GAME_ID || !text(item.playerId) || !text(item.playerName) || !isValidCityReturnUrl(item.cityReturnUrl)) return null;
  return {
    schemaVersion: 1,
    playerId: (item.playerId as string).trim(),
    playerName: (item.playerName as string).trim(),
    gameId: GAME_ID,
    cityReturnUrl: new URL(item.cityReturnUrl as string).href,
  };
}

export function parseLaunchHash(hash: string): CityLaunch | null {
  if (!hash.startsWith('#launch=')) return null;
  try {
    return validateLaunch(JSON.parse(decodeURIComponent(hash.slice('#launch='.length))));
  } catch {
    return null;
  }
}

export function validateSync(value: unknown): CitySyncPayload | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  if (item.schemaVersion !== 1 || item.gameId !== GAME_ID || item.gameTitle !== GAME_TITLE || item.subject !== SUBJECT || item.completed !== true || !text(item.eventId) || !text(item.playerId) || !text(item.playerName) || !text(item.completedAt) || typeof item.score !== 'number' || !Number.isFinite(item.score)) return null;
  if (item.figure !== undefined) {
    if (!item.figure || typeof item.figure !== 'object') return null;
    const figure = item.figure as Record<string, unknown>;
    const rarities = ['common', 'rare', 'epic', 'legendary'];
    if (!text(figure.figureId) || !String(figure.figureId).startsWith('ratio-') || !text(figure.name) || figure.gameId !== GAME_ID || figure.gameTitle !== GAME_TITLE || !rarities.includes(String(figure.rarity)) || !text(figure.description) || !text(figure.obtainedAt)) return null;
    try { const image = new URL(String(figure.imageUrl)); if (image.protocol !== 'https:') return null; } catch { return null; }
  }
  return item as CitySyncPayload;
}

export function makeEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(value => value.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
}

export function buildFigure(npc: {id: number; name: string; role: string; personality: string; talent: string}, obtainedAt: string): CityFigure {
  const number = String(npc.id).padStart(2, '0');
  return {
    figureId: `ratio-npc-${number}`,
    name: npc.name,
    gameId: GAME_ID,
    gameTitle: GAME_TITLE,
    rarity: 'common',
    imageUrl: `${GAME_PUBLIC_URL}game-assets/figures/ratio-npc-${number}.png`,
    description: `${npc.role}。${npc.personality}；${npc.talent}。`,
    obtainedAt,
  };
}

export function buildSyncPayload(launch: CityLaunch, score: number, figure?: CityFigure, completedAt = new Date().toISOString(), eventId = makeEventId()): CitySyncPayload {
  return {
    schemaVersion: 1,
    eventId,
    playerId: launch.playerId,
    playerName: launch.playerName,
    gameId: GAME_ID,
    gameTitle: GAME_TITLE,
    subject: SUBJECT,
    completed: true,
    completedAt,
    score: Math.max(0, Math.min(100, Math.round(score))),
    ...(figure ? {figure} : {}),
  };
}

export function syncUrl(cityReturnUrl: string, payload: CitySyncPayload): string {
  return `${cityReturnUrl}#sync=${encodeURIComponent(JSON.stringify(payload))}`;
}

export function saveLaunch(launch: CityLaunch): void {
  sessionStorage.setItem(LAUNCH_STORAGE_KEY, JSON.stringify(launch));
}

export function markSyncSent(eventId: string): void {
  sessionStorage.setItem(SYNC_SENT_STORAGE_KEY, eventId);
}

export function consumeSentSync(payload: CitySyncPayload | null): boolean {
  const sent = sessionStorage.getItem(SYNC_SENT_STORAGE_KEY);
  if (!payload || sent !== payload.eventId) return false;
  sessionStorage.removeItem(SYNC_SENT_STORAGE_KEY);
  clearPendingSync();
  return true;
}

export function clearSentSync(): void { sessionStorage.removeItem(SYNC_SENT_STORAGE_KEY); }

export function readLaunch(): CityLaunch | null {
  try {
    return validateLaunch(JSON.parse(sessionStorage.getItem(LAUNCH_STORAGE_KEY) || 'null'));
  } catch {
    return null;
  }
}

export function savePendingSync(payload: CitySyncPayload): void {
  sessionStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(payload));
}

export function readPendingSync(): CitySyncPayload | null {
  try {
    return validateSync(JSON.parse(sessionStorage.getItem(SYNC_STORAGE_KEY) || 'null'));
  } catch {
    return null;
  }
}

export function clearPendingSync(): void {
  sessionStorage.removeItem(SYNC_STORAGE_KEY);
}
