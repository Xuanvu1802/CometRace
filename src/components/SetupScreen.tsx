import { ArrowLeft, BookMarked, Bot, ChevronDown, Clock, Package, Play, Shuffle, SlidersHorizontal, User, Users } from 'lucide-react';
import { useState } from 'react';
import { BOT_DEFAULT_NAMES, BOT_DIFFICULTY_META } from '../game/BotAI';
import { PAWN_COLORS, ZODIAC_MAP, ZODIACS } from '../data/zodiacs';
import { BotDifficulty, GameSettings, SetupPlayerDraft, TotalCratesOption, TurnDurationOption } from '../types/game';
import { ZodiacAvatar } from './ZodiacAvatar';

interface SetupScreenProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onBack: () => void;
  onOpenLibrary: () => void;
  onStartGame: (players: SetupPlayerDraft[]) => void;
}

const DEFAULT_NAMES = ['Minh An', 'Gia Huy', 'Bảo Trâm', 'Thảo Vy', 'Khánh Duy', 'Ngọc Mai'];
const DIFFICULTIES: BotDifficulty[] = ['EASY', 'NORMAL', 'HARD'];
const TOTAL_CRATE_OPTIONS: TotalCratesOption[] = [20, 32];
const TURN_DURATION_OPTIONS: TurnDurationOption[] = [15, 30, 60];

function createDefaultDrafts(
  mode: 'BOT' | 'PASS_PLAY',
  totalPlayers: number,
  botDifficulty: BotDifficulty
): SetupPlayerDraft[] {
  return Array.from({ length: totalPlayers }, (_, idx) => {
    const isBot = mode === 'BOT' && idx >= 1;
    return {
      id: `p_${idx + 1}`,
      name: isBot
        ? (BOT_DEFAULT_NAMES[idx - 1] ?? `Bot ${idx}`)
        : (DEFAULT_NAMES[idx] ?? `Người chơi ${idx + 1}`),
      zodiacId: ZODIACS[idx % ZODIACS.length].id,
      pawnColor: PAWN_COLORS[idx % PAWN_COLORS.length].hex,
      isBot,
      botDifficulty: isBot ? botDifficulty : undefined,
    };
  });
}

