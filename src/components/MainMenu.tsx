import { BookMarked, BookOpen, Menu, Play, RotateCcw, Settings, Users, X } from 'lucide-react';
import { useState } from 'react';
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

const HERO_IMAGE = '/assets/aistudio/Cosmic_Chibi_Comet_Race_c6a1c2ec.png';

export function MainMenu({
  savedGame,
  onStartNew,
  onContinue,
  onOpenMultiplayer,
  onOpenLibrary,
  onOpenRules,
  onOpenSettings,
}: MainMenuProps) {
  const hasActiveSave = Boolean(savedGame && savedGame.phase !== 'GAME_OVER');
  const [utilityOpen, setUtilityOpen] = useState(false);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden cosmic-table-bg flex flex-col">
      {/* Full-screen background artwork (desktop/landscape crisp full-bleed; mobile portrait soft ambient backdrop) */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src={HERO_IMAGE}
          alt="Cuộc Đua Sao Chổi - Lớp Học Mật Ngữ"
          className="hidden sm:block w-full h-full object-cover object-center"
        />
        <img
          src={HERO_IMAGE}
          alt=""
          aria-hidden="true"
          className="sm:hidden w-full h-full object-cover object-center blur-2xl scale-115 opacity-55"
        />
        {/* Subtle bottom scrim on desktop/landscape so buttons pop while logo & characters stay bright */}
        <div
          className="hidden sm:block absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,14,36,0.06) 0%, rgba(10,14,36,0.04) 48%, rgba(10,14,36,0.42) 74%, rgba(10,14,36,0.86) 100%)',
          }}
        />
        {/* Gradient veil on portrait mobile */}
        <div
          className="sm:hidden absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(12,18,52,0.28) 0%, rgba(12,18,52,0.18) 38%, rgba(10,14,36,0.72) 70%, rgba(10,14,36,0.94) 100%)',
          }}
        />
      </div>

      {/* Main layout */}
      <div className="relative z-10 flex-1 min-h-0 w-full flex flex-col justify-between">
        {/* Top-right collapsible utility menu button on desktop/tablet/landscape */}
        <div className="hidden sm:flex items-center justify-end px-4 md:px-6 pt-3 md:pt-4 relative">
          <button
            type="button"
            onClick={() => setUtilityOpen((v) => !v)}
            className="comic-btn relative z-30 flex items-center justify-center w-10 h-10 md:w-11 md:h-11 rounded-xl bg-[#131838]/80 hover:bg-[#1e2654]/95 backdrop-blur-md text-amber-200 border-2 border-white/25 shadow-lg cursor-pointer"
            aria-label={utilityOpen ? 'Đóng menu phụ' : 'Mở menu phụ'}
            aria-expanded={utilityOpen}
          >
            {utilityOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {utilityOpen && (
            <>
              <div
                className="fixed inset-0 z-20"
                onClick={() => setUtilityOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-4 md:right-6 top-15 md:top-17 z-30 w-44 flex flex-col gap-1.5 p-2 rounded-2xl bg-[#121632]/90 backdrop-blur-xl border-2 border-white/20 shadow-[0_14px_34px_rgba(0,0,0,0.6)] animate-pop-in">
                <button
                  onClick={() => {
                    setUtilityOpen(false);
                    onOpenLibrary();
                  }}
                  className="comic-btn flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#252b54]/90 hover:bg-[#323a70] text-amber-200 font-bold text-xs md:text-sm border border-white/10 cursor-pointer whitespace-nowrap"
                >
                  <BookMarked className="w-4 h-4 text-amber-300 shrink-0" />
                  Thư viện
                </button>
                <button
                  onClick={() => {
                    setUtilityOpen(false);
                    onOpenRules();
                  }}
                  className="comic-btn flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#252b54]/90 hover:bg-[#323a70] text-white font-bold text-xs md:text-sm border border-white/10 cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 text-sky-300 shrink-0" />
                  Hướng dẫn
                </button>
                <button
                  onClick={() => {
                    setUtilityOpen(false);
                    onOpenSettings();
                  }}
                  className="comic-btn flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#252b54]/90 hover:bg-[#323a70] text-white font-bold text-xs md:text-sm border border-white/10 cursor-pointer whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 text-pink-300 shrink-0" />
                  Cài đặt
                </button>
              </div>
            </>
          )}
        </div>

        {/* Portrait mobile uncropped full-width key art showcase */}
        <div className="sm:hidden flex-1 min-h-0 flex flex-col items-center justify-center px-2 pt-[max(1rem,env(safe-area-inset-top))] pb-2">
          <div className="w-full max-w-[460px] rounded-2xl overflow-hidden border-[3px] border-amber-300/80 shadow-[0_14px_40px_rgba(0,0,0,0.6)]">
            <img
              src={HERO_IMAGE}
              alt="Cuộc Đua Sao Chổi - Lớp Học Mật Ngữ"
              className="w-full h-auto block"
            />
          </div>
          <p className="mt-3 text-center text-xs font-semibold text-indigo-100/95 tracking-wide drop-shadow">
            Board Game Chiến Thuật · 2–6 Người Chơi
          </p>
        </div>

        {/* Bottom CTA dock */}
        <div className="w-full px-4 sm:px-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 md:pb-6 flex flex-col items-center gap-2.5 sm:gap-2">
          {/* Desktop / Tablet / Landscape action row */}
          <div className="hidden sm:flex flex-wrap items-center justify-center gap-3 md:gap-4 px-4 py-2.5 md:px-5 md:py-3 rounded-3xl bg-[#0e1330]/55 backdrop-blur-md border-2 border-white/15 shadow-[0_12px_36px_rgba(0,0,0,0.5)]">
            {hasActiveSave && (
              <button
                onClick={onContinue}
                className="comic-btn comic-shadow-sm flex items-center gap-2 px-5 md:px-7 py-2.5 md:py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm md:text-lg border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 md:w-5 md:h-5" />
                TIẾP TỤC
              </button>
            )}

            <button
              onClick={onStartNew}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-7 md:px-9 py-2.5 md:py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm md:text-lg border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 md:w-5 md:h-5 fill-slate-950" />
              BẮT ĐẦU
            </button>

            <button
              onClick={onOpenMultiplayer}
              className="comic-btn comic-shadow-sm flex items-center gap-2 px-5 md:px-7 py-2.5 md:py-3 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-sm md:text-lg border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-4 h-4 md:w-5 md:h-5" />
              CHƠI ONLINE
            </button>
          </div>

          {/* Mobile portrait vertical primary buttons + 3-column utility row */}
          <div className="sm:hidden w-full max-w-[340px] flex flex-col gap-2.5 bg-[#0e1330]/68 backdrop-blur-md rounded-3xl p-3.5 border-2 border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
            {hasActiveSave && (
              <button
                onClick={onContinue}
                className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-base border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5" />
                TIẾP TỤC TRÒ CHƠI
              </button>
            )}

            <button
              onClick={onStartNew}
              className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-base border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              BẮT ĐẦU
            </button>

            <button
              onClick={onOpenMultiplayer}
              className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-base border-2 border-[#12152c] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-5 h-5" />
              CHƠI ONLINE
            </button>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-white/10">
              <button
                onClick={onOpenLibrary}
                className="comic-btn flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#252b54]/92 hover:bg-[#323a70] text-white font-bold text-[11px] border-2 border-[#12152c] cursor-pointer"
              >
                <BookMarked className="w-4 h-4 text-amber-300" />
                Thư viện
              </button>
              <button
                onClick={onOpenRules}
                className="comic-btn flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#252b54]/92 hover:bg-[#323a70] text-white font-bold text-[11px] border-2 border-[#12152c] cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-sky-300" />
                Hướng dẫn
              </button>
              <button
                onClick={onOpenSettings}
                className="comic-btn flex flex-col items-center justify-center gap-1 py-2 rounded-xl bg-[#252b54]/92 hover:bg-[#323a70] text-white font-bold text-[11px] border-2 border-[#12152c] cursor-pointer"
              >
                <Settings className="w-4 h-4 text-pink-300" />
                Cài đặt
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
