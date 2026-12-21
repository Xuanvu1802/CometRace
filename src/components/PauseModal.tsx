import { BookOpen, Home, Play, RotateCcw, Settings, X } from 'lucide-react';

interface PauseModalProps {
  onResume: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onRestart: () => void;
  onExitToMenu: () => void;
}

export function PauseModal({
  onResume,
  onOpenRules,
  onOpenSettings,
  onRestart,
  onExitToMenu,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090c1c]/32 backdrop-blur-md">
      <div className="w-full max-w-sm bg-[#212649]/72 backdrop-blur-xl text-white rounded-3xl border-[3px] border-amber-400/90 comic-shadow overflow-hidden animate-pop-in">
        <div className="px-6 py-4 bg-[#2c3363]/70 border-b-2 border-[#12152c]/70 flex items-center justify-between">
          <h2 className="font-display font-extrabold text-2xl text-amber-300">Tạm Dừng</h2>
          <button
            onClick={onResume}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
            aria-label="Tiếp tục"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-2.5">
          <button
            onClick={onResume}
            className="comic-btn comic-shadow-sm w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            Tiếp tục trận đấu
          </button>
          <button
            onClick={onOpenRules}
            className="comic-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-sky-300" />
            Hướng dẫn luật chơi
          </button>
          <button
            onClick={onOpenSettings}
            className="comic-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-pink-300" />
            Cài đặt
          </button>
          <button
            onClick={onRestart}
            className="comic-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 font-bold text-sm border border-amber-300/40 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Chơi lại ván mới
          </button>
          <button
            onClick={onExitToMenu}
            className="comic-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 font-bold text-sm border border-rose-400/40 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Về màn hình chính
          </button>
        </div>
      </div>
    </div>
  );
}
