import { BookMarked, CreditCard, Search, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CARD_CATEGORY_META,
  CARD_LIBRARY_ENTRIES,
  TOTAL_EQUIPMENT_CARDS,
} from '../data/equipmentCards';
import { ZODIACS } from '../data/zodiacs';
import { EquipmentCategory } from '../types/game';
import { CardArtwork } from './CardArtwork';
import { SkillArtwork } from './SkillArtwork';

interface LibraryModalProps {
  onClose: () => void;
  initialTab?: 'CHARACTERS' | 'CARDS';
}

export function LibraryModal({ onClose, initialTab = 'CHARACTERS' }: LibraryModalProps) {
  const [tab, setTab] = useState<'CHARACTERS' | 'CARDS'>(initialTab);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');
  const [timingFilter, setTimingFilter] = useState<'ALL' | 'ANYTIME' | 'OWN_TURN'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | EquipmentCategory>('ALL');

  const query = search.trim().toLowerCase();

  const filteredCharacters = useMemo(() => {
    return ZODIACS.filter((z) => {
      if (genderFilter !== 'ALL' && z.gender !== genderFilter) return false;
      if (timingFilter !== 'ALL' && z.skillTiming !== timingFilter) return false;
      if (!query) return true;
      return (
        z.name.toLowerCase().includes(query) ||
        z.skillName.toLowerCase().includes(query) ||
        z.skillDescription.toLowerCase().includes(query) ||
        (z.skillNote ?? '').toLowerCase().includes(query)
      );
    });
  }, [genderFilter, timingFilter, query]);

  const filteredCards = useMemo(() => {
    return CARD_LIBRARY_ENTRIES.filter((c) => {
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (timingFilter === 'ANYTIME' && c.timing !== 'Bất cứ lúc nào') return false;
      if (timingFilter === 'OWN_TURN' && c.timing === 'Bất cứ lúc nào') return false;
      if (!query) return true;
      return (
        c.name.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query) ||
        (c.note ?? '').toLowerCase().includes(query) ||
        (c.specialReq ?? '').toLowerCase().includes(query)
      );
    });
  }, [categoryFilter, timingFilter, query]);

  const categoryCounts = useMemo(() => {
    return {
      DEFENSE: CARD_LIBRARY_ENTRIES.filter((c) => c.category === 'DEFENSE').reduce((s, c) => s + c.count, 0),
      ATTACK: CARD_LIBRARY_ENTRIES.filter((c) => c.category === 'ATTACK').reduce((s, c) => s + c.count, 0),
      SUPPORT: CARD_LIBRARY_ENTRIES.filter((c) => c.category === 'SUPPORT').reduce((s, c) => s + c.count, 0),
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[120] bg-[#090c1c]/35 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl h-[88vh] max-h-[840px] rounded-3xl bg-[#181c3a]/75 backdrop-blur-xl border-[3px] border-amber-300/80 comic-shadow text-white flex flex-col overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#212649]/70 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 border-2 border-[#0d1022] flex items-center justify-center shrink-0">
              <BookMarked className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-extrabold text-lg sm:text-xl text-amber-300 leading-tight">
                Thư Viện Lớp Học Mật Ngữ
              </h2>
              <p className="text-[11px] text-indigo-200/85">
                {ZODIACS.length} nhân vật (12 cung × Nam/Nữ) · {CARD_LIBRARY_ENTRIES.length} mẫu thẻ ({TOTAL_EQUIPMENT_CARDS} lá)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="comic-btn p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 cursor-pointer"
            aria-label="Đóng thư viện"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs + Search + Filters */}
        <div className="shrink-0 px-4 sm:px-6 py-3 bg-[#141831] border-b border-white/10 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTab('CHARACTERS')}
                className={`comic-btn flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 cursor-pointer ${
                  tab === 'CHARACTERS'
                    ? 'bg-purple-400 text-slate-950 border-[#0d1022]'
                    : 'bg-[#252b54] text-indigo-100 border-[#0d1022] hover:bg-[#31386c]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Kỹ năng nhân vật ({ZODIACS.length})
              </button>
              <button
                onClick={() => setTab('CARDS')}
                className={`comic-btn flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 cursor-pointer ${
                  tab === 'CARDS'
                    ? 'bg-amber-400 text-slate-950 border-[#0d1022]'
                    : 'bg-[#252b54] text-indigo-100 border-[#0d1022] hover:bg-[#31386c]'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                Thẻ bài trang bị ({TOTAL_EQUIPMENT_CARDS})
              </button>
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-indigo-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'CHARACTERS' ? 'Tìm cung, tên kỹ năng...' : 'Tìm tên hoặc tác dụng thẻ...'}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#0e1226] border border-white/15 focus:border-amber-300 outline-none text-xs sm:text-sm text-white placeholder:text-indigo-300/60"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {tab === 'CHARACTERS' ? (
              <>
                {(['ALL', 'MALE', 'FEMALE'] as const).map((g) => (
                  <button
                    key={g}
                    onClick={() => setGenderFilter(g)}
                    className={`px-3 py-1 rounded-lg border cursor-pointer transition-colors ${
                      genderFilter === g
                        ? 'bg-amber-300 text-slate-950 border-amber-200'
                        : 'bg-[#212649] text-indigo-200 border-white/10 hover:bg-[#2d3464]'
                    }`}
                  >
                    {g === 'ALL' ? 'Tất cả giới' : g === 'MALE' ? 'Nam (12)' : 'Nữ (12)'}
                  </button>
                ))}
              </>
            ) : (
              <>
                {(['ALL', 'DEFENSE', 'ATTACK', 'SUPPORT'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-lg border cursor-pointer transition-colors ${
                      categoryFilter === cat
                        ? cat === 'DEFENSE'
                          ? 'bg-sky-400 text-slate-950 border-sky-200'
                          : cat === 'ATTACK'
                            ? 'bg-rose-400 text-slate-950 border-rose-200'
                            : cat === 'SUPPORT'
                              ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                              : 'bg-amber-300 text-slate-950 border-amber-200'
                        : 'bg-[#212649] text-indigo-200 border-white/10 hover:bg-[#2d3464]'
                    }`}
                  >
                    {cat === 'ALL'
                      ? `Tất cả (${TOTAL_EQUIPMENT_CARDS})`
                      : cat === 'DEFENSE'
                        ? `Phòng thủ (${categoryCounts.DEFENSE})`
                        : cat === 'ATTACK'
                          ? `Tấn công (${categoryCounts.ATTACK})`
                          : `Hỗ trợ (${categoryCounts.SUPPORT})`}
                  </button>
                ))}
              </>
            )}

            <span className="mx-1 text-white/20">|</span>

            {(['ALL', 'OWN_TURN', 'ANYTIME'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTimingFilter(t)}
                className={`px-2.5 py-1 rounded-lg border cursor-pointer transition-colors ${
                  timingFilter === t
                    ? 'bg-indigo-300 text-slate-950 border-indigo-200'
                    : 'bg-[#212649] text-indigo-200 border-white/10 hover:bg-[#2d3464]'
                }`}
              >
                {t === 'ALL' ? 'Mọi thời điểm' : t === 'OWN_TURN' ? 'Trong lượt' : 'Bất cứ lúc nào'}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto slim-scroll p-4 sm:p-5">
          {tab === 'CHARACTERS' ? (
            filteredCharacters.length === 0 ? (
              <div className="py-16 text-center text-sm text-indigo-200/80">
                Không tìm thấy nhân vật phù hợp bộ lọc.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredCharacters.map((z) => (
                  <article
                    key={z.id}
                    className="rounded-2xl overflow-hidden border-[2.5px] border-[#7c3aed] bg-[#faf5ff] flex flex-col text-slate-900"
                  >
                    <div className="relative h-[108px] w-full overflow-hidden border-b-2 border-[#1d2142] shrink-0">
                      <SkillArtwork zodiac={z} size="lg" className="w-full h-full" />
                      <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white shadow ${
                            z.gender === 'MALE' ? 'bg-sky-600' : 'bg-pink-600'
                          }`}
                        >
                          {z.gender === 'MALE' ? 'NAM' : 'NỮ'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold shadow bg-purple-600 text-white">
                          KỸ NĂNG
                        </span>
                      </div>
                      <div className="absolute bottom-1 inset-x-1.5 flex items-center justify-between gap-1">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-extrabold text-white shadow truncate"
                          style={{ backgroundColor: z.color }}
                        >
                          {z.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/75 text-white text-[9px] font-bold shrink-0">
                          {z.skillTiming === 'ANYTIME' ? 'Bất cứ lúc nào' : 'Trong lượt'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 flex-1 flex flex-col gap-1.5">
                      <h3 className="font-display font-extrabold text-sm text-[#1d2142] leading-tight">
                        {z.skillName}
                      </h3>
                      <p className="text-[11.5px] text-slate-700 leading-snug">
                        {z.skillDescription}
                      </p>
                      {z.skillNote && (
                        <div className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-1 leading-snug mt-auto">
                          Ghi chú: {z.skillNote}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : filteredCards.length === 0 ? (
            <div className="py-16 text-center text-sm text-indigo-200/80">
              Không tìm thấy thẻ bài phù hợp bộ lọc.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredCards.map((card) => {
                const meta = CARD_CATEGORY_META[card.category];
                return (
                  <article
                    key={card.templateId}
                    className={`rounded-2xl overflow-hidden border-[2.5px] flex flex-col text-slate-900 ${meta.bgClass} ${meta.borderClass}`}
                  >
                    <div className="relative h-[108px] w-full overflow-hidden border-b-2 border-[#1d2142] shrink-0">
                      <CardArtwork
                        artKey={card.artKey}
                        category={card.category}
                        value={card.value}
                        className="w-full h-full"
                      />
                      <div className="absolute top-1.5 left-1.5">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold shadow ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                      </div>
                      <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-amber-300 text-[10px] font-extrabold border border-white/25">
                        ×{card.count}
                      </div>
                      <div className="absolute bottom-1 inset-x-1.5 flex justify-end">
                        <span className="px-1.5 py-0.5 rounded bg-slate-950/75 text-white text-[9px] font-bold">
                          {card.timing}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 flex-1 flex flex-col gap-1.5">
                      <h3 className="font-display font-extrabold text-sm text-[#1d2142] leading-tight">
                        {card.name}
                      </h3>
                      <p className="text-[11.5px] text-slate-700 leading-snug">
                        {card.description}
                      </p>
                      {card.note && (
                        <div className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-2 py-1 leading-snug">
                          Ghi chú: {card.note}
                        </div>
                      )}
                      {card.specialReq && (
                        <div className="text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1 leading-snug mt-auto">
                          {card.specialReq}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
