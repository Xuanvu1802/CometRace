import { BOARD_NODE_MAP, clampTotalCrates } from '../data/boardMap';
import { isValidEquipmentCard } from '../data/equipmentCards';
import { normalizeZodiacId } from '../data/zodiacs';
import { GameSettings, GameState } from '../types/game';

const GAME_STATE_KEY = 'cuoc_dua_sao_choi_save_v1';
const SETTINGS_KEY = 'cuoc_dua_sao_choi_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  cometVolume: 50,
  allowDuplicateZodiacs: false,
  showMoveHints: true,
  privacyGuard: true,
  totalCrates: 32,
  turnDurationSeconds: 60,
};

export function saveGameState(state: GameState): void {
  try {
    const payload: GameState = {
      ...state,
      isDiceRolling: false,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(GAME_STATE_KEY, JSON.stringify(payload));
  } catch {
    // Bỏ qua nếu bộ nhớ đầy hoặc bị chặn
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(GAME_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.players) || parsed.players.length < 2) {
      return null;
    }
    if (parsed.players.some((p) => !BOARD_NODE_MAP[p.nodeId])) {
      return null;
    }
    if (Array.isArray(parsed.shops) && parsed.shops.some((s) => !BOARD_NODE_MAP[s.nodeId])) {
      return null;
    }
    if (
      (Array.isArray(parsed.equipmentDeck) && parsed.equipmentDeck.some((c) => !isValidEquipmentCard(c))) ||
      parsed.players.some((p) => Array.isArray(p.hand) && p.hand.some((c) => !isValidEquipmentCard(c)))
    ) {
      return null;
    }
    parsed.players = parsed.players.map((p) => ({
      ...p,
      zodiacId: normalizeZodiacId(p.zodiacId),
    }));
    parsed.activeCometReveal = null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearGameState(): void {
  try {
    localStorage.removeItem(GAME_STATE_KEY);
  } catch {
    // ignore
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    merged.totalCrates = clampTotalCrates(merged.totalCrates);
    const rawCometVol = Number(merged.cometVolume);
    merged.cometVolume = Number.isFinite(rawCometVol)
      ? Math.max(0, Math.min(100, Math.round(rawCometVol)))
      : 50;
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}
