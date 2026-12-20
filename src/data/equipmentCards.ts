import { EquipmentCardDef, EquipmentCategory } from '../types/game';

interface CardTemplate {
  templateId: string;
  count: number;
  name: string;
  category: EquipmentCategory;
  type: 'RED' | 'BLUE';
  iconKey: string;
  artKey: string;
  description: string;
  note?: string;
  specialReq?: string;
  condition: string;
  timing: string;
  effect: EquipmentCardDef['effect'];
  value?: number;
}

export const CARD_CATEGORY_META: Record<
  EquipmentCategory,
  { label: string; shortLabel: string; badgeClass: string; borderClass: string; bgClass: string; textClass: string }
> = {
  DEFENSE: {
    label: 'Trang bị phòng thủ',
    shortLabel: 'PHÒNG THỦ',
    badgeClass: 'bg-sky-600 text-white',
    borderClass: 'border-[#0284c7]',
    bgClass: 'bg-[#f0f9ff]',
    textClass: 'text-sky-700',
  },
  ATTACK: {
    label: 'Trang bị tấn công',
    shortLabel: 'TẤN CÔNG',
    badgeClass: 'bg-rose-600 text-white',
    borderClass: 'border-[#dc2626]',
    bgClass: 'bg-[#fff5f2]',
    textClass: 'text-rose-700',
  },
  SUPPORT: {
    label: 'Trang bị hỗ trợ',
    shortLabel: 'HỖ TRỢ',
    badgeClass: 'bg-emerald-600 text-white',
    borderClass: 'border-[#059669]',
    bgClass: 'bg-[#ecfdf5]',
    textClass: 'text-emerald-700',
  },
};

/**
 * Hệ thống chính thức 48 thẻ trang bị Lớp Học Mật Ngữ:
 * - Trang bị phòng thủ: 11 lá
 * - Trang bị tấn công: 21 lá
 * - Trang bị hỗ trợ: 16 lá
 */
