import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { BOT_DEFAULT_NAMES } from '../game/BotAI';
import { createInitialGameState } from '../game/engine';
import { shuffleArray } from '../data/equipmentCards';
import { PAWN_COLORS, ZODIACS } from '../data/zodiacs';
import {
  BotDifficulty,
  GameSettings,
  GameState,
  GuestPlayerIdentity,
  MatchStateDoc,
  MultiplayerRoom,
  RoomMember,
  SetupPlayerDraft,
  ZodiacId,
} from '../types/game';
import {
  db,
  handleFirestoreError,
  OperationType,
  stripUndefined,
} from '../lib/firebase';

const GUEST_UID_KEY = 'lhmn_guest_uid_v1';
const GUEST_NAME_KEY = 'lhmn_guest_name_v1';
const RECENT_ROOMS_KEY = 'lhmn_recent_rooms_v1';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCodeFormat(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function sanitizeDisplayName(raw: string, fallback = 'Tay đua', maxLen = 24): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

export function getActiveResponderUid(state: GameState): string {
  if (state.pendingReaction) {
    const defender = state.players.find((p) => p.id === state.pendingReaction?.defenderPlayerId);
    if (!defender || defender.isBot) return '';
    return defender.uid ?? '';
  }
  const current = state.players[state.currentPlayerIndex];
  if (!current || current.isBot) return '';
  return current.uid ?? '';
}

function getCurrentPlayerUid(state: GameState): string {
  const current = state.players[state.currentPlayerIndex];
  if (!current || current.isBot) return '';
  return current.uid ?? '';
}

function prepareStateForFirestore(state: GameState): GameState {
  // Keep logs bounded so document stays compact (~20-40KB, far under 1MB)
  const bounded: GameState = {
    ...state,
    isDiceRolling: false,
    logs: state.logs.slice(0, 60),
  };
  return stripUndefined(bounded);
}

function generateGuestUid(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `gst_${rand}`;
}

export function getOrCreateGuestIdentity(): GuestPlayerIdentity {
  let uid = '';
  let displayName = '';
  try {
    uid = window.sessionStorage.getItem(GUEST_UID_KEY) ?? '';
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(uid)) {
      uid = generateGuestUid();
      window.sessionStorage.setItem(GUEST_UID_KEY, uid);
    }
    displayName = (window.localStorage.getItem(GUEST_NAME_KEY) ?? '').trim().slice(0, 24);
  } catch {
    uid = generateGuestUid();
  }
  return { uid, displayName };
}

export function saveGuestDisplayName(raw: string): string {
  const clean = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  try {
    if (clean) {
      window.localStorage.setItem(GUEST_NAME_KEY, clean);
    }
  } catch {
    // ignore storage errors
  }
  return clean;
}

