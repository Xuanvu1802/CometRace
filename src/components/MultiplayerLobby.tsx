import {
  ArrowLeft,
  BookMarked,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Link2,
  Loader2,
  Play,
  RefreshCw,
  UserRound,
  Users,
  Wifi,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PAWN_COLORS, ZODIAC_MAP, ZODIACS } from '../data/zodiacs';
import { BOT_DEFAULT_NAMES, BOT_DIFFICULTY_META } from '../game/BotAI';
import {
  createRoom,
  isValidRoomCodeFormat,
  joinRoom,
  leaveRoom,
  listMyRooms,
  normalizeRoomCode,
  saveGuestDisplayName,
  startMultiplayerMatch,
  subscribeRoom,
  subscribeRoomMembers,
  updateMemberProfile,
  updateRoomSettings,
} from '../services/multiplayerService';
import {
  BotDifficulty,
  GameSettings,
  GuestPlayerIdentity,
  MultiplayerRoom,
  RoomMember,
  ZodiacId,
} from '../types/game';
import { ZodiacAvatar } from './ZodiacAvatar';

interface MultiplayerLobbyProps {
  user: GuestPlayerIdentity;
  initialRoomCode: string | null;
  settings: GameSettings;
  onUpdateName: (name: string) => void;
  onOpenLibrary?: () => void;
  onBack: () => void;
  onRoomEntered: (room: MultiplayerRoom) => void;
  onMatchStarted: (room: MultiplayerRoom) => void;
}

const DIFFICULTIES: BotDifficulty[] = ['EASY', 'NORMAL', 'HARD'];