const CARD_TEMPLATES: CardTemplate[] = [
  // ================= TRANG BỊ PHÒNG THỦ (11 lá) =================
  {
    templateId: 'def_tra_lac_quan',
    count: 4,
    name: 'Trà Lạc Quan',
    category: 'DEFENSE',
    type: 'BLUE',
    iconKey: 'coffee',
    artKey: 'tea_lac_quan',
    description: 'Không bị ảnh hưởng bởi bất cứ ô sự kiện nào trên bản đồ.',
    note: 'Kể cả sự kiện có lợi hay hại',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'TEA_TILE_IMMUNITY',
  },
  {
    templateId: 'def_sao_cung_duoc',
    count: 3,
    name: 'Sao Cũng Được',
    category: 'DEFENSE',
    type: 'BLUE',
    iconKey: 'shield-off',
    artKey: 'sao_cung_duoc',
    description: 'Huỷ bỏ 1 lá trang bị vừa dùng của người chơi khác.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'CANCEL_LAST_CARD',
  },
  {
    templateId: 'def_an_mieng_tra_mieng',
    count: 2,
    name: 'Ăn Miếng Trả Miếng',
    category: 'DEFENSE',
    type: 'BLUE',
    iconKey: 'repeat',
    artKey: 'an_mieng_tra_mieng',
    description: 'Gây ra hiệu ứng tương tự cho người chơi dùng bài tấn công bạn.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'REFLECT_ATTACK_CARD',
  },
  {
    templateId: 'def_ve_xe_bus',
    count: 2,
    name: 'Vé Xe Bus',
    category: 'DEFENSE',
    type: 'BLUE',
    iconKey: 'bus',
    artKey: 've_xe_bus',
    description: 'Di chuyển bạn tới 1 ô xe bus bất kỳ.',
    specialReq: 'Bạn không thể dùng nó khi đang ở ô Trường Học. Chỉ dùng trước khi di chuyển (lắc xúc xắc).',
    condition: 'Không ở Trường Học và chưa lắc xúc xắc.',
    timing: 'Trong lượt của bản thân',
    effect: 'BUS_TICKET',
  },

  // ================= TRANG BỊ TẤN CÔNG (21 lá) =================
  {
    templateId: 'atk_lat_tay',
    count: 2,
    name: 'Lật Tẩy',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'eye',
    artKey: 'lat_tay',
    description: 'Lật ngửa 1 lá bài trang bị ở chồng bài chưa sử dụng.',
    condition: 'Chồng bài rút còn ít nhất 1 lá.',
    timing: 'Trong lượt của bản thân',
    effect: 'REVEAL_TOP_DECK_CARD',
  },
  {
    templateId: 'atk_giang_day_thung',
    count: 2,
    name: 'Giăng Dây Thừng',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'scissors',
    artKey: 'giang_day_thung',
    description: 'Làm 1 người chơi té sấp mặt. Rút ngẫu nhiên 1 lá trang bị trên tay người đó và HUỶ nó.',
    condition: 'Có người chơi khác đang giữ bài.',
    timing: 'Trong lượt của bản thân',
    effect: 'TRIPWIRE_DESTROY_CARD',
  },
  {
    templateId: 'atk_sieu_dao_chich',
    count: 2,
    name: 'Siêu Đạo Chích',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'hand',
    artKey: 'sieu_dao_chich',
    description: 'Lấy 1 trang bị trên tay người chơi khác.',
    condition: 'Có người chơi khác đang giữ bài.',
    timing: 'Trong lượt của bản thân',
    effect: 'STEAL_OPPONENT_CARD',
  },
  {
    templateId: 'atk_lop_truong_uy_quyen',
    count: 2,
    name: 'Lớp Trưởng Uy Quyền',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'arrow-left-right',
    artKey: 'lop_truong_uy_quyen',
    description: 'Đổi chỗ 2 người chơi với nhau.',
    note: 'Có thể dùng cho bản thân',
    specialReq: 'Bạn không thể dùng nó khi đang ở ô Trường Học. Chỉ dùng trước khi di chuyển (lắc xúc xắc).',
    condition: 'Không ở Trường Học và chưa lắc xúc xắc.',
    timing: 'Trong lượt của bản thân',
    effect: 'SWAP_ANY_TWO_PLAYERS',
  },
  {
    templateId: 'atk_deo_bam',
    count: 2,
    name: 'Đeo Bám',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'footprints',
    artKey: 'deo_bam',
    description: 'Di chuyển tới 1 ô kế bên 1 người chơi bất kỳ.',
    specialReq: 'Bạn không thể dùng nó khi đang ở ô Trường Học. Chỉ dùng trước khi di chuyển (lắc xúc xắc).',
    condition: 'Không ở Trường Học và chưa lắc xúc xắc.',
    timing: 'Trong lượt của bản thân',
    effect: 'FOLLOW_PLAYER',
  },
  {
    templateId: 'atk_nha_xi_vay_goi',
    count: 1,
    name: 'Nhà Xí Vẫy Gọi',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'ban',
    artKey: 'nha_xi_vay_goi',
    description: 'Làm 1 người chơi khác bị tiêu chảy khiến cho họ bị mất 1 lượt.',
    note: 'Không được bốc bài, di chuyển, đổ xí ngầu và dùng bài',
    condition: 'Có ít nhất 1 người chơi khác.',
    timing: 'Trong lượt của bản thân',
    effect: 'STOMACH_SKIP_TURN',
  },
  {
    templateId: 'atk_nuoc_hoa_thien_binh',
    count: 1,
    name: 'Nước Hoa Thiên Bình',
    category: 'ATTACK',
    type: 'RED',
    iconKey: 'sparkles',
    artKey: 'nuoc_hoa_thien_binh',
    description: 'Triệu hồi 1 người chơi bất kỳ tới 1 ô kế bên bạn.',
    note: 'Nếu bạn đang ở trường được phép triệu hồi 1 người vào chung với bạn',
    condition: 'Có ít nhất 1 người chơi khác.',
    timing: 'Trong lượt của bản thân',
    effect: 'LIBRA_PERFUME_SUMMON',
  },
  {
    templateId: 'atk_duong_cam',
    count: 2,
    name: 'Đường Cấm',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'octagon',
    artKey: 'duong_cam',
    description: 'Chỉ định 1 người chơi đi theo hướng mình muốn.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'ROADBLOCK_FORCE_DIR',
  },
  {
    templateId: 'atk_qua_giang',
    count: 2,
    name: 'Quá Giang',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'car',
    artKey: 'qua_giang',
    description: 'Khi 1 người chơi lấy thùng hàng tại 1 shop có 2 thùng hàng trở lên, bạn được lấy ké 1 thùng hàng.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'HITCHHIKE_SHARE_CRATE',
  },
  {
    templateId: 'atk_toi_gio_hoc',
    count: 1,
    name: 'Tới Giờ Học',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'bell',
    artKey: 'toi_gio_hoc',
    description: 'Đưa tất cả người chơi vào Trường Học ôn bài.',
    note: 'Bao gồm cả bạn',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'ALL_TO_SCHOOL',
  },
  {
    templateId: 'atk_doi_ban_cung_tien',
    count: 1,
    name: 'Đôi Bạn Cùng Tiến',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'users',
    artKey: 'doi_ban_cung_tien',
    description: 'Khi bạn đang ở Trường, đưa 1 người chơi khác vào trường học với bạn cho có bạn có bè.',
    condition: 'Bạn phải đang ở trong Trường Học.',
    timing: 'Bất cứ lúc nào',
    effect: 'PULL_FRIEND_TO_SCHOOL',
  },
  {
    templateId: 'atk_dung_lai',
    count: 1,
    name: 'Dừng Lại',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'hand',
    artKey: 'dung_lai',
    description: 'Cấm 1 người chơi di chuyển trong 1 lượt dưới mọi hình thức.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'STOP_MOVE_TURN',
  },
  {
    templateId: 'atk_cup_dien',
    count: 1,
    name: 'Cúp Điện',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'zap-off',
    artKey: 'cup_dien',
    description: 'Cấm 1 người chơi lấy 1 thùng hàng tại shop trong 1 lượt.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'BLACKOUT_NO_COLLECT',
  },
  {
    templateId: 'atk_tranh_hang',
    count: 1,
    name: 'Tranh Hàng',
    category: 'ATTACK',
    type: 'BLUE',
    iconKey: 'package',
    artKey: 'tranh_hang',
    description: 'Lấy 1 thùng hàng của người chơi khác.',
    condition: 'Có người chơi khác đang giữ thùng hàng.',
    timing: 'Bất cứ lúc nào',
    effect: 'SNATCH_CRATE',
  },

  // ================= TRANG BỊ HỖ TRỢ (16 lá) =================
  {
    templateId: 'sup_um_ba_la_1',
    count: 1,
    name: 'Úm Ba La Xì Bùa 1',
    category: 'SUPPORT',
    type: 'BLUE',
    iconKey: 'dices',
    artKey: 'um_ba_la_1',
    description: 'Biến xí ngầu thành số 1.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'SET_DICE_VALUE',
    value: 1,
  },
  {
    templateId: 'sup_um_ba_la_2',
    count: 1,
    name: 'Úm Ba La Xì Bùa 2',
    category: 'SUPPORT',
    type: 'BLUE',
    iconKey: 'dices',
    artKey: 'um_ba_la_2',
    description: 'Biến xí ngầu thành số 2.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'SET_DICE_VALUE',
    value: 2,
  },
  {
    templateId: 'sup_um_ba_la_3',
    count: 1,
    name: 'Úm Ba La Xì Bùa 3',
    category: 'SUPPORT',
    type: 'BLUE',
    iconKey: 'dices',
    artKey: 'um_ba_la_3',
    description: 'Biến xí ngầu thành số 3.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'SET_DICE_VALUE',
    value: 3,
  },
  {
    templateId: 'sup_um_ba_la_4',
    count: 1,
    name: 'Úm Ba La Xì Bùa 4',
    category: 'SUPPORT',
    type: 'BLUE',
    iconKey: 'dices',
    artKey: 'um_ba_la_4',
    description: 'Biến xí ngầu thành số 4.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'SET_DICE_VALUE',
    value: 4,
  },
  {
    templateId: 'sup_um_ba_la_5',
    count: 1,
    name: 'Úm Ba La Xì Bùa 5',
    category: 'SUPPORT',
    type: 'BLUE',
    iconKey: 'dices',
    artKey: 'um_ba_la_5',
    description: 'Biến xí ngầu thành số 5.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'SET_DICE_VALUE',
    value: 5,
  },
  {
    templateId: 'sup_um_ba_la_6',
    count: 1,
    name: 'Úm Ba La Xì Bùa 6',
    category: 'SUPPORT',
    type: 'BLUE',
    iconKey: 'dices',
    artKey: 'um_ba_la_6',
    description: 'Biến xí ngầu thành số 6.',
    condition: 'Dùng bất cứ lúc nào.',
    timing: 'Bất cứ lúc nào',
    effect: 'SET_DICE_VALUE',
    value: 6,
  },
  {
    templateId: 'sup_qua_sinh_nhat',
    count: 2,
    name: 'Quà Sinh Nhật',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'gift',
    artKey: 'qua_sinh_nhat',
    description: 'Được lấy thêm 1 lá bài trang bị từ chồng chưa sử dụng.',
    condition: 'Đang trong lượt của bản thân.',
    timing: 'Trong lượt của bản thân',
    effect: 'DRAW_1_CARD',
    value: 1,
  },
  {
    templateId: 'sup_tet_thieu_nhi',
    count: 2,
    name: 'Tết Thiếu Nhi',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'party-popper',
    artKey: 'tet_thieu_nhi',
    description: 'Mỗi người chơi được lấy thêm 1 lá bài trang bị từ chồng bài chưa sử dụng.',
    condition: 'Đang trong lượt của bản thân.',
    timing: 'Trong lượt của bản thân',
    effect: 'ALL_DRAW_1_CARD',
  },
  {
    templateId: 'sup_bai_kiem_tra_a_plus',
    count: 2,
    name: 'Bài Kiểm Tra A+',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'graduation-cap',
    artKey: 'bai_kiem_tra_a_plus',
    description: 'Đưa 1 người chơi bất kỳ ra khỏi trường và về ô Tốt Nghiệp.',
    note: 'Có thể dùng cho bản thân',
    condition: 'Trong lượt của bản thân.',
    timing: 'Trong lượt của bản thân',
    effect: 'A_PLUS_GRADUATE',
  },
  {
    templateId: 'sup_ve_may_bay',
    count: 1,
    name: 'Vé Máy Bay',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'plane',
    artKey: 've_may_bay',
    description: 'Dịch chuyển tới 1 shop bất kỳ.',
    specialReq: 'Bạn không thể dùng nó khi đang ở ô Trường Học. Chỉ dùng trước khi di chuyển (lắc xúc xắc).',
    condition: 'Không ở Trường Học và chưa lắc xúc xắc.',
    timing: 'Trong lượt của bản thân',
    effect: 'FLIGHT_TO_SHOP',
  },
  {
    templateId: 'sup_mua_hang_online',
    count: 1,
    name: 'Mua Hàng Online',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'shopping-cart',
    artKey: 'mua_hang_online',
    description: 'Lấy 1 thùng hàng tại 1 shop bất kỳ.',
    condition: 'Còn shop có thùng hàng.',
    timing: 'Trong lượt của bản thân',
    effect: 'ONLINE_BUY_CRATE',
  },
  {
    templateId: 'sup_xi_ngau_hoan_hao',
    count: 1,
    name: 'Xí Ngầu Hoàn Hảo',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'sparkles',
    artKey: 'xi_ngau_hoan_hao',
    description: 'Biến xí ngầu thành bất cứ số nào bạn muốn.',
    condition: 'Đang trong lượt của bản thân.',
    timing: 'Trong lượt của bản thân',
    effect: 'PERFECT_DICE_CARD',
  },
  {
    templateId: 'sup_giay_truot_patin',
    count: 1,
    name: 'Giày Trượt Patin',
    category: 'SUPPORT',
    type: 'RED',
    iconKey: 'zap',
    artKey: 'giay_truot_patin',
    description: 'Đeo giày patin nên bạn được cộng thêm 2 ô di chuyển trong lượt.',
    specialReq: 'Bạn không thể dùng nó khi đang ở ô Trường Học.',
    condition: 'Không đang ở trong Trường Học.',
    timing: 'Trong lượt của bản thân',
    effect: 'PATIN_BOOST_2',
    value: 2,
  },
];

