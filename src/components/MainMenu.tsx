import { BookMarked, BookOpen, Play, RotateCcw, Settings, Sparkles, Users } from 'lucide-react';
import { GameState } from '../types/game';

interface MainMenuProps {
  savedGame: GameState | null;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenMultiplayer: () => void;
  onOpenLibrary: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_comet_banner_1797656084785.jpg';

export function MainMenu({
  savedGame,
  onStartNew,
  onContinue,
  onOpenMultiplayer,
  onOpenLibrary,
  onOpenRules,
  onOpenSettings,
}: MainMenuProps) {
  return (
    <div className="relative min-h-screen w-full overflow-hidden cosmic-table-bg flex flex-col">
      {/* Background key art with measured scrim */}
      <div className="absolute inset-0">
        <img
          src={HERO_IMAGE}
          alt="Hành tinh cầu vồng với các Shop vũ trụ và Sao Chổi rực rỡ"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,19,44,0.35) 0%, rgba(16,19,44,0.58) 48%, rgba(16,19,44,0.94) 100%)',
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-between max-w-6xl w-full mx-auto px-4 py-5 md:px-6 md:py-10">
        {/* Clean single-row header */}
        <header className="flex items-center justify-between gap-2 sm:gap-4">
          <span className="font-display font-extrabold text-lg sm:text-xl tracking-wide text-amber-300 drop-shadow whitespace-nowrap shrink-0">
            Lớp Học Mật Ngữ
          </span>
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              onClick={onOpenLibrary}
              className="hidden sm:inline-block px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-amber-200 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Thư viện
            </button>
            <button
              onClick={onOpenRules}
              className="px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white/90 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hướng dẫn
            </button>
            <button
              onClick={onOpenSettings}
              className="px-2.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white/90 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cài đặt
            </button>
          </div>
        </header>

        {/* Hero centerpiece */}
        <main className="my-auto pt-24 md:pt-32 pb-8 flex flex-col items-center text-center">
          <div className="text-sm font-medium text-amber-200/95 tracking-wide mb-3">
            Board Game Chiến Thuật · 2–6 Người Chơi · 30–45 Phút
          </div>

          <h1
            className="font-display font-extrabold text-white leading-[0.98] tracking-tight max-w-4xl"
            style={{
              fontSize: 'clamp(2.8rem, 7vw, 5.4rem)',
              textShadow: '0 6px 0 #1d2142, 0 12px 28px rgba(0,0,0,0.45)',
              textWrap: 'balance',
            }}
          >
            CUỘC ĐUA <span className="text-amber-300">SAO CHỔI</span>
          </h1>

          <p className="mt-4 max-w-xl text-base md:text-lg text-indigo-100/95 leading-relaxed">
            Thu thập thật nhiều thùng đồ tiếp tế từ 19 Shop trên hành tinh cầu vồng
            trước khi thiên thạch Sao Chổi phá hủy tất cả!
          </p>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {savedGame && savedGame.phase !== 'GAME_OVER' && (
              <button
                onClick={onContinue}
                className="comic-btn comic-shadow flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-base md:text-lg border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5" />
                TIẾP TỤC TRÒ CHƠI
              </button>
            )}

            <button
              onClick={onStartNew}
              className="comic-btn comic-shadow flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base md:text-lg border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              BẮT ĐẦU
            </button>

            <button
              onClick={onOpenMultiplayer}
              className="comic-btn comic-shadow flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-base md:text-lg border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-5 h-5" />
              CHƠI ONLINE
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onOpenLibrary}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#252b54]/90 hover:bg-[#31386c] text-white font-semibold text-sm border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <BookMarked className="w-4 h-4 text-amber-300" />
              THƯ VIỆN
            </button>
            <button
              onClick={onOpenRules}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#252b54]/90 hover:bg-[#31386c] text-white font-semibold text-sm border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-sky-300" />
              HƯỚNG DẪN
            </button>
            <button
              onClick={onOpenSettings}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#252b54]/90 hover:bg-[#31386c] text-white font-semibold text-sm border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-pink-300" />
              CÀI ĐẶT
            </button>
          </div>

          {savedGame && savedGame.phase !== 'GAME_OVER' && (
            <div className="mt-5 text-xs md:text-sm text-indigo-200/90 tabular-nums flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-300" />
              <span>
                Ván đang lưu: Vòng {savedGame.round} · {savedGame.players.length} người chơi · Còn{' '}
                {savedGame.shops.filter((s) => !s.destroyed).length}/{savedGame.shops.length} Shop hoạt động
              </span>
            </div>
          )}
        </main>

        {/* Quiet bottom summary */}
        <footer className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10 text-xs text-indigo-200/80">
          <span>12 Cung Hoàng Đạo · 19 Shop · 32 Thùng Đồ · 48 Thẻ Trang Bị · 19 Lá Sao Chổi</span>
          <span>Phiên bản thiết kế bàn cờ hành tinh cầu vồng</span>
        </footer>
      </div>
    </div>
  );
}