export function MultiplayerLobby({
  user,
  initialRoomCode,
  settings,
  onUpdateName,
  onOpenLibrary,
  onBack,
  onRoomEntered,
  onMatchStarted,
}: MultiplayerLobbyProps) {
  const [displayName, setDisplayName] = useState<string>(() =>
    (user.displayName ?? '').trim().slice(0, 24)
  );
  const [selectedZodiac, setSelectedZodiac] = useState<ZodiacId>(ZODIACS[0].id);
  const [selectedColor, setSelectedColor] = useState<string>(PAWN_COLORS[0].hex);
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');
  const [joinCodeInput, setJoinCodeInput] = useState<string>(
    initialRoomCode ? normalizeRoomCode(initialRoomCode) : ''
  );

  // Create-room defaults
  const [createBotCount, setCreateBotCount] = useState<number>(0);
  const [createBotDiff, setCreateBotDiff] = useState<BotDifficulty>('NORMAL');
  const [createMaxPlayers, setCreateMaxPlayers] = useState<number>(6);
  const [createAllowDup, setCreateAllowDup] = useState<boolean>(settings.allowDuplicateZodiacs);

  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<MultiplayerRoom | null>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [myRooms, setMyRooms] = useState<MultiplayerRoom[]>([]);

  const [busy, setBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lobbyNotice, setLobbyNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const prevMembersRef = useRef<RoomMember[]>([]);
  const lobbyNoticeTimerRef = useRef<number | null>(null);

  // Load user's existing active rooms (exact doc lookups, no collection scan)
  const refreshMyRooms = useCallback(async () => {
    try {
      const list = await listMyRooms(user.uid);
      setMyRooms(list);
    } catch {
      // Non-fatal in lobby list
    }
  }, [user.uid]);

  useEffect(() => {
    if (!activeRoomCode) {
      void refreshMyRooms();
    }
  }, [activeRoomCode, refreshMyRooms]);

  // Live subscriptions when inside a room
  useEffect(() => {
    if (!activeRoomCode || !user) return;
    const unsubRoom = subscribeRoom(
      activeRoomCode,
      (nextRoom) => {
        if (!nextRoom) {
          setErrorMsg('Phòng không còn tồn tại hoặc đã đóng.');
          setActiveRoomCode(null);
          setRoom(null);
          return;
        }
        setRoom(nextRoom);
        if (nextRoom.status === 'PLAYING') {
          onMatchStarted(nextRoom);
        } else if (nextRoom.status === 'FINISHED') {
          setErrorMsg('Phòng chờ đã đóng.');
          setActiveRoomCode(null);
          setRoom(null);
        }
      },
      () => {
        setErrorMsg('Mất quyền truy cập hoặc không thể đồng bộ phòng.');
        setActiveRoomCode(null);
        setRoom(null);
      }
    );

    const unsubMembers = subscribeRoomMembers(
      activeRoomCode,
      (nextMembers) => {
        const prevMembers = prevMembersRef.current;
        if (prevMembers.length > 0) {
          const leftMembers = prevMembers.filter(
            (pm) => pm.uid !== user.uid && !nextMembers.some((nm) => nm.uid === pm.uid)
          );
          if (leftMembers.length > 0) {
            const names = leftMembers.map((m) => m.displayName).join(', ');
            setLobbyNotice(`${names} đã rời khỏi phòng!`);
            if (lobbyNoticeTimerRef.current) window.clearTimeout(lobbyNoticeTimerRef.current);
            lobbyNoticeTimerRef.current = window.setTimeout(() => setLobbyNotice(null), 3500);
          }
        }
        prevMembersRef.current = nextMembers;
        setMembers(nextMembers);
        const me = nextMembers.find((m) => m.uid === user.uid);
        if (me) {
          setSelectedZodiac(me.zodiacId);
          setSelectedColor(me.pawnColor);
          setDisplayName(me.displayName);
        }
      },
      () => {
        // Handled by room listener
      }
    );

    return () => {
      unsubRoom();
      unsubMembers();
      if (lobbyNoticeTimerRef.current) window.clearTimeout(lobbyNoticeTimerRef.current);
      prevMembersRef.current = [];
    };
  }, [activeRoomCode, user, onMatchStarted]);

  const commitDisplayName = (raw: string): string => {
    const clean = saveGuestDisplayName(raw);
    if (clean) {
      onUpdateName(clean);
    }
    return clean;
  };

  const handleCreateRoom = async () => {
    const cleanName = commitDisplayName(displayName);
    if (!cleanName) {
      setErrorMsg('Vui lòng nhập tên hiển thị của bạn trước khi tạo phòng.');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      const code = await createRoom(
        { ...user, displayName: cleanName },
        {
          displayName: cleanName,
          zodiacId: selectedZodiac,
          pawnColor: selectedColor,
        },
        {
          maxPlayers: createMaxPlayers,
          botCount: createBotCount,
          botDifficulty: createBotDiff,
          allowDuplicateZodiacs: createAllowDup,
        }
      );
      setDisplayName(cleanName);
      setActiveRoomCode(code);
      onRoomEntered({
        code,
        hostUid: user.uid,
        hostName: cleanName.slice(0, 32),
        status: 'LOBBY',
        maxPlayers: createMaxPlayers,
        botCount: createBotCount,
        botDifficulty: createBotDiff,
        allowDuplicateZodiacs: createAllowDup,
        memberUids: [user.uid],
      });
    } catch {
      setErrorMsg('Không thể tạo phòng mới. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (codeToJoin?: string) => {
    const cleanName = commitDisplayName(displayName || 'Tay đua');
    if (!displayName.trim() && !codeToJoin) {
      setErrorMsg('Vui lòng nhập tên hiển thị của bạn trước khi vào phòng.');
      return;
    }
    const normalized = normalizeRoomCode(codeToJoin ?? joinCodeInput);
    if (!isValidRoomCodeFormat(normalized)) {
      setErrorMsg('Mã phòng phải gồm đúng 6 ký tự chữ/số.');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await joinRoom(normalized, { ...user, displayName: cleanName }, {
        displayName: cleanName,
        zodiacId: selectedZodiac,
        pawnColor: selectedColor,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setDisplayName(cleanName);
      onRoomEntered(res.room);
      if (res.room.status === 'PLAYING') {
        onMatchStarted(res.room);
      } else {
        setActiveRoomCode(res.room.code);
        setRoom(res.room);
      }
    } catch {
      setErrorMsg('Không thể vào phòng. Hãy kiểm tra lại mã phòng.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveRoom = async () => {
    if (!activeRoomCode || !room || !user) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await leaveRoom(activeRoomCode, user.uid, room.hostUid === user.uid);
      setActiveRoomCode(null);
      setRoom(null);
      setMembers([]);
      void refreshMyRooms();
    } catch {
      setErrorMsg('Không thể rời phòng lúc này.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (kind: 'code' | 'link') => {
    if (!room) return;
    const value =
      kind === 'code'
        ? room.code
        : `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(kind);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setErrorMsg(`Mã phòng của bạn: ${room.code}`);
    }
  };

  const handleUpdateMyMember = async (
    patch: Partial<Pick<RoomMember, 'displayName' | 'zodiacId' | 'pawnColor' | 'ready'>>
  ) => {
    if (!activeRoomCode) return;
    setErrorMsg(null);
    if (patch.displayName !== undefined) {
      const saved = commitDisplayName(patch.displayName);
      if (saved) patch = { ...patch, displayName: saved };
    }
    try {
      await updateMemberProfile(activeRoomCode, user.uid, patch);
    } catch {
      setErrorMsg('Không thể cập nhật lựa chọn nhân vật.');
    }
  };

  const handleUpdateHostSettings = async (
    patch: Partial<Pick<MultiplayerRoom, 'maxPlayers' | 'botCount' | 'botDifficulty' | 'allowDuplicateZodiacs'>>
  ) => {
    if (!activeRoomCode || !room || !user || room.hostUid !== user.uid) return;
    setErrorMsg(null);
    try {
      await updateRoomSettings(activeRoomCode, patch);
    } catch {
      setErrorMsg('Không thể cập nhật cài đặt phòng.');
    }
  };

  const handleStartMatch = async () => {
    if (!room || !user || room.hostUid !== user.uid) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await startMultiplayerMatch(room, members, settings);
    } catch {
      setErrorMsg('Không thể bắt đầu trận đấu. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const isHost = Boolean(room && user && room.hostUid === user.uid);
  const myMember = user ? members.find((m) => m.uid === user.uid) ?? null : null;
  const effectiveBots = room ? Math.min(room.botCount, Math.max(0, 6 - members.length)) : 0;
  const totalSlots = members.length + effectiveBots;
  const allGuestsReady = members.every((m) => m.uid === room?.hostUid || m.ready);
  const hasDupZodiacs =
    Boolean(room && !room.allowDuplicateZodiacs) &&
    new Set(members.map((m) => m.zodiacId)).size !== members.length;
  const canStart =
    isHost && totalSlots >= 2 && allGuestsReady && !hasDupZodiacs && !busy;

  const takenZodiacsByOthers = new Set(
    members.filter((m) => m.uid !== user?.uid).map((m) => m.zodiacId)
  );

  // ==================== VIEW 1: CREATE / JOIN ROOM (NAME ONLY — NO LOGIN!) ====================
  if (!room) {
    return (
      <div className="min-h-screen cosmic-table-bg text-white flex flex-col">
        <header className="max-w-6xl w-full mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
          <button
            onClick={onBack}
            className="comic-btn flex items-center gap-2 px-4 py-2 rounded-xl bg-[#252b54] hover:bg-[#31386c] text-sm font-semibold border border-white/15 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại
          </button>

          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-amber-300">
            Phòng Chơi Trực Tuyến
          </h1>

          <div className="flex items-center gap-3 shrink-0">
            {onOpenLibrary && (
              <button
                onClick={onOpenLibrary}
                className="comic-btn flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-xs font-bold border border-amber-400/40 cursor-pointer whitespace-nowrap"
              >
                <BookMarked className="w-3.5 h-3.5" />
                Thư viện
              </button>
            )}
            <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold whitespace-nowrap">
              <Wifi className="w-4 h-4" />
              Chỉ cần nhập tên
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {errorMsg && (
            <div className="lg:col-span-12 p-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-sm font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Shared Player Name Banner */}
          <section className="lg:col-span-12 rounded-2xl bg-[#212649] border-2 border-amber-400/80 comic-shadow px-5 py-4 flex flex-wrap items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
              <UserRound className="w-6 h-6 text-amber-300" />
            </div>
            <div className="flex-1 min-w-[220px]">
              <label
                htmlFor="guest-display-name"
                className="block text-xs font-extrabold text-amber-300 mb-1"
              >
                Tên hiển thị của bạn (dùng để Tạo phòng hoặc Vào phòng)
              </label>
              <input
                id="guest-display-name"
                type="text"
                maxLength={24}
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                onBlur={() => {
                  if (displayName.trim()) commitDisplayName(displayName);
                }}
                className="w-full max-w-md px-3.5 py-2.5 rounded-xl bg-[#141831] border-2 border-[#0d1022] text-white font-bold text-base focus:outline-none focus:border-amber-400"
                placeholder="Nhập tên của bạn (VD: Minh, Lan, Bob...)"
              />
            </div>
            {initialRoomCode && (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-bold">
                Bạn được mời vào phòng{' '}
                <span className="font-mono-num text-amber-300 text-sm">
                  {normalizeRoomCode(initialRoomCode)}
                </span>
              </div>
            )}
          </section>

          {/* Create New Room */}
          <section className="lg:col-span-7 rounded-2xl bg-[#212649] border-2 border-[#12152c] comic-shadow p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/40">
                <Crown className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold text-white">Tạo phòng mới</h2>
                <p className="text-xs text-indigo-200/80">Bạn là chủ phòng và có thể thêm Bot nếu thiếu người</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-bold text-indigo-100 flex flex-col gap-1">
                Số người tối đa
                <select
                  value={createMaxPlayers}
                  onChange={(e) => setCreateMaxPlayers(Number(e.target.value))}
                  className="px-3 py-2 rounded-xl bg-[#141831] border-2 border-[#0d1022] text-white font-bold text-sm focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {[2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} người chơi
                    </option>
                  ))}
                </select>
              </label>

              <div className="text-xs font-bold text-indigo-100 flex flex-col gap-1">
                <span>Độ khó Bot</span>
                <div className="grid grid-cols-3 gap-1.5 flex-1">
                  {DIFFICULTIES.map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setCreateBotDiff(diff)}
                      className={`py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                        createBotDiff === diff
                          ? 'bg-amber-400 text-slate-950 border-[#0d1022]'
                          : 'bg-[#141831] text-indigo-100 border-[#0d1022] hover:bg-[#2a315a]'
                      }`}
                    >
                      {BOT_DIFFICULTY_META[diff].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-indigo-100 mb-1.5 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5 text-sky-300" />
                Số Bot lấp chỗ trống ({createBotCount})
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[0, 1, 2, 3, 4, 5].map((b) => (
                  <button
                    key={b}
                    onClick={() => setCreateBotCount(b)}
                    className={`py-1.5 rounded-lg font-display font-extrabold text-sm border-2 cursor-pointer ${
                      createBotCount === b
                        ? 'bg-sky-400 text-slate-950 border-[#0d1022]'
                        : 'bg-[#141831] text-indigo-100 border-[#0d1022] hover:bg-[#2a315a]'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-xs text-indigo-200 cursor-pointer pt-2 border-t border-white/10">
              <span>Cho phép chọn trùng cung hoàng đạo</span>
              <input
                type="checkbox"
                checked={createAllowDup}
                onChange={(e) => setCreateAllowDup(e.target.checked)}
                className="w-4 h-4 accent-amber-400 cursor-pointer"
              />
            </label>

            <button
              disabled={busy}
              onClick={handleCreateRoom}
              className="comic-btn comic-shadow-sm mt-auto w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-extrabold text-base border-2 border-[#12152c] cursor-pointer"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-slate-950" />}
              TẠO PHÒNG MỚI
            </button>
          </section>

          {/* Join Room + Active Rooms */}
          <section className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl bg-[#212649] border-2 border-[#12152c] comic-shadow p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-400/20 text-emerald-300 border border-emerald-400/40">
                  <Link2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-extrabold text-white">Vào phòng bằng mã</h2>
                  <p className="text-xs text-indigo-200/80">Nhập mã 6 ký tự từ bạn bè</p>
                </div>
              </div>

              <input
                type="text"
                maxLength={6}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="VD: AB12CD"
                className="w-full px-4 py-3 rounded-xl bg-[#141831] border-2 border-[#0d1022] focus:border-emerald-400 focus:outline-none font-mono-num font-extrabold text-2xl text-center tracking-[0.28em] text-amber-300 uppercase"
              />

              <button
                disabled={busy || joinCodeInput.length !== 6}
                onClick={() => handleJoinRoom()}
                className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 text-slate-950 font-extrabold text-base border-2 border-[#12152c] cursor-pointer"
              >
                {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Users className="w-5 h-5" />}
                VÀO PHÒNG
              </button>
            </div>

            <div className="rounded-2xl bg-[#212649] border-2 border-[#12152c] comic-shadow p-5 flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-white">
                  Phòng của bạn ({myRooms.length})
                </h3>
                <button
                  onClick={() => void refreshMyRooms()}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-200 cursor-pointer"
                  aria-label="Làm mới danh sách phòng"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
              {myRooms.length === 0 ? (
                <div className="text-xs text-indigo-200/70 py-4 text-center">
                  Bạn chưa ở trong phòng nào đang mở.
                </div>
              ) : (
                <div className="space-y-2">
                  {myRooms.map((r) => (
                    <button
                      key={r.code}
                      onClick={() => handleJoinRoom(r.code)}
                      className="comic-btn w-full flex items-center justify-between p-3 rounded-xl bg-[#181d3a] hover:bg-[#2a315a] border-2 border-[#0d1022] text-left cursor-pointer"
                    >
                      <div>
                        <div className="font-mono-num font-extrabold text-sm text-amber-300">
                          {r.code}
                        </div>
                        <div className="text-[11px] text-indigo-200/80">
                          {r.status === 'PLAYING' ? 'Đang thi đấu' : 'Đang chờ'} · {r.memberUids.length}/{r.maxPlayers} người
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-sky-400/20 text-sky-200 text-xs font-bold">
                        Vào lại
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    );
  }

  // ==================== VIEW 3: INSIDE ROOM LOBBY ====================
  return (
    <div className="min-h-screen cosmic-table-bg text-white flex flex-col">
      <header className="max-w-7xl w-full mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10">
        <button
          disabled={busy}
          onClick={handleLeaveRoom}
          className="comic-btn flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-sm font-bold border border-rose-400/40 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {isHost ? 'Đóng phòng' : 'Rời phòng'}
        </button>

        {/* Room Code Copy Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-4 py-1.5 rounded-xl bg-[#141831] border-2 border-amber-400 flex items-center gap-2">
            <span className="text-[11px] font-bold text-indigo-200">MÃ PHÒNG:</span>
            <span className="font-mono-num font-extrabold text-xl text-amber-300 tracking-[0.2em]">
              {room.code}
            </span>
          </div>
          <button
            onClick={() => void handleCopy('code')}
            className="comic-btn flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold border border-white/15 cursor-pointer"
          >
            {copiedKey === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'code' ? 'Đã chép' : 'Chép mã'}
          </button>
          <button
            onClick={() => void handleCopy('link')}
            className="comic-btn flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 text-sky-100 text-xs font-bold border border-sky-400/40 cursor-pointer"
          >
            {copiedKey === 'link' ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Link2 className="w-3.5 h-3.5" />}
            {copiedKey === 'link' ? 'Đã chép link!' : 'Chép link mời'}
          </button>
          {onOpenLibrary && (
            <button
              onClick={onOpenLibrary}
              className="comic-btn flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-xs font-bold border border-amber-400/40 cursor-pointer whitespace-nowrap"
            >
              <BookMarked className="w-3.5 h-3.5" />
              Thư viện
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {errorMsg && (
          <div className="lg:col-span-12 p-3 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-100 text-sm font-semibold">
            {errorMsg}
          </div>
        )}
        {lobbyNotice && (
          <div className="lg:col-span-12 p-3 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-100 text-sm font-bold animate-pop-in">
            {lobbyNotice}
          </div>
        )}

        {/* Left: Members & Host Controls */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-2xl bg-[#212649] border-2 border-[#12152c] comic-shadow p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-extrabold text-lg text-amber-300 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Người chơi ({members.length}/{room.maxPlayers})
              </h2>
              <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
                Tổng suất: {totalSlots}/6
              </span>
            </div>

            <div className="space-y-2">
              {members.map((m) => {
                const z = ZODIAC_MAP[m.zodiacId];
                const isMemberHost = m.uid === room.hostUid;
                const isMe = m.uid === user.uid;
                return (
                  <div
                    key={m.uid}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border-2 ${
                      isMe ? 'bg-[#2f386c] border-amber-400' : 'bg-[#181d3a] border-[#0d1022]'
                    }`}
                  >
                    <ZodiacAvatar zodiacId={m.zodiacId} size="md" ringColor={m.pawnColor} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-white truncate">{m.displayName}</span>
                        {isMemberHost && (
                          <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        )}
                        {isMe && (
                          <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200 shrink-0">
                            BẠN
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-indigo-200/80 flex items-center gap-1.5">
                        <span>{z.name}</span>
                        <span>·</span>
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full border border-white/60"
                          style={{ backgroundColor: m.pawnColor }}
                        />
                      </div>
                    </div>
                    <span
                      className={`text-[10.5px] font-extrabold px-2 py-1 rounded-lg shrink-0 ${
                        isMemberHost
                          ? 'bg-amber-400/20 text-amber-200'
                          : m.ready
                            ? 'bg-emerald-400/20 text-emerald-200'
                            : 'bg-white/10 text-indigo-200'
                      }`}
                    >
                      {isMemberHost ? 'Chủ phòng' : m.ready ? 'Sẵn sàng' : 'Chưa sẵn sàng'}
                    </span>
                  </div>
                );
              })}

              {/* Bot Fill Slots Preview */}
              {Array.from({ length: effectiveBots }).map((_, i) => (
                <div
                  key={`bot-preview-${i}`}
                  className="flex items-center gap-2.5 p-2 rounded-xl border border-dashed border-sky-400/40 bg-sky-500/10"
                >
                  <div className="w-9 h-9 rounded-full bg-sky-500/25 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-sky-300" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs text-sky-100 truncate">
                      {BOT_DEFAULT_NAMES[i] ?? `Bot ${i + 1}`}
                    </div>
                    <div className="text-[10px] text-sky-200/80">
                      AI · {BOT_DIFFICULTY_META[room.botDifficulty].label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Host Lobby Settings */}
          {isHost && (
            <div className="rounded-2xl bg-[#212649] border-2 border-[#12152c] comic-shadow p-4 space-y-3">
              <div className="text-xs font-extrabold text-amber-300">Tùy chỉnh phòng (Chủ phòng)</div>
              <div>
                <div className="text-[11px] font-bold text-indigo-200 mb-1">Số Bot thêm vào ({room.botCount})</div>
                <div className="grid grid-cols-6 gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((b) => (
                    <button
                      key={b}
                      onClick={() => void handleUpdateHostSettings({ botCount: b })}
                      className={`py-1.5 rounded-lg font-bold text-xs border-2 cursor-pointer ${
                        room.botCount === b
                          ? 'bg-sky-400 text-slate-950 border-[#0d1022]'
                          : 'bg-[#141831] text-indigo-100 border-[#0d1022]'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff}
                    onClick={() => void handleUpdateHostSettings({ botDifficulty: diff })}
                    className={`py-1.5 rounded-lg font-bold text-xs border-2 cursor-pointer ${
                      room.botDifficulty === diff
                        ? 'bg-amber-400 text-slate-950 border-[#0d1022]'
                        : 'bg-[#141831] text-indigo-100 border-[#0d1022]'
                    }`}
                  >
                    {BOT_DIFFICULTY_META[diff].label}
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between text-xs text-indigo-200 cursor-pointer pt-1.5 border-t border-white/10">
                <span>Cho phép trùng cung hoàng đạo</span>
                <input
                  type="checkbox"
                  checked={room.allowDuplicateZodiacs}
                  onChange={(e) =>
                    void handleUpdateHostSettings({ allowDuplicateZodiacs: e.target.checked })
                  }
                  className="w-4 h-4 accent-amber-400 cursor-pointer"
                />
              </label>
            </div>
          )}

          {hasDupZodiacs && (
            <div className="text-xs text-rose-300 font-semibold px-1">
              Đang có người chọn trùng cung hoàng đạo. Hãy đổi nhân vật hoặc bật cho phép chọn trùng.
            </div>
          )}

          {/* Start / Ready Button */}
          {isHost ? (
            <button
              disabled={!canStart}
              onClick={handleStartMatch}
              className="comic-btn comic-shadow mt-auto w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-extrabold text-lg border-2 border-[#12152c] cursor-pointer"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Play className="w-5 h-5 fill-slate-950" />}
              BẮT ĐẦU TRẬN ĐẤU
            </button>
          ) : (
            <button
              onClick={() => void handleUpdateMyMember({ ready: !myMember?.ready })}
              className={`comic-btn comic-shadow mt-auto w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-extrabold text-lg border-2 border-[#12152c] cursor-pointer ${
                myMember?.ready
                  ? 'bg-white/15 hover:bg-white/25 text-white'
                  : 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              {myMember?.ready ? 'ĐÃ SẴN SÀNG (BẤM ĐỂ HỦY)' : 'SẴN SÀNG'}
            </button>
          )}
          {isHost && totalSlots < 2 && (
            <div className="text-[11px] text-center text-indigo-200/80">
              Cần ít nhất 2 người (hoặc thêm 1 Bot) để bắt đầu.
            </div>
          )}
          {isHost && totalSlots >= 2 && !allGuestsReady && (
            <div className="text-[11px] text-center text-amber-200">
              Đang chờ tất cả thành viên nhấn Sẵn sàng…
            </div>
          )}
        </section>

        {/* Right: Personal Zodiac & Color Picker */}
        <section className="lg:col-span-7 rounded-2xl bg-[#212649] border-2 border-[#12152c] comic-shadow p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-white/10">
            <ZodiacAvatar zodiacId={selectedZodiac} size="lg" ringColor={selectedColor} />
            <div className="flex-1 min-w-[180px]">
              <div className="text-xs font-bold text-amber-300 mb-1">Tên hiển thị của bạn</div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onBlur={() => void handleUpdateMyMember({ displayName })}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#141831] border-2 border-[#0d1022] text-white font-bold text-base focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={() => void handleUpdateMyMember({ displayName })}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                >
                  Lưu
                </button>
              </div>
              <div className="text-xs text-indigo-200/90 mt-1 leading-snug">
                <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-purple-500/35 border border-purple-300/40 text-[9.5px] font-extrabold text-purple-100">
                  {ZODIAC_MAP[selectedZodiac].skillTiming === 'ANYTIME' ? 'BẤT CỨ LÚC NÀO' : 'TRONG LƯỢT'}
                </span>
                <strong className="text-amber-200">{ZODIAC_MAP[selectedZodiac].skillName}</strong> —{' '}
                {ZODIAC_MAP[selectedZodiac].skillDescription}
                {ZODIAC_MAP[selectedZodiac].skillNote && (
                  <span className="text-amber-200/90 italic"> ({ZODIAC_MAP[selectedZodiac].skillNote})</span>
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-indigo-200 mb-2">Màu quân cờ</div>
            <div className="flex flex-wrap items-center gap-2.5">
              {PAWN_COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedColor(c.hex);
                    void handleUpdateMyMember({ pawnColor: c.hex });
                  }}
                  className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                    selectedColor === c.hex
                      ? 'scale-115 border-white ring-2 ring-amber-300'
                      : 'border-[#12152c] hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.label}
                  aria-label={c.label}
                />
              ))}
            </div>
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="text-xs font-bold text-indigo-200">Chọn nhân vật (24 nhân vật)</div>
              <div className="flex items-center gap-1.5">
                {([
                  { key: 'ALL', label: 'Tất cả (24)' },
                  { key: 'MALE', label: 'Nam (12)' },
                  { key: 'FEMALE', label: 'Nữ (12)' },
                ] as const).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setGenderFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                      genderFilter === tab.key
                        ? 'bg-amber-400 text-slate-950 border-[#12152c]'
                        : 'bg-[#191d3b] text-indigo-200 border-white/10 hover:bg-[#282f59]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[380px] overflow-y-auto slim-scroll pr-1">
              {ZODIACS.filter((z) => genderFilter === 'ALL' || z.gender === genderFilter).map((z) => {
                const isCurrent = selectedZodiac === z.id;
                const isTaken = !room.allowDuplicateZodiacs && takenZodiacsByOthers.has(z.id);
                return (
                  <button
                    key={z.id}
                    disabled={isTaken}
                    onClick={() => {
                      setSelectedZodiac(z.id);
                      setSelectedColor(z.color);
                      void handleUpdateMyMember({ zodiacId: z.id, pawnColor: z.color });
                    }}
                    className={`p-3 rounded-xl border-2 text-left flex flex-col gap-1 transition-all ${
                      isCurrent
                        ? 'bg-[#313a72] border-amber-400 comic-shadow-sm cursor-pointer'
                        : isTaken
                          ? 'bg-[#1a1e3b] border-[#12152c] opacity-40 cursor-not-allowed'
                          : 'bg-[#282f59] border-[#12152c] hover:bg-[#323b6e] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ZodiacAvatar zodiacId={z.id} size="xs" />
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-white truncate">{z.name}</div>
                        <div className="text-[10.5px] text-indigo-300">
                          {z.element} · {isTaken ? 'Đã chọn' : isCurrent ? 'Bạn' : z.gender === 'MALE' ? 'Nam' : 'Nữ'}
                        </div>
                      </div>
                    </div>
                    <div className="text-[10.5px] font-semibold text-amber-200 truncate">
                      {z.skillName}
                    </div>
                    <div className="text-[9.5px] font-bold text-purple-200/85">
                      {z.skillTiming === 'ANYTIME' ? 'Bất cứ lúc nào' : 'Trong lượt'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