export const TOTAL_EQUIPMENT_CARDS = CARD_TEMPLATES.reduce((sum, t) => sum + t.count, 0);

export interface CardLibraryEntry {
  templateId: string;
  count: number;
  name: string;
  category: EquipmentCategory;
  type: 'RED' | 'BLUE';
  artKey: string;
  description: string;
  note?: string;
  specialReq?: string;
  timing: string;
  value?: number;
}

export const CARD_LIBRARY_ENTRIES: CardLibraryEntry[] = CARD_TEMPLATES.map((t) => ({
  templateId: t.templateId,
  count: t.count,
  name: t.name,
  category: t.category,
  type: t.type,
  artKey: t.artKey,
  description: t.description,
  note: t.note,
  specialReq: t.specialReq,
  timing: t.timing,
  value: t.value,
}));

const VALID_EFFECT_SET = new Set<string>(CARD_TEMPLATES.map((t) => t.effect));

export function isValidEquipmentCard(card: EquipmentCardDef | undefined | null): boolean {
  return Boolean(card && VALID_EFFECT_SET.has(card.effect));
}

export function createEquipmentDeck(): EquipmentCardDef[] {
  const deck: EquipmentCardDef[] = [];
  let seq = 1;
  for (const tpl of CARD_TEMPLATES) {
    for (let i = 0; i < tpl.count; i++) {
      deck.push({
        id: `eq_${seq++}_${tpl.templateId}`,
        templateId: tpl.templateId,
        name: tpl.name,
        type: tpl.type,
        category: tpl.category,
        iconKey: tpl.iconKey,
        artKey: tpl.artKey,
        description: tpl.description,
        ...(tpl.note ? { note: tpl.note } : {}),
        ...(tpl.specialReq ? { specialReq: tpl.specialReq } : {}),
        condition: tpl.condition,
        timing: tpl.timing,
        effect: tpl.effect,
        value: tpl.value,
      });
    }
  }
  return shuffleArray(deck);
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