export function SetupScreen({ settings, onUpdateSettings, onBack, onOpenLibrary, onStartGame }: SetupScreenProps) {
  const [matchMode, setMatchMode] = useState<'BOT' | 'PASS_PLAY'>('BOT');
  const [globalBotDiff, setGlobalBotDiff] = useState<BotDifficulty>('NORMAL');
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [drafts, setDrafts] = useState<SetupPlayerDraft[]>(() =>
    createDefaultDrafts('BOT', 4, 'NORMAL')
  );
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');
  const currentTotalCrates = settings.totalCrates ?? 32;
  const isCustomCratesActive = !TOTAL_CRATE_OPTIONS.includes(currentTotalCrates);
  const [customCratesText, setCustomCratesText] = useState<string>(
    isCustomCratesActive ? String(currentTotalCrates) : ''
  );
  const [customCratesError, setCustomCratesError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const handleSelectPresetCrates = (count: number) => {
    setCustomCratesError(null);
    setCustomCratesText('');
    onUpdateSettings({ ...settings, totalCrates: count });
  };

  const handleCustomCratesChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, '').slice(0, 2);
    setCustomCratesText(cleaned);
    if (!cleaned) {
      setCustomCratesError(null);
      return;
    }
    const parsed = Number(cleaned);
    if (!Number.isInteger(parsed) || parsed < 19 || parsed > 65) {
      setCustomCratesError('Nhập số từ 19 đến 65');
      return;
    }
    setCustomCratesError(null);
    onUpdateSettings({ ...settings, totalCrates: parsed });
  };

  const botCount = drafts.filter((d) => d.isBot).length;
  const humanCount = drafts.length - botCount;

  const handleModeChange = (nextMode: 'BOT' | 'PASS_PLAY') => {
    setMatchMode(nextMode);
    setDrafts((prev) => {
      if (nextMode === 'BOT') {
        return prev.map((p, idx) => {
          const isBot = idx >= 1;
          const isDefaultHumanName = DEFAULT_NAMES.includes(p.name) || p.name.startsWith('Người chơi ');
          return {
            ...p,
            isBot,
            botDifficulty: isBot ? (p.botDifficulty ?? globalBotDiff) : undefined,
            name:
              isBot && isDefaultHumanName
                ? (BOT_DEFAULT_NAMES[idx - 1] ?? `Bot ${idx}`)
                : p.name,
          };
        });
      }
      return prev.map((p, idx) => ({
        ...p,
        isBot: false,
        botDifficulty: undefined,
        name: p.name.startsWith('Bot ')
          ? (DEFAULT_NAMES[idx] ?? `Người chơi ${idx + 1}`)
          : p.name,
      }));
    });
  };

  const handleBotCountChange = (bots: number) => {
    const total = Math.min(6, Math.max(2, 1 + bots));
    setMatchMode('BOT');
    setPlayerCount(total);
    setDrafts((prev) => {
      const next = [...prev];
      // Đảm bảo vị trí 0 là người thật
      if (next[0]) {
        next[0] = { ...next[0], isBot: false, botDifficulty: undefined };
      }
      while (next.length < total) {
        const idx = next.length;
        const usedZodiacs = new Set(next.map((p) => p.zodiacId));
        const freeZodiac =
          ZODIACS.find((z) => !usedZodiacs.has(z.id))?.id ?? ZODIACS[idx % ZODIACS.length].id;
        next.push({
          id: `p_${idx + 1}`,
          name: BOT_DEFAULT_NAMES[idx - 1] ?? `Bot ${idx}`,
          zodiacId: freeZodiac,
          pawnColor: PAWN_COLORS[idx % PAWN_COLORS.length].hex,
          isBot: true,
          botDifficulty: globalBotDiff,
        });
      }
      return next.slice(0, total).map((p, idx) => {
        if (idx === 0) return { ...p, isBot: false, botDifficulty: undefined };
        return {
          ...p,
          isBot: true,
          botDifficulty: p.botDifficulty ?? globalBotDiff,
          name: p.name.startsWith('Bot ')
            ? p.name
            : (BOT_DEFAULT_NAMES[idx - 1] ?? `Bot ${idx}`),
        };
      });
    });
    if (activeSlot >= total) setActiveSlot(total - 1);
  };

  const handleGlobalDifficultyChange = (diff: BotDifficulty) => {
    setGlobalBotDiff(diff);
    setDrafts((prev) =>
      prev.map((p) => (p.isBot ? { ...p, botDifficulty: diff } : p))
    );
  };

  const handleCountChange = (count: number) => {
    setPlayerCount(count);
    setDrafts((prev) => {
      const next = [...prev];
      while (next.length < count) {
        const idx = next.length;
        const usedZodiacs = new Set(next.map((p) => p.zodiacId));
        const freeZodiac =
          ZODIACS.find((z) => !usedZodiacs.has(z.id))?.id ?? ZODIACS[idx % ZODIACS.length].id;
        const isBot = matchMode === 'BOT' && idx >= 1;
        next.push({
          id: `p_${idx + 1}`,
          name: isBot
            ? (BOT_DEFAULT_NAMES[idx - 1] ?? `Bot ${idx}`)
            : (DEFAULT_NAMES[idx] ?? `Người chơi ${idx + 1}`),
          zodiacId: freeZodiac,
          pawnColor: PAWN_COLORS[idx % PAWN_COLORS.length].hex,
          isBot,
          botDifficulty: isBot ? globalBotDiff : undefined,
        });
      }
      return next.slice(0, count);
    });
    if (activeSlot >= count) setActiveSlot(count - 1);
  };

  const handleUpdatePlayer = (idx: number, patch: Partial<SetupPlayerDraft>) => {
    setDrafts((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const handleToggleSlotBot = (idx: number) => {
    if (idx === 0) return; // Giữ tối thiểu 1 người chơi thật
    setDrafts((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p;
        const nextIsBot = !p.isBot;
        return {
          ...p,
          isBot: nextIsBot,
          botDifficulty: nextIsBot ? (p.botDifficulty ?? globalBotDiff) : undefined,
          name: nextIsBot
            ? (p.name.startsWith('Bot ') ? p.name : (BOT_DEFAULT_NAMES[idx - 1] ?? `Bot ${idx}`))
            : (p.name.startsWith('Bot ') ? (DEFAULT_NAMES[idx] ?? `Người chơi ${idx + 1}`) : p.name),
        };
      })
    );
  };

  const handleRandomizeAll = () => {
    const shuffledZodiacs = [...ZODIACS].sort(() => Math.random() - 0.5);
    const shuffledColors = [...PAWN_COLORS].sort(() => Math.random() - 0.5);
    setDrafts((prev) =>
      prev.map((p, idx) => ({
        ...p,
        zodiacId: shuffledZodiacs[idx % shuffledZodiacs.length].id,
        pawnColor: shuffledColors[idx % shuffledColors.length].hex,
      }))
    );
  };

  const handleRandomizeOne = (idx: number) => {
    const usedByOthers = new Set(drafts.filter((_, i) => i !== idx).map((p) => p.zodiacId));
    const pool = settings.allowDuplicateZodiacs
      ? ZODIACS
      : ZODIACS.filter((z) => !usedByOthers.has(z.id));
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    handleUpdatePlayer(idx, { zodiacId: pick.id, pawnColor: pick.color });
  };

  const currentDraft = drafts[activeSlot] ?? drafts[0];
  const currentZodiac = ZODIAC_MAP[currentDraft.zodiacId];

  const takenZodiacsByOthers = new Set(
    drafts.filter((_, i) => i !== activeSlot).map((p) => p.zodiacId)
  );

  const hasDuplicateZodiacs =
    !settings.allowDuplicateZodiacs &&
    new Set(drafts.map((d) => d.zodiacId)).size !== drafts.length;

  return (
    <div className="relative min-h-screen cosmic-table-bg text-white flex flex-col overflow-x-hidden">
      {/* Ambient blurred Start Menu artwork backdrop for seamless theme continuity */}
      <div className="fixed inset-0 pointer-events-none select-none overflow-hidden">
        <img
          src="/assets/aistudio/Cosmic_Chibi_Comet_Race_c6a1c2ec.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center blur-2xl scale-110 opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(160deg, rgba(16,29,92,0.78) 0%, rgba(28,24,96,0.78) 52%, rgba(9,14,42,0.92) 100%)',
          }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 cosmic-glass-header w-full">
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 sm:gap-4">
          <button
            onClick={onBack}
            className="comic-btn comic-shadow-sm flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-[#1e2d70]/85 hover:bg-[#2a3e94] text-sm font-bold text-white border border-sky-200/25 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 text-sky-300" />
            Quay lại
          </button>

          <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-amber-300 tracking-wide text-center drop-shadow-[0_2px_10px_rgba(251,191,36,0.3)]">
            Thiết Lập Trận Đấu
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenLibrary}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-[#1e2d70]/85 hover:bg-[#2a3e94] text-amber-200 text-sm font-bold border border-amber-300/35 cursor-pointer whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Thư viện</span>
            </button>
            <button
              onClick={handleRandomizeAll}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 text-sky-100 text-sm font-bold border border-sky-300/40 cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-4 h-4 text-sky-300" />
              <span className="hidden sm:inline">Ngẫu nhiên tất cả</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Match Mode, Bot Setup & Player Slots */}
        <section className="lg:col-span-5 flex flex-col gap-4">
          {/* Chế độ chơi + Số lượng */}
          <div className="rounded-3xl cosmic-glass p-4 space-y-3.5">
            {/* Switch chế độ: Đấu với Bot vs Chung máy */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleModeChange('BOT')}
                className={`comic-btn comic-shadow-sm flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border-2 cursor-pointer ${
                  matchMode === 'BOT'
                    ? 'bg-sky-400 text-slate-950 border-[#12152c]'
                    : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                }`}
              >
                <Bot className="w-4 h-4" />
                Đấu với Bot
              </button>
              <button
                onClick={() => handleModeChange('PASS_PLAY')}
                className={`comic-btn comic-shadow-sm flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold border-2 cursor-pointer ${
                  matchMode === 'PASS_PLAY'
                    ? 'bg-amber-400 text-slate-950 border-[#12152c]'
                    : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                }`}
              >
                <Users className="w-4 h-4" />
                Chung máy
              </button>
            </div>

            {matchMode === 'BOT' ? (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-xs font-bold text-indigo-100 flex items-center gap-1.5">
                      <Bot className="w-4 h-4 text-sky-300" />
                      Số lượng Bot (1 người thật + Bot)
                    </label>
                    <span className="text-[11px] text-sky-200 tabular-nums font-semibold">
                      1 người · {botCount} Bot
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((b) => (
                      <button
                        key={b}
                        onClick={() => handleBotCountChange(b)}
                        className={`comic-btn py-2 rounded-xl font-display font-extrabold text-base border-2 cursor-pointer tabular-nums ${
                          botCount === b
                            ? 'bg-amber-400 text-slate-950 border-[#12152c]'
                            : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10">
                  <div className="text-xs font-bold text-indigo-100 mb-2">Độ khó Bot</div>
                  <div className="grid grid-cols-3 gap-2">
                    {DIFFICULTIES.map((diff) => {
                      const meta = BOT_DIFFICULTY_META[diff];
                      const selected = globalBotDiff === diff;
                      return (
                        <button
                          key={diff}
                          onClick={() => handleGlobalDifficultyChange(diff)}
                          className={`comic-btn py-2 px-2 rounded-xl text-xs font-extrabold border-2 cursor-pointer ${
                            selected
                              ? 'bg-amber-400 text-slate-950 border-[#12152c]'
                              : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                          }`}
                          title={meta.description}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-indigo-200/80 mt-1.5 leading-snug">
                    {BOT_DIFFICULTY_META[globalBotDiff].description}
                  </p>
                </div>
              </>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-xs font-bold text-indigo-100 flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-amber-300" />
                    Số lượng người chơi
                  </label>
                  <span className="text-[11px] text-indigo-300 tabular-nums">
                    {humanCount} người · {botCount} Bot
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      onClick={() => handleCountChange(n)}
                      className={`comic-btn py-2 rounded-xl font-display font-extrabold text-base border-2 cursor-pointer tabular-nums ${
                        playerCount === n
                          ? 'bg-amber-400 text-slate-950 border-[#12152c]'
                          : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center justify-between gap-3 text-xs text-indigo-200 cursor-pointer select-none pt-2.5 border-t border-white/10">
              <span>Cho phép chọn trùng cung hoàng đạo</span>
              <input
                type="checkbox"
                checked={settings.allowDuplicateZodiacs}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, allowDuplicateZodiacs: e.target.checked })
                }
                className="w-4 h-4 accent-amber-400 cursor-pointer"
              />
            </label>

            {/* Cài đặt nâng cao */}
            <div className="pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                aria-expanded={showAdvanced}
                className="w-full flex items-center justify-between gap-2 text-xs font-extrabold text-amber-300 hover:text-amber-200 transition-colors cursor-pointer select-none"
              >
                <span className="flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Cài đặt nâng cao
                </span>
                <span className="flex items-center gap-2">
                  {!showAdvanced && (
                    <span
                      className={`text-[11px] font-mono-num font-bold ${
                        customCratesError ? 'text-rose-300' : 'text-indigo-200/80'
                      }`}
                    >
                      {customCratesError
                        ? 'Lỗi số thùng'
                        : `${currentTotalCrates} thùng · ${settings.turnDurationSeconds ?? 60}s`}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      showAdvanced ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {showAdvanced && (
                <div className="mt-3 space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11.5px] font-bold text-indigo-100 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-orange-300" />
                        Tổng số lượng thùng
                      </span>
                      <span className="text-[11px] font-mono-num font-bold text-orange-200">
                        {currentTotalCrates} thùng
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {TOTAL_CRATE_OPTIONS.map((count) => {
                        const selected = currentTotalCrates === count && !customCratesError;
                        return (
                          <button
                            key={count}
                            type="button"
                            onClick={() => handleSelectPresetCrates(count)}
                            className={`comic-btn py-1.5 rounded-xl font-display font-extrabold text-sm border-2 cursor-pointer tabular-nums ${
                              selected
                                ? 'bg-orange-400 text-slate-950 border-[#12152c]'
                                : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                            }`}
                          >
                            {count}
                          </button>
                        );
                      })}
                      <input
                        type="text"
                        inputMode="numeric"
                        value={customCratesText}
                        onChange={(e) => handleCustomCratesChange(e.target.value)}
                        placeholder="19–65"
                        aria-label="Nhập tổng số lượng thùng tùy chỉnh từ 19 đến 65"
                        className={`w-full px-2 py-1.5 rounded-xl text-center font-display font-extrabold text-sm border-2 tabular-nums focus:outline-none transition-colors ${
                          customCratesError
                            ? 'bg-rose-950/60 text-rose-100 border-rose-400 placeholder:text-rose-300/70'
                            : isCustomCratesActive && customCratesText
                              ? 'bg-orange-400 text-slate-950 border-[#12152c] placeholder:text-slate-800/60'
                              : 'bg-[#0e1746]/78 text-orange-100 border-sky-200/20 placeholder:text-indigo-200/50 focus:border-orange-300'
                        }`}
                      />
                    </div>
                    {customCratesError ? (
                      <p className="text-[10.5px] text-rose-300 font-semibold mt-1 leading-snug">
                        {customCratesError}
                      </p>
                    ) : (
                      <p className="text-[10.5px] text-indigo-200/70 mt-1 leading-snug">
                        Chọn nhanh 20, 32 hoặc nhập số từ 19 đến 65.
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11.5px] font-bold text-indigo-100 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-300" />
                        Thời gian mỗi lượt
                      </span>
                      <span className="text-[11px] font-mono-num font-bold text-sky-200">
                        {settings.turnDurationSeconds ?? 60} giây
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {TURN_DURATION_OPTIONS.map((sec) => {
                        const selected = (settings.turnDurationSeconds ?? 60) === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => onUpdateSettings({ ...settings, turnDurationSeconds: sec })}
                            className={`comic-btn py-1.5 rounded-xl font-display font-extrabold text-sm border-2 cursor-pointer tabular-nums ${
                              selected
                                ? 'bg-sky-400 text-slate-950 border-[#12152c]'
                                : 'bg-[#1c2b6d]/80 text-indigo-100 border-sky-200/20 hover:bg-[#273c91]/90'
                            }`}
                          >
                            {sec}s
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10.5px] text-sky-200/75 mt-1 leading-snug">
                      Tự động cộng thêm +5s khi di chuyển · +10s khi dùng thẻ hoặc kỹ năng.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Danh sách người chơi & Bot */}
          <div className="flex flex-col gap-2">
            {drafts.map((p, idx) => {
              const z = ZODIAC_MAP[p.zodiacId];
              const isSelected = idx === activeSlot;
              const diff = p.botDifficulty ?? globalBotDiff;
              return (
                <div
                  key={p.id}
                  onClick={() => setActiveSlot(idx)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-2xl border-2 backdrop-blur-md cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#22347c]/85 border-amber-300 shadow-[0_0_0_1px_rgba(252,211,77,0.35),0_10px_24px_rgba(245,158,11,0.22)]'
                      : 'bg-[#0e1640]/66 border-sky-200/18 hover:bg-[#1a2868]/78'
                  }`}
                >
                  <ZodiacAvatar zodiacId={p.zodiacId} size="md" ringColor={p.pawnColor} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <input
                        type="text"
                        value={p.name}
                        maxLength={22}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleUpdatePlayer(idx, { name: e.target.value })}
                        className="flex-1 min-w-0 bg-transparent text-white font-bold text-sm focus:outline-none focus:bg-white/10 rounded px-1.5 py-0.5 -ml-1.5"
                        placeholder={p.isBot ? `Bot ${idx}` : `Người chơi ${idx + 1}`}
                      />
                      {idx > 0 ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSlotBot(idx);
                          }}
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border flex items-center gap-1 cursor-pointer shrink-0 ${
                            p.isBot
                              ? 'bg-sky-500/25 text-sky-200 border-sky-400/40'
                              : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          }`}
                          title="Chuyển đổi giữa Người thật và Bot"
                        >
                          {p.isBot ? <Bot className="w-3 h-3" /> : <User className="w-3 h-3" />}
                          {p.isBot ? 'BOT' : 'NGƯỜI'}
                        </button>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold border bg-amber-400/20 text-amber-200 border-amber-300/40 shrink-0">
                          BẠN
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-indigo-200/85 truncate flex items-center gap-1.5 mt-0.5">
                      <span>{z.name}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
                        style={{ backgroundColor: p.pawnColor }}
                      />
                      {p.isBot && (
                        <>
                          <span aria-hidden="true">·</span>
                          <select
                            value={diff}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              handleUpdatePlayer(idx, {
                                botDifficulty: e.target.value as BotDifficulty,
                              })
                            }
                            className="bg-[#151933] text-sky-200 border border-sky-400/40 rounded px-1 py-0 text-[10px] font-bold cursor-pointer focus:outline-none"
                            aria-label={`Độ khó cho ${p.name}`}
                          >
                            {DIFFICULTIES.map((d) => (
                              <option key={d} value={d}>
                                {BOT_DIFFICULTY_META[d].label}
                              </option>
                            ))}
                          </select>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRandomizeOne(idx);
                    }}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-100 cursor-pointer shrink-0"
                    title="Chọn ngẫu nhiên nhân vật"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {hasDuplicateZodiacs && (
            <div className="text-xs text-rose-300 font-medium px-2">
              Có người chơi đang chọn trùng cung hoàng đạo. Hãy đổi nhân vật hoặc bật tùy chọn cho phép chọn trùng.
            </div>
          )}

          <button
            disabled={hasDuplicateZodiacs || Boolean(customCratesError)}
            onClick={() => onStartGame(drafts)}
            className="comic-btn comic-shadow mt-auto w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-extrabold text-lg border-2 border-[#12152c] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            VÀO BÀN CỜ NGAY
          </button>
        </section>

        {/* Right: Zodiac & Pawn Color Picker */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          <div className="rounded-3xl cosmic-glass p-5 flex-1 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <ZodiacAvatar
                  zodiacId={currentDraft.zodiacId}
                  size="lg"
                  ringColor={currentDraft.pawnColor}
                />
                <div>
                  <div className="text-xs text-amber-300 font-semibold flex items-center gap-1.5">
                    Đang chỉnh: {currentDraft.isBot ? `Bot (${BOT_DIFFICULTY_META[currentDraft.botDifficulty ?? globalBotDiff].label})` : `Người chơi ${activeSlot + 1}`}
                  </div>
                  <h2 className="font-display text-2xl font-extrabold text-white leading-tight">
                    {currentDraft.name || `Người chơi ${activeSlot + 1}`} — {currentZodiac.name}
                  </h2>
                  <div className="text-xs text-indigo-200/90 mt-0.5 leading-snug">
                    <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-purple-500/35 border border-purple-300/40 text-[9.5px] font-extrabold text-purple-100">
                      {currentZodiac.skillTiming === 'ANYTIME' ? 'BẤT CỨ LÚC NÀO' : 'TRONG LƯỢT'}
                    </span>
                    <strong className="text-amber-200">{currentZodiac.skillName}</strong> —{' '}
                    {currentZodiac.skillDescription}
                    {currentZodiac.skillNote && (
                      <span className="text-amber-200/90 italic"> ({currentZodiac.skillNote})</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Chọn màu quân cờ */}
            <div className="mt-4">
              <div className="text-xs font-bold text-indigo-200 mb-2">Chọn màu quân cờ</div>
              <div className="flex flex-wrap items-center gap-2.5">
                {PAWN_COLORS.map((c) => {
                  const selected = currentDraft.pawnColor === c.hex;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleUpdatePlayer(activeSlot, { pawnColor: c.hex })}
                      className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                        selected ? 'scale-115 border-white ring-2 ring-amber-300' : 'border-[#12152c] hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                      aria-label={c.label}
                    />
                  );
                })}
              </div>
            </div>

            {/* Lưới 24 nhân vật chính thức */}
            <div className="mt-5 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="text-xs font-bold text-indigo-200">
                  Chọn nhân vật (24 nhân vật)
                </div>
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
                          : 'bg-[#0e1746]/72 text-sky-100/90 border-sky-200/20 hover:bg-[#1c2b6d]/85'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-[420px] overflow-y-auto slim-scroll pr-1">
                {ZODIACS.filter((z) => genderFilter === 'ALL' || z.gender === genderFilter).map((z) => {
                  const isCurrent = currentDraft.zodiacId === z.id;
                  const isTaken = !settings.allowDuplicateZodiacs && takenZodiacsByOthers.has(z.id);
                  return (
                    <button
                      key={z.id}
                      disabled={isTaken}
                      onClick={() =>
                        handleUpdatePlayer(activeSlot, {
                          zodiacId: z.id,
                          pawnColor: z.color,
                        })
                      }
                      className={`p-3 rounded-2xl border-2 text-left flex flex-col gap-1.5 transition-all ${
                        isCurrent
                          ? 'bg-[#253887]/88 border-amber-300 shadow-[0_0_0_1px_rgba(252,211,77,0.35),0_8px_20px_rgba(245,158,11,0.22)] cursor-pointer'
                          : isTaken
                            ? 'bg-[#0b1236]/55 border-sky-200/10 opacity-40 cursor-not-allowed'
                            : 'bg-[#182561]/72 border-sky-200/18 hover:bg-[#233582]/84 hover:border-sky-200/35 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <ZodiacAvatar zodiacId={z.id} size="xs" />
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-white truncate">{z.name}</div>
                          <div className="text-[11px] text-indigo-300">
                            {z.element} · {isTaken ? 'Đã chọn' : isCurrent ? 'Đang chọn' : z.gender === 'MALE' ? 'Nam' : 'Nữ'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="text-[11px] font-semibold text-amber-200 leading-snug line-clamp-1">
                          {z.skillName}
                        </div>
                      </div>
                      <div className="text-[9.5px] font-bold text-purple-200/90">
                        {z.skillTiming === 'ANYTIME' ? 'Bất cứ lúc nào' : 'Trong lượt'}
                      </div>
                      <div className="text-[11px] text-indigo-100/75 leading-snug line-clamp-2">
                        {z.skillDescription}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
