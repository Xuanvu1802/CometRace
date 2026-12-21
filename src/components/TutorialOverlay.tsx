import { CheckCircle2, ChevronLeft, ChevronRight, Flame, Play, RotateCcw, Trophy, X } from 'lucide-react';
import { TUTORIAL_STEPS } from '../game/tutorial';

interface TutorialOverlayProps {
  stepIndex: number;
  stepCompleted: boolean;
  finished: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTestComet: () => void;
  onStartRealGame: () => void;
  onRestartTutorial: () => void;
  onExit: () => void;
}

export function TutorialOverlay({
  stepIndex,
  stepCompleted,
  finished,
  onPrev,
  onNext,
  onTestComet,
  onStartRealGame,
  onRestartTutorial,
  onExit,
}: TutorialOverlayProps) {
  if (finished) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090c1c]/45 backdrop-blur-md">
        <div className="w-full max-w-md rounded-3xl bg-[#161a36]/92 backdrop-blur-xl border-[3px] border-amber-300/90 text-white comic-shadow p-6 text-center animate-pop-in">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-amber-400/20 border-2 border-amber-300 flex items-center justify-center">
            <Trophy className="w-7 h-7 text-amber-300" />
          </div>
          <h2 className="font-display font-extrabold text-2xl text-amber-300">
            Bạn đã sẵn sàng!
          </h2>
          <p className="mt-2 text-sm text-indigo-100/90 leading-relaxed">
            Bạn đã nắm được cách rút bài, dùng thẻ trang bị, kích hoạt kỹ năng, di chuyển lấy thùng đồ và sự kiện Sao Chổi rơi.
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <button
              onClick={onStartRealGame}
              className="comic-btn flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm border-2 border-[#12152c] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              Bắt đầu trận thật
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={onRestartTutorial}
                className="comic-btn flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/25 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Chơi lại
              </button>
              <button
                onClick={onExit}
                className="comic-btn flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 font-bold text-xs border border-white/25 cursor-pointer"
              >
                Về menu
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const total = TUTORIAL_STEPS.length;
  const clampedIdx = Math.min(total - 1, Math.max(0, stepIndex));
  const step = TUTORIAL_STEPS[clampedIdx];
  const progressPct = ((clampedIdx + 1) / total) * 100;
  const isLastStep = clampedIdx === total - 1;

  return (
    <div className="pointer-events-none fixed left-2 sm:left-3 top-14 sm:top-16 z-40 w-[min(340px,calc(100vw-16px))]">
      <div className="pointer-events-auto rounded-2xl bg-[#141833]/88 backdrop-blur-xl border-2 border-amber-300/90 text-white shadow-2xl p-3.5 sm:p-4 animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-[11px] font-bold text-amber-300 tabular-nums">
            Hướng dẫn nhanh · Bước {clampedIdx + 1}/{total}
          </div>
          <button
            onClick={onExit}
            className="p-1 rounded-lg text-indigo-200 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Thoát hướng dẫn"
            title="Thoát hướng dẫn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress track */}
        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden mb-3">
          <div
            className="h-full rounded-full bg-amber-400 transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        {/* Content */}
        <h3 className="font-display font-extrabold text-base text-white leading-tight">
          {step.title}
        </h3>
        <p className="mt-1 text-xs text-indigo-100/90 leading-relaxed">
          {step.body}
        </p>

        <div
          className={`mt-2.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold flex items-start gap-1.5 border ${
            stepCompleted
              ? 'bg-emerald-500/20 border-emerald-300/60 text-emerald-200'
              : 'bg-amber-400/12 border-amber-300/40 text-amber-200'
          }`}
        >
          {stepCompleted && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-300" />}
          <span>{stepCompleted ? 'Hoàn thành bước này! Bạn có thể sang bước kế tiếp.' : step.actionHint}</span>
        </div>

        {/* Controls */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            onClick={onPrev}
            disabled={clampedIdx === 0}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Trước
          </button>

          <div className="flex items-center gap-1.5">
            {isLastStep && (
              <button
                onClick={onTestComet}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-3.5 h-3.5" />
                Thả Sao Chổi
              </button>
            )}
            <button
              onClick={onNext}
              className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              {isLastStep ? 'Hoàn tất' : 'Tiếp theo'}
              {!isLastStep && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