export function saveRecentRoomCode(codeRaw: string): void {
  const code = normalizeRoomCode(codeRaw);
  if (!isValidRoomCodeFormat(code)) return;
  try {
    const existing = getRecentRoomCodes().filter((c) => c !== code);
    const next = [code, ...existing].slice(0, 5);
    window.sessionStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function removeRecentRoomCode(codeRaw: string): void {
  const code = normalizeRoomCode(codeRaw);
  try {
    const next = getRecentRoomCodes().filter((c) => c !== code);
    window.sessionStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function getRecentRoomCodes(): string[] {
  try {
    const raw = window.sessionStorage.getItem(RECENT_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && isValidRoomCodeFormat(item))
      .slice(0, 5);
  } catch {
    return [];
  }
}

export async function createRoom(
  player: GuestPlayerIdentity,
  memberDraft: { displayName: string; zodiacId: ZodiacId; pawnColor: string },
  options: {
    maxPlayers?: number;
    botCount?: number;
    botDifficulty?: BotDifficulty;
    allowDuplicateZodiacs?: boolean;
  } = {}
): Promise<string> {
  const displayName = sanitizeDisplayName(memberDraft.displayName, 'Chủ phòng', 24);
  const hostName = sanitizeDisplayName(memberDraft.displayName, 'Chủ phòng', 32);

  // Pick a unique 6-character code
  let code = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const existingSnap = await getDoc(doc(db, 'rooms', code)).catch(() => null);
    if (!existingSnap || !existingSnap.exists()) break;
    code = generateRoomCode();
  }

  const roomRef = doc(db, 'rooms', code);
  const memberRef = doc(db, 'rooms', code, 'members', player.uid);
  const maxPlayers = Math.min(6, Math.max(2, options.maxPlayers ?? 6));
  const botCount = Math.min(5, Math.max(0, options.botCount ?? 1));
  const botDifficulty: BotDifficulty = options.botDifficulty ?? 'NORMAL';
  const allowDuplicateZodiacs = Boolean(options.allowDuplicateZodiacs ?? false);

  try {
    const batch = writeBatch(db);
    batch.set(roomRef, {
      code,
      hostUid: player.uid,
      hostName,
      status: 'LOBBY',
      maxPlayers,
      botCount,
      botDifficulty,
      allowDuplicateZodiacs,
      memberUids: [player.uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(memberRef, {
      uid: player.uid,
      displayName,
      zodiacId: memberDraft.zodiacId,
      pawnColor: memberDraft.pawnColor,
      ready: true,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    saveRecentRoomCode(code);
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${code}`);
  }
}

export async function getRoomInfo(codeRaw: string): Promise<MultiplayerRoom | null> {
  const code = normalizeRoomCode(codeRaw);
  if (!isValidRoomCodeFormat(code)) return null;
  try {
    const snap = await getDoc(doc(db, 'rooms', code));
    if (!snap.exists()) return null;
    return snap.data() as MultiplayerRoom;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rooms/${code}`);
  }
}

export async function getMatchStateDoc(codeRaw: string): Promise<MatchStateDoc | null> {
  const code = normalizeRoomCode(codeRaw);
  if (!isValidRoomCodeFormat(code)) return null;
  try {
    const snap = await getDoc(doc(db, 'rooms', code, 'state', 'current'));
    if (!snap.exists()) return null;
    return snap.data() as MatchStateDoc;
  } catch {
    return null;
  }
}

export async function joinRoom(
  codeRaw: string,
  player: GuestPlayerIdentity,
  memberDraft: { displayName: string; zodiacId: ZodiacId; pawnColor: string }
): Promise<{ ok: true; room: MultiplayerRoom } | { ok: false; error: string }> {
  const code = normalizeRoomCode(codeRaw);
  if (!isValidRoomCodeFormat(code)) {
    return { ok: false, error: 'Mã phòng phải gồm đúng 6 ký tự chữ/số.' };
  }

  const roomRef = doc(db, 'rooms', code);
  const memberRef = doc(db, 'rooms', code, 'members', player.uid);
  const displayName = sanitizeDisplayName(memberDraft.displayName, 'Tay đua', 24);

  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) {
      return { ok: false, error: `Không tìm thấy phòng ${code}. Hãy kiểm tra lại mã phòng.` };
    }
    const room = snap.data() as MultiplayerRoom;

    // Already inside this room → allow seamless rejoin (lobby or active game!)
    if (room.memberUids.includes(player.uid)) {
      saveRecentRoomCode(code);
      return { ok: true, room };
    }

    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'Phòng này đã bắt đầu hoặc đã kết thúc.' };
    }

    if (room.memberUids.length >= room.maxPlayers) {
      return { ok: false, error: 'Phòng đã đầy người chơi.' };
    }

    const batch = writeBatch(db);
    batch.update(roomRef, {
      memberUids: arrayUnion(player.uid),
      updatedAt: serverTimestamp(),
    });
    batch.set(memberRef, {
      uid: player.uid,
      displayName,
      zodiacId: memberDraft.zodiacId,
      pawnColor: memberDraft.pawnColor,
      ready: false,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    saveRecentRoomCode(code);
    return { ok: true, room: { ...room, memberUids: [...room.memberUids, player.uid] } };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${code}`);
  }
}

export async function updateMemberProfile(
  code: string,
  uid: string,
  patch: Partial<Pick<RoomMember, 'displayName' | 'zodiacId' | 'pawnColor' | 'ready'>>
): Promise<void> {
  const memberRef = doc(db, 'rooms', code, 'members', uid);
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.displayName !== undefined) {
    cleanPatch.displayName = sanitizeDisplayName(patch.displayName, 'Tay đua', 24);
  }
  if (patch.zodiacId !== undefined) cleanPatch.zodiacId = patch.zodiacId;
  if (patch.pawnColor !== undefined) cleanPatch.pawnColor = patch.pawnColor;
  if (patch.ready !== undefined) cleanPatch.ready = patch.ready;

  try {
    await updateDoc(memberRef, cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${code}/members/${uid}`);
  }
}

export async function updateRoomSettings(
  code: string,
  patch: Partial<Pick<MultiplayerRoom, 'maxPlayers' | 'botCount' | 'botDifficulty' | 'allowDuplicateZodiacs'>>
): Promise<void> {
  const roomRef = doc(db, 'rooms', code);
  try {
    await updateDoc(roomRef, {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${code}`);
  }
}

export async function leaveRoom(code: string, uid: string, isHost: boolean): Promise<void> {
  const roomRef = doc(db, 'rooms', code);
  const memberRef = doc(db, 'rooms', code, 'members', uid);
  try {
    if (isHost) {
      await updateDoc(roomRef, {
        status: 'FINISHED',
        updatedAt: serverTimestamp(),
      });
    } else {
      const batch = writeBatch(db);
      batch.update(roomRef, {
        memberUids: arrayRemove(uid),
        updatedAt: serverTimestamp(),
      });
      batch.delete(memberRef);
      await batch.commit();
    }
    removeRecentRoomCode(code);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${code}`);
  }
}

export async function startMultiplayerMatch(
  room: MultiplayerRoom,
  members: RoomMember[],
  settings: GameSettings
): Promise<MatchStateDoc> {
  const hostUid = room.hostUid;
  const orderedMembers = [...members].sort((a, b) => {
    if (a.uid === hostUid) return -1;
    if (b.uid === hostUid) return 1;
    return a.displayName.localeCompare(b.displayName);
  });

  const usedZodiacs = new Set<string>(orderedMembers.map((m) => m.zodiacId));
  const usedColors = new Set<string>(orderedMembers.map((m) => m.pawnColor));

  const drafts: SetupPlayerDraft[] = orderedMembers.map((m, idx) => ({
    id: `mp_${idx + 1}`,
    uid: m.uid,
    name: sanitizeDisplayName(m.displayName, `Người chơi ${idx + 1}`, 24),
    zodiacId: m.zodiacId,
    pawnColor: m.pawnColor,
    isBot: false,
  }));

  const effectiveBots = Math.min(room.botCount, Math.max(0, 6 - drafts.length));
  for (let b = 0; b < effectiveBots; b++) {
    const freeZodiac =
      ZODIACS.find((z) => !usedZodiacs.has(z.id)) ?? ZODIACS[(drafts.length + b) % ZODIACS.length];
    usedZodiacs.add(freeZodiac.id);
    const freeColor =
      PAWN_COLORS.find((c) => !usedColors.has(c.hex))?.hex ??
      PAWN_COLORS[(drafts.length + b) % PAWN_COLORS.length].hex;
    usedColors.add(freeColor);

    drafts.push({
      id: `bot_${b + 1}`,
      name: BOT_DEFAULT_NAMES[b] ?? `Bot ${b + 1}`,
      zodiacId: freeZodiac.id,
      pawnColor: freeColor,
      isBot: true,
      botDifficulty: room.botDifficulty,
    });
  }

  // Ngẫu nhiên thứ tự lượt chơi & người đi trước cho chế độ online
  const randomizedDrafts = shuffleArray(drafts);

  const initialState = createInitialGameState(randomizedDrafts, {
    ...settings,
    allowDuplicateZodiacs: room.allowDuplicateZodiacs,
    privacyGuard: false, // Online players only see their own hands!
  });
  const cleanState = prepareStateForFirestore(initialState);

  const matchDoc: MatchStateDoc = {
    roomCode: room.code,
    version: 1,
    phase: cleanState.phase,
    round: cleanState.round,
    currentPlayerUid: getCurrentPlayerUid(cleanState),
    activeResponderUid: getActiveResponderUid(cleanState),
    lastActionBy: hostUid,
    state: cleanState,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'rooms', room.code, 'state', 'current'), {
      ...matchDoc,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'rooms', room.code), {
      status: 'PLAYING',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return matchDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${room.code}/state/current`);
  }
}

export async function pushGameState(
  roomCode: string,
  nextState: GameState,
  actorUid: string
): Promise<number> {
  const stateRef = doc(db, 'rooms', roomCode, 'state', 'current');
  const roomRef = doc(db, 'rooms', roomCode);
  const cleanState = prepareStateForFirestore(nextState);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(stateRef);
      if (!snap.exists()) {
        throw new Error('Không tìm thấy trạng thái trận đấu.');
      }
      const existingDoc = snap.data() as MatchStateDoc;
      if (existingDoc.phase === 'GAME_OVER') {
        return existingDoc.version;
      }
      const nextVersion = existingDoc.version + 1;

      tx.update(stateRef, {
        version: nextVersion,
        phase: cleanState.phase,
        round: cleanState.round,
        currentPlayerUid: getCurrentPlayerUid(cleanState),
        activeResponderUid: getActiveResponderUid(cleanState),
        lastActionBy: actorUid,
        state: cleanState,
        updatedAt: serverTimestamp(),
      });

      if (cleanState.phase === 'GAME_OVER') {
        tx.update(roomRef, {
          status: 'FINISHED',
          updatedAt: serverTimestamp(),
        });
      }
      return nextVersion;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomCode}/state/current`);
  }
}

export function subscribeRoom(
  code: string,
  onData: (room: MultiplayerRoom | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `rooms/${code}`;
  return onSnapshot(
    doc(db, 'rooms', code),
    (snap) => {
      onData(snap.exists() ? (snap.data() as MultiplayerRoom) : null);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeRoomMembers(
  code: string,
  onData: (members: RoomMember[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `rooms/${code}/members`;
  const q = query(collection(db, 'rooms', code, 'members'), limit(6));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as RoomMember));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMatchState(
  code: string,
  onData: (matchDoc: MatchStateDoc | null) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = `rooms/${code}/state/current`;
  return onSnapshot(
    doc(db, 'rooms', code, 'state', 'current'),
    (snap) => {
      onData(snap.exists() ? (snap.data() as MatchStateDoc) : null);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function listMyRooms(uid: string): Promise<MultiplayerRoom[]> {
  const codes = getRecentRoomCodes();
  if (codes.length === 0) return [];
  const results: MultiplayerRoom[] = [];
  for (const code of codes) {
    try {
      const snap = await getDoc(doc(db, 'rooms', code));
      if (!snap.exists()) {
        removeRecentRoomCode(code);
        continue;
      }
      const room = snap.data() as MultiplayerRoom;
      if (room.status === 'FINISHED' || !room.memberUids.includes(uid)) {
        removeRecentRoomCode(code);
        continue;
      }
      results.push(room);
    } catch {
      // ignore single failed lookup
    }
  }
  return results;
}
