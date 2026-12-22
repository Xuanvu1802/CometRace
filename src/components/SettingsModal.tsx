import { Flame, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings } from '../types/game';
import { soundFX } from '../utils/audio';

interface SettingsModalProps {
  settings: GameSettings;
  hasSavedGame: boolean;
  onChange: (next: GameSettings) => void;
  onDeleteSave: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  hasSavedGame,
  onChange,
  onDeleteSave,
  onClose,
}: SettingsModalProps) {
  const cometVolume = settings.cometVolume ?? 50;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090c1c]/32 backdrop-blur-md">
      <div className="w-full max-w-md bg-[#212649]/72 backdrop-blur-xl text-white rounded-3xl border-[3px] border-[#12152c]/80 comic-shadow overflow-hidden animate-pop-in">
        <div className="px-6 py-4 bg-[#2c3363]/70 border-b-2 border-[#12152c]/70 flex items-center justify-between gap-4">
          <h2 className="font-display font-extrabold text-2xl text-amber-300">Cài Đặt</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
            aria-label="Đóng cài đặt"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-emerald-300" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <div className="font-bold text-sm">Âm thanh hiệu ứng</div>
                <div className="text-xs text-indigo-200/80">Bật hoặc tắt tiếng xúc xắc, di chuyển, Sao Chổi</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onChange({ ...settings, soundEnabled: e.target.checked })}
              className="w-5 h-5 accent-amber-400 cursor-pointer"
            />
          </label>

          <div className="py-2 border-t border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-sm">Âm lượng thiên thạch</div>
                  <div className="text-xs text-indigo-200/80">Chỉnh độ lớn tiếng Sao Chổi rơi</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num font-extrabold text-sm text-amber-300 w-10 text-right tabular-nums">
                  {cometVolume}%
                </span>
                <button
                  type="button"
                  disabled={!settings.soundEnabled || cometVolume <= 0}
                  onClick={() => {
                    soundFX.setCometVolume(cometVolume / 100);
                    soundFX.playCometStrike();
                  }}
                  className="px-2 py-1 rounded-lg bg-orange-500/25 hover:bg-orange-500/40 disabled:opacity-40 disabled:cursor-not-allowed border border-orange-300/45 text-[11px] font-bold text-orange-100 cursor-pointer"
                >
                  Thử
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={cometVolume}
              disabled={!settings.soundEnabled}
              onChange={(e) => {
                const nextVol = Number(e.target.value);
                soundFX.setCometVolume(nextVol / 100);
                onChange({ ...settings, cometVolume: nextVol });
              }}
              aria-label="Âm lượng thiên thạch"
              className="w-full accent-orange-400 disabled:opacity-40 cursor-pointer"
            />
          </div>

          <label className="flex items-center justify-between gap-4 py-2 border-t border-white/10 cursor-pointer">
            <div>
              <div className="font-bold text-sm">Gợi ý ô di chuyển hợp lệ</div>
              <div className="text-xs text-indigo-200/80">Làm sáng các ô trong phạm vi xúc xắc</div>
            </div>
            <input
              type="checkbox"
              checked={settings.showMoveHints}
              onChange={(e) => onChange({ ...settings, showMoveHints: e.target.checked })}
              className="w-5 h-5 accent-amber-400 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-2 border-t border-white/10 cursor-pointer">
            <div>
              <div className="font-bold text-sm">Che bài khi đổi lượt</div>
              <div className="text-xs text-indigo-200/80">Tự động ẩn tay bài của người khác trên cùng thiết bị</div>
            </div>
            <input
              type="checkbox"
              checked={settings.privacyGuard}
              onChange={(e) => onChange({ ...settings, privacyGuard: e.target.checked })}
              className="w-5 h-5 accent-amber-400 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-2 border-t border-white/10 cursor-pointer">
            <div>
              <div className="font-bold text-sm">Cho phép chọn trùng nhân vật</div>
              <div className="text-xs text-indigo-200/80">Áp dụng khi thiết lập ván mới</div>
            </div>
            <input
              type="checkbox"
              checked={settings.allowDuplicateZodiacs}
              onChange={(e) => onChange({ ...settings, allowDuplicateZodiacs: e.target.checked })}
              className="w-5 h-5 accent-amber-400 cursor-pointer"
            />
          </label>

          {hasSavedGame && (
            <div className="pt-4 border-t border-white/10">
              <button
                onClick={onDeleteSave}
                className="comic-btn w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 font-bold text-sm border border-rose-400/50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Xóa ván đang lưu
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
