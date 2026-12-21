import boardMapCleanUrl from '../assets/images/board_map_clean_1797766094086.jpg';
import { BoardEdge, BoardNode, NodeType, ShopState } from '../types/game';

/**
 * Bản đồ CUỘC ĐUA SAO CHỔI — bố cục phóng to, TẤT CẢ ĐƯỜNG ĐI THẲNG VÀ VUÔNG GÓC 90°:
 * - Khung ngoài mở rộng [62..938] × [62..938], viền rừng cây xanh gọn mắt.
 * - Mọi cạnh đường đi đều tuyệt đối nằm ngang (y1 === y2) hoặc thẳng đứng (x1 === x2),
 *   4 góc ngoài tạo đúng góc vuông 90°.
 * - 7 Shop có 2 Ô LẤY RƯƠNG (chia sẻ chung số thùng của cùng 1 cửa hàng):
 *   1. Tiệm Gia Vị (shop_01): l-1 & b-1
 *   2. Vườn Rau Củ (shop_05): l-2 & a-6
 *   3. Thủy Cung Cá Voi (shop_09): l-4 & a-4
 *   4. Công Viên Kem (shop_10): a-5 & m-5
 *   5. Tiệm Trà Hồng (shop_15): l-6 & a-2
 *   6. Quán Cà Phê Đá (shop_16): l-7 & t-1 (Đường Bắc 1)
 *   7. Tiệm Bánh Ngọt (shop_17): m-1 & t-3 (Đường Bắc 2)
 * - Ô ngã ba Đường Nam (b-7) là ô trống; Sắc Màu & Bút (shop_03) nối tại c-7.
 * - Thêm Shop mới: Tiệm Sách & Quà (shop_12) nối trực tiếp với m-3 (Ngã tư Giữa).
 * - Đã bỏ khúc nối ngang giữa Hồi phục KN (c-3) và Stop 1 lượt (r-3).
 * - Phóng to toàn bộ 20 đảo Shop phủ kín các khoảng trống trên bản đồ.
 * - Khuôn viên TRƯỜNG HỌC (school-0) & Ô TỐT NGHIỆP (m-mid-g) ở trung tâm bản đồ
 *   (cho phép nhiều người chơi đứng chung không đẩy/cướp thùng).
 * - Tổng: 20 Shop tiếp tế, 32 thùng đồ (3×3 + 6×2 + 11×1).
 */

export interface ShopBlueprint {
  id: string;
  name: string;
  shortName: string;
  initialCrates: number;
  accentColor: string;
  padColor: string;
  category: string;
  /** Node chính đại diện cho Shop (để hiển thị hiệu ứng/định vị) */
  nodeId: string;
  /** Tất cả các ô lấy rương của Shop (1 hoặc 2 ô) */
  entryNodeIds: string[];
  theme: string;
  /** Tọa độ tâm phần minh họa đảo Shop */
  x: number;
  y: number;
  /** Điểm xuất phát tùy chọn cho tay nối (giúp đảo Shop phủ kín ô trống mà tay nối vẫn thẳng 90°) */
  stubX?: number;
  stubY?: number;
  islandW?: number;
  islandH?: number;
  /** Các nút tròn có tay nối màu trực tiếp từ đảo Shop */
  stubNodeIds: string[];
  /** Các điểm bẻ góc vuông 90° tùy chọn cho từng tay nối (theo nodeId) */
  stubWaypoints?: Record<string, { x: number; y: number }[]>;
  stubColor: string;
}

// Tọa độ khớp chính xác từng ô tròn & cửa hàng trên ảnh bản đồ sạch không thùng tĩnh (1200×896)
export const BOARD_IMAGE_WIDTH = 1200;
export const BOARD_IMAGE_HEIGHT = 896;
export const BOARD_IMAGE_URL = boardMapCleanUrl;

export const SHOP_BLUEPRINTS: ShopBlueprint[] = [
  // === HÀNG 1 (Dưới cùng) ===
  {
    id: 'shop_01', name: 'Tiệm Gia Vị', shortName: 'GIA VỊ',
    initialCrates: 1, accentColor: '#EF4444', padColor: '#FCA5A5',
    category: 'Gia vị', nodeId: 'b-1', entryNodeIds: ['l-1', 'b-1'], theme: 'spice',
    x: 238, y: 664, islandW: 165, islandH: 124,
    stubNodeIds: ['l-1', 'b-1'], stubColor: '#dc2626',
  },
  {
    id: 'shop_02', name: 'Tiệm Sốt Cay', shortName: 'SỐT',
    initialCrates: 1, accentColor: '#F59E0B', padColor: '#FDE047',
    category: 'Ẩm thực', nodeId: 'b-3', entryNodeIds: ['b-3'], theme: 'sauce',
    x: 502, y: 667, islandW: 141, islandH: 124,
    stubNodeIds: ['b-3'], stubColor: '#facc15',
  },
  {
    id: 'shop_03', name: 'Sắc Màu & Bút', shortName: 'SẮC MÀU',
    initialCrates: 2, accentColor: '#EC4899', padColor: '#A7F3D0',
    category: 'Họa cụ', nodeId: 'c-7', entryNodeIds: ['c-7'], theme: 'color',
    x: 749, y: 664, islandW: 165, islandH: 124,
    stubNodeIds: ['c-7'],
    stubColor: '#6ee7b7',
  },
  {
    id: 'shop_04', name: 'Siêu Thị Điện Máy', shortName: 'ĐIỆN MÁY',
    initialCrates: 2, accentColor: '#3B82F6', padColor: '#93C5FD',
    category: 'Công nghệ', nodeId: 'b-8', entryNodeIds: ['b-8'], theme: 'tech',
    x: 1016, y: 662, islandW: 142, islandH: 128,
    stubNodeIds: ['b-8'], stubColor: '#38bdf8',
  },

  // === HÀNG 2 (Giữa dưới) ===
  {
    id: 'shop_05', name: 'Vườn Rau Củ', shortName: 'RAU CỦ',
    initialCrates: 1, accentColor: '#22C55E', padColor: '#86EFAC',
    category: 'Nông sản', nodeId: 'a-6', entryNodeIds: ['l-2', 'a-6'], theme: 'veggie',
    x: 247, y: 533, islandW: 171, islandH: 111,
    stubNodeIds: ['l-2', 'a-6'], stubColor: '#3f6212',
  },
  {
    id: 'shop_06', name: 'Tiệm Nước & Hồ', shortName: 'NƯỚC',
    initialCrates: 1, accentColor: '#0EA5E9', padColor: '#7DD3FC',
    category: 'Giải khát', nodeId: 'm-6', entryNodeIds: ['m-6'], theme: 'pool',
    x: 502, y: 538, islandW: 117, islandH: 92,
    stubNodeIds: ['m-6'], stubColor: '#0ea5e9',
  },
  {
    id: 'shop_07', name: 'Nhà Máy Bánh', shortName: 'NHÀ MÁY',
    initialCrates: 2, accentColor: '#6366F1', padColor: '#C4B5FD',
    category: 'Sản xuất', nodeId: 'c-6', entryNodeIds: ['c-6'], theme: 'factory',
    x: 749, y: 519, islandW: 173, islandH: 141,
    stubNodeIds: ['c-6'], stubColor: '#4338ca',
  },
  {
    id: 'shop_08', name: 'Tiệm Gà Rán', shortName: 'GÀ',
    initialCrates: 3, accentColor: '#D97706', padColor: '#BEF264',
    category: 'Ăn nhanh', nodeId: 'c-5', entryNodeIds: ['c-5'], theme: 'chicken',
    x: 1011, y: 519, islandW: 130, islandH: 140,
    stubNodeIds: ['c-5'], stubColor: '#84cc16',
  },

  // === HÀNG 3 (Giữa trên) ===
  {
    id: 'shop_09', name: 'Thủy Cung Cá Voi', shortName: 'CÁ VOI',
    initialCrates: 1, accentColor: '#0284C7', padColor: '#FED7AA',
    category: 'Tham quan', nodeId: 'a-4', entryNodeIds: ['l-4', 'a-4'], theme: 'whale',
    x: 262, y: 367, islandW: 169, islandH: 164,
    stubNodeIds: ['l-4', 'a-4'], stubColor: '#e7c98f',
  },
  {
    id: 'shop_10', name: 'Công Viên Kem', shortName: 'CÔNG VIÊN',
    initialCrates: 1, accentColor: '#10B981', padColor: '#FEF08A',
    category: 'Giải trí', nodeId: 'm-5', entryNodeIds: ['a-5', 'm-5'], theme: 'park',
    x: 500, y: 406, islandW: 112, islandH: 129,
    stubNodeIds: ['a-5', 'm-5'], stubColor: '#fef08a',
  },
  {
    id: 'shop_11', name: 'Tiệm Mỹ Phẩm', shortName: 'MỸ PHẨM',
    initialCrates: 1, accentColor: '#F472B6', padColor: '#FBCFE8',
    category: 'Làm đẹp', nodeId: 'm-2', entryNodeIds: ['m-2'], theme: 'beauty',
    x: 498, y: 204, islandW: 110, islandH: 81,
    stubNodeIds: ['m-2'], stubColor: '#e7e2c3',
  },
  {
    id: 'shop_12', name: 'Tiệm Sách & Quà', shortName: 'SÁCH & QUÀ',
    initialCrates: 1, accentColor: '#F97316', padColor: '#FED7AA',
    category: 'Văn hóa', nodeId: 'm-3', entryNodeIds: ['m-3'], theme: 'bookshop',
    x: 498, y: 292, islandW: 96, islandH: 72,
    stubNodeIds: ['m-3'], stubColor: '#f97316',
  },
  {
    id: 'shop_13', name: 'Động Pha Lê', shortName: 'PHA LÊ',
    initialCrates: 2, accentColor: '#4F46E5', padColor: '#A8A29E',
    category: 'Trang sức', nodeId: 'c-4', entryNodeIds: ['c-4'], theme: 'crystal',
    x: 801, y: 378, islandW: 62, islandH: 129,
    stubNodeIds: ['c-4'], stubColor: '#6b4c3b',
  },
  {
    id: 'shop_14', name: 'Siêu Thị Vàng', shortName: 'SIÊU THỊ',
    initialCrates: 0, accentColor: '#EAB308', padColor: '#FDE68A',
    category: 'Trung tâm', nodeId: 'r-4', entryNodeIds: ['r-4'], theme: 'mall',
    x: 1005, y: 367, islandW: 123, islandH: 141,
    stubNodeIds: ['r-4'], stubColor: '#f59e0b',
  },

  // === HÀNG 4 (Trên cùng) ===
  {
    id: 'shop_15', name: 'Tiệm Trà Hồng', shortName: 'TRÀ HỒNG',
    initialCrates: 1, accentColor: '#FB7185', padColor: '#FDBA74',
    category: 'Đồ uống', nodeId: 'a-2', entryNodeIds: ['l-6', 'a-2'], theme: 'tea',
    x: 278, y: 217, islandW: 142, islandH: 97,
    stubNodeIds: ['l-6', 'a-2'], stubColor: '#f97316',
  },
  {
    id: 'shop_16', name: 'Quán Cà Phê Đá', shortName: 'CÀ PHÊ',
    initialCrates: 1, accentColor: '#78716C', padColor: '#D6D3D1',
    category: 'Đồ uống', nodeId: 'l-7', entryNodeIds: ['l-7', 't-1'], theme: 'cafe',
    x: 290, y: 121, islandW: 130, islandH: 86,
    stubNodeIds: ['l-7', 't-1'], stubColor: '#5c4b43',
  },
  {
    id: 'shop_17', name: 'Tiệm Bánh Ngọt', shortName: 'BÁNH NGỌT',
    initialCrates: 1, accentColor: '#EA580C', padColor: '#FDE68A',
    category: 'Bánh ngọt', nodeId: 'm-1', entryNodeIds: ['m-1', 't-3'], theme: 'bakery',
    x: 502, y: 120, islandW: 114, islandH: 85,
    stubNodeIds: ['m-1', 't-3'], stubColor: '#6b4c3b',
  },
  {
    id: 'shop_18', name: 'Xưởng Giấy Cuộn', shortName: 'GIẤY',
    initialCrates: 2, accentColor: '#38BDF8', padColor: '#E0F2FE',
    category: 'Văn phòng', nodeId: 'c-2', entryNodeIds: ['c-2'], theme: 'paper',
    x: 738, y: 214, islandW: 157, islandH: 86,
    stubNodeIds: ['c-2'], stubColor: '#38bdf8',
  },
  {
    id: 'shop_19', name: 'Tiệm Băng Kính', shortName: 'BĂNG KÍNH',
    initialCrates: 2, accentColor: '#06B6D4', padColor: '#BAE6FD',
    category: 'Sưu tầm', nodeId: 'c-1', entryNodeIds: ['c-1', 't-5'], theme: 'ice',
    x: 740, y: 120, islandW: 153, islandH: 89,
    stubNodeIds: ['c-1', 't-5'], stubColor: '#2563eb',
  },
  {
    id: 'shop_20', name: 'Kho Văn Phòng', shortName: 'VĂN PHÒNG',
    initialCrates: 3, accentColor: '#475569', padColor: '#CBD5E1',
    category: 'Dụng cụ', nodeId: 'r-2', entryNodeIds: ['r-2'], theme: 'office',
    x: 986, y: 178, islandW: 110, islandH: 197,
    stubNodeIds: ['r-2'], stubColor: '#a7c4b5',
  },
];

export const SHOP_BLUEPRINT_MAP: Record<string, ShopBlueprint> = SHOP_BLUEPRINTS.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {} as Record<string, ShopBlueprint>);

export const SHOP_BY_NODE_ID: Record<string, ShopBlueprint> = SHOP_BLUEPRINTS.reduce((acc, s) => {
  for (const nid of s.entryNodeIds) {
    acc[nid] = s;
  }
  return acc;
}, {} as Record<string, ShopBlueprint>);

// Kiểm tra tổng thùng đồ = 3*3 + 6*2 + 11*1 = 32
export const TOTAL_INITIAL_CRATES = SHOP_BLUEPRINTS.reduce((sum, s) => sum + s.initialCrates, 0);

const TYPE_DESCRIPTIONS: Record<NodeType, string> = {
  START: 'Điểm xuất phát lớn ở góc dưới bên trái. Có 2 hướng rẽ sang phải hoặc đi lên.',
  SHOP: 'Thu thập 1 thùng đồ tiếp tế nếu Shop chưa bị phá hủy và còn hàng.',
  BUS_STOP: 'Trạm xe buýt: dịch chuyển ngay tới một trạm xe buýt khác tùy ý.',
  CARD_ADD: 'Rút thêm 1 thẻ trang bị vào tay.',
  CARD_DROP: 'Phải bỏ bớt 1 thẻ trang bị trên tay (nếu có).',
  SKIP_TURN: 'Vô trường đưa bạn tới Trường học (quay ra 1 hoặc 6 hay dùng Thẻ Tốt Nghiệp để ra Ô Tốt nghiệp). Stop 1 lượt khiến bạn mất di chuyển lượt kế.',
  SCHOOL: 'TRƯỜNG HỌC: Nơi các nhân vật bị đưa vào khi đi vào ô Vô trường. Quay xúc xắc ra 1 hoặc 6, hoặc dùng Thẻ Tốt Nghiệp để di chuyển tới Ô Tốt nghiệp! Nhiều người có thể đứng chung.',
  GRADUATION: 'Ô TỐT NGHIỆP: Điểm ra của Trường học. Nhiều người chơi có thể đứng chung tại đây mà không đẩy hay cướp thùng đồ.',
  MOVE_FORWARD_3: 'Tiến thẳng 3 ô tới Ngã ba Đường Nam ngay lập tức khi bước vào ô này!',
  SHOP_BOOM: 'NỔ SHOP: gieo xúc xắc thêm 1 lần để lật bấy nhiêu lá Sao Chổi.',
  LOSE_CRATE: 'Mất 1 thùng đồ đang sở hữu (thùng bị loại khỏi trò chơi).',
  SKILL_RESTORE: 'Khôi phục kỹ năng nhân vật khi bước vào ô này (từ ĐÃ SỬ DỤNG sang SẴN SÀNG).',
  PATH: 'Ô giao lộ trên đường nhựa.',
};

interface RawNodeDef {
  id: string;
  label: string;
  type: NodeType;
  x: number;
  y: number;
  rx: number;
  ry: number;
  ring: 'INNER' | 'MIDDLE' | 'OUTER';
  tint?: string;
  shopId?: string;
}

const RAW_NODES: RawNodeDef[] = [
  // === GÓC DƯỚI TRÁI: START ===
  { id: 'start-0', label: 'START', type: 'START', x: 96, y: 766, rx: 71.5, ry: 57, ring: 'INNER' },

  // === HÀNG TRÊN ===
  { id: 't-0', label: 'Trạm Bus Tây Bắc', type: 'BUS_STOP', x: 192, y: 44, rx: 32.5, ry: 22.5, ring: 'OUTER' },
  { id: 't-1', label: 'Quán Cà Phê Đá', type: 'SHOP', x: 294, y: 42, rx: 32, ry: 21.5, ring: 'OUTER', tint: '#5c4b43', shopId: 'shop_16' },
  { id: 't-2', label: 'Trạm Bus Bắc 1', type: 'BUS_STOP', x: 401, y: 44, rx: 34, ry: 22, ring: 'OUTER' },
  { id: 't-3', label: 'Tiệm Bánh Ngọt', type: 'SHOP', x: 501, y: 42, rx: 31.5, ry: 21.5, ring: 'OUTER', tint: '#6b4c3b', shopId: 'shop_17' },
  { id: 't-4', label: 'Trạm Bus Bắc 2', type: 'BUS_STOP', x: 598, y: 44, rx: 31.5, ry: 22.5, ring: 'OUTER' },
  { id: 't-5', label: 'Đường Cờ Xanh', type: 'SHOP', x: 698, y: 41, rx: 31.5, ry: 22, ring: 'OUTER', tint: '#2563eb', shopId: 'shop_19' },
  { id: 't-6', label: '+1 Thẻ', type: 'CARD_ADD', x: 795, y: 42, rx: 33, ry: 22.5, ring: 'OUTER' },
  { id: 't-7', label: 'Trạm Bus Đông Bắc', type: 'BUS_STOP', x: 893, y: 42, rx: 32, ry: 22.5, ring: 'OUTER' },
  { id: 't-8', label: 'Nổ Shop', type: 'SHOP_BOOM', x: 990, y: 42, rx: 33, ry: 23, ring: 'OUTER' },
  { id: 't-9', label: '+1 Thẻ', type: 'CARD_ADD', x: 1086, y: 43, rx: 32, ry: 22.5, ring: 'OUTER' },

  // === CỘT PHẢI ===
  { id: 'r-1', label: 'Vô trường', type: 'SKIP_TURN', x: 1091, y: 121, rx: 32, ry: 22.5, ring: 'OUTER' },
  { id: 'r-2', label: 'Kho Văn Phòng', type: 'SHOP', x: 1093, y: 203, rx: 31, ry: 22, ring: 'OUTER', tint: '#a7c4b5', shopId: 'shop_20' },
  { id: 'r-3', label: 'Stop 1 lượt', type: 'SKIP_TURN', x: 1099, y: 282, rx: 33.5, ry: 24.5, ring: 'OUTER' },
  { id: 'r-4', label: 'Siêu Thị Vàng', type: 'SHOP', x: 1107, y: 366, rx: 30.5, ry: 23, ring: 'OUTER', tint: '#f59e0b', shopId: 'shop_14' },
  { id: 'r-5', label: '-1 Thẻ', type: 'CARD_DROP', x: 1114, y: 454, rx: 31.5, ry: 24.5, ring: 'OUTER' },
  { id: 'r-6', label: 'Hồi phục KN', type: 'SKILL_RESTORE', x: 1120, y: 540, rx: 33, ry: 26, ring: 'OUTER' },
  { id: 'r-7', label: '-1 Thùng', type: 'LOSE_CRATE', x: 1126, y: 639, rx: 33.5, ry: 27, ring: 'OUTER' },
  { id: 'r-8', label: 'Trạm Bus Đông Nam', type: 'BUS_STOP', x: 1131, y: 773, rx: 36, ry: 29, ring: 'OUTER' },

  // === HÀNG DƯỚI ===
  { id: 'b-8', label: 'Siêu Thị Điện Máy', type: 'SHOP', x: 1013, y: 773, rx: 35, ry: 28, ring: 'OUTER', tint: '#38bdf8', shopId: 'shop_04' },
  { id: 'b-7', label: 'Ngã ba Đường Nam', type: 'PATH', x: 901, y: 773, rx: 33.5, ry: 28, ring: 'OUTER' },
  { id: 'b-6', label: '+1 Thẻ', type: 'CARD_ADD', x: 798, y: 772, rx: 35, ry: 28, ring: 'OUTER' },
  { id: 'b-5', label: 'Vô trường', type: 'SKIP_TURN', x: 705, y: 772, rx: 35, ry: 28.5, ring: 'OUTER' },
  { id: 'b-4', label: 'Đi 3 ô', type: 'MOVE_FORWARD_3', x: 609, y: 772, rx: 35, ry: 28.5, ring: 'OUTER' },
  { id: 'b-3', label: 'Tiệm Sốt Cay', type: 'SHOP', x: 499, y: 773, rx: 34, ry: 27.5, ring: 'OUTER', tint: '#facc15', shopId: 'shop_02' },
  { id: 'b-2', label: 'Nổ Shop', type: 'SHOP_BOOM', x: 371, y: 771, rx: 35.5, ry: 29.5, ring: 'OUTER' },
  { id: 'b-1', label: 'Tiệm Gia Vị', type: 'SHOP', x: 237, y: 771, rx: 35, ry: 28, ring: 'OUTER', tint: '#dc2626', shopId: 'shop_01' },

  // === CỘT TRÁI ===
  { id: 'l-1', label: 'Tiệm Gia Vị', type: 'SHOP', x: 90, y: 635, rx: 33.5, ry: 26, ring: 'OUTER', tint: '#dc2626', shopId: 'shop_01' },
  { id: 'l-2', label: 'Vườn Rau Củ', type: 'SHOP', x: 104, y: 535, rx: 33, ry: 25, ring: 'OUTER', tint: '#3f6212', shopId: 'shop_05' },
  { id: 'l-3', label: 'Hồi phục KN', type: 'SKILL_RESTORE', x: 113, y: 449, rx: 32.5, ry: 24, ring: 'OUTER' },
  { id: 'l-4', label: 'Thủy Cung Cá Voi', type: 'SHOP', x: 121, y: 365, rx: 32, ry: 24, ring: 'OUTER', tint: '#e7c98f', shopId: 'shop_09' },
  { id: 'l-5', label: '+1 Thẻ', type: 'CARD_ADD', x: 142, y: 282, rx: 33.5, ry: 24, ring: 'OUTER' },
  { id: 'l-6', label: 'Tiệm Trà Hồng', type: 'SHOP', x: 153, y: 201, rx: 31, ry: 22.5, ring: 'OUTER', tint: '#f97316', shopId: 'shop_15' },
  { id: 'l-7', label: 'Quán Cà Phê Đá', type: 'SHOP', x: 170, y: 120, rx: 31, ry: 22, ring: 'OUTER', tint: '#5c4b43', shopId: 'shop_16' },

  // === TRỤC DỌC A ===
  { id: 'a-1', label: '+1 Thẻ', type: 'CARD_ADD', x: 404, y: 124, rx: 32, ry: 22.5, ring: 'MIDDLE' },
  { id: 'a-2', label: 'Tiệm Trà Hồng', type: 'SHOP', x: 399, y: 202, rx: 29.5, ry: 22, ring: 'MIDDLE', tint: '#f97316', shopId: 'shop_15' },
  { id: 'a-3', label: 'Vô trường', type: 'SKIP_TURN', x: 398, y: 283, rx: 32.5, ry: 24.5, ring: 'MIDDLE' },
  { id: 'a-4', label: 'Thủy Cung Cá Voi', type: 'SHOP', x: 397, y: 366, rx: 31, ry: 23.5, ring: 'MIDDLE', tint: '#e7c98f', shopId: 'shop_09' },
  { id: 'a-5', label: 'Công Viên Kem', type: 'SHOP', x: 392, y: 451, rx: 29.5, ry: 24, ring: 'MIDDLE', tint: '#fef08a', shopId: 'shop_10' },
  { id: 'a-6', label: 'Vườn Rau Củ', type: 'SHOP', x: 391, y: 537, rx: 31, ry: 24.5, ring: 'MIDDLE', tint: '#3f6212', shopId: 'shop_05' },
  { id: 'a-7', label: '+1 Thẻ', type: 'CARD_ADD', x: 376, y: 639, rx: 33.5, ry: 27, ring: 'MIDDLE' },

  // === TRỤC DỌC B ===
  { id: 'm-1', label: 'Tiệm Bánh Ngọt', type: 'SHOP', x: 603, y: 121, rx: 29.5, ry: 21.5, ring: 'MIDDLE', tint: '#6b4c3b', shopId: 'shop_17' },
  { id: 'm-2', label: 'Tiệm Mỹ Phẩm', type: 'SHOP', x: 600, y: 208, rx: 28, ry: 21.5, ring: 'MIDDLE', tint: '#e7e2c3', shopId: 'shop_11' },
  { id: 'm-3', label: 'Tiệm Sách & Quà', type: 'SHOP', x: 598, y: 284, rx: 31.5, ry: 23.5, ring: 'MIDDLE', tint: '#fb923c', shopId: 'shop_12' },
  { id: 'm-4', label: 'Vô trường', type: 'SKIP_TURN', x: 600, y: 372, rx: 29.5, ry: 22.5, ring: 'MIDDLE' },
  { id: 'm-5', label: 'Công Viên Kem', type: 'SHOP', x: 606, y: 452, rx: 29.5, ry: 22.5, ring: 'MIDDLE', tint: '#fef08a', shopId: 'shop_10' },
  { id: 'm-6', label: 'Tiệm Nước & Hồ', type: 'SHOP', x: 608, y: 538, rx: 31, ry: 24, ring: 'MIDDLE', tint: '#0ea5e9', shopId: 'shop_06' },
  { id: 'm-7', label: 'Hồi phục KN', type: 'SKILL_RESTORE', x: 610, y: 640, rx: 34.5, ry: 27, ring: 'MIDDLE' },

  // === TRỤC GIỮA: TRƯỜNG HỌC & Ô TỐT NGHIỆP ===
  { id: 'school-0', label: 'Trường học', type: 'SCHOOL', x: 699, y: 372, rx: 34, ry: 25, ring: 'MIDDLE', tint: '#22c55e' },
  { id: 'm-mid-g', label: 'Ô Tốt nghiệp', type: 'GRADUATION', x: 698, y: 286, rx: 33, ry: 25, ring: 'MIDDLE', tint: '#16a34a' },

  // === TRỤC DỌC C ===
  { id: 'c-1', label: 'Tiệm Băng Kính', type: 'SHOP', x: 874, y: 121, rx: 30.5, ry: 21.5, ring: 'MIDDLE', tint: '#f472b6', shopId: 'shop_19' },
  { id: 'c-2', label: 'Xưởng Giấy Cuộn', type: 'SHOP', x: 877, y: 202, rx: 31, ry: 21, ring: 'MIDDLE', tint: '#38bdf8', shopId: 'shop_18' },
  { id: 'c-3', label: 'Hồi phục KN', type: 'SKILL_RESTORE', x: 878, y: 281, rx: 33.5, ry: 24.5, ring: 'MIDDLE' },
  { id: 'c-4', label: 'Động Pha Lê', type: 'SHOP', x: 882, y: 366, rx: 32, ry: 23.5, ring: 'MIDDLE', tint: '#6b4c3b', shopId: 'shop_13' },
  { id: 'c-5', label: 'Tiệm Gà Rán', type: 'SHOP', x: 885, y: 450, rx: 31, ry: 23.5, ring: 'MIDDLE', tint: '#84cc16', shopId: 'shop_08' },
  { id: 'c-6', label: 'Nhà Máy Bánh', type: 'SHOP', x: 897, y: 540, rx: 31.5, ry: 25, ring: 'MIDDLE', tint: '#4338ca', shopId: 'shop_07' },
  { id: 'c-7', label: 'Sắc Màu & Bút', type: 'SHOP', x: 891, y: 645, rx: 31, ry: 26, ring: 'MIDDLE', tint: '#6ee7b7', shopId: 'shop_03' },
];

export const NODE_ELLIPSE_MAP: Record<string, { rx: number; ry: number }> = RAW_NODES.reduce((acc, n) => {
  acc[n.id] = { rx: n.rx, ry: n.ry };
  return acc;
}, {} as Record<string, { rx: number; ry: number }>);

export const NODE_TINT_MAP: Record<string, string> = RAW_NODES.reduce((acc, n) => {
  if (n.tint) acc[n.id] = n.tint;
  return acc;
}, {} as Record<string, string>);

export const BOARD_NODES: BoardNode[] = RAW_NODES.map((n) => ({
  id: n.id,
  label: n.label,
  type: n.type,
  x: n.x,
  y: n.y,
  ring: n.ring,
  shopId: n.shopId,
  shopTheme: n.shopId ? SHOP_BLUEPRINT_MAP[n.shopId]?.theme : undefined,
  description: TYPE_DESCRIPTIONS[n.type],
}));

// MỌI cạnh đều thẳng tuyệt đối theo chiều ngang hoặc chiều dọc (vuông góc 90°)
const RAW_EDGES: [string, string, 'RING' | 'SPOKE'][] = [
  // Hàng dưới (Y_B)
  ['start-0', 'b-1', 'RING'],
  ['b-1', 'b-2', 'RING'],
  ['b-2', 'b-3', 'RING'],
  ['b-3', 'b-4', 'RING'],
  ['b-4', 'b-5', 'RING'],
  ['b-5', 'b-6', 'RING'],
  ['b-6', 'b-7', 'RING'],
  ['b-7', 'b-8', 'RING'],
  ['b-8', 'r-8', 'RING'],

  // Cột phải (X_R)
  ['r-8', 'r-7', 'RING'],
  ['r-7', 'r-6', 'RING'],
  ['r-6', 'r-5', 'RING'],
  ['r-5', 'r-4', 'RING'],
  ['r-4', 'r-3', 'RING'],
  ['r-3', 'r-2', 'RING'],
  ['r-2', 'r-1', 'RING'],
  ['r-1', 't-9', 'RING'],

  // Hàng trên (Y_T)
  ['t-9', 't-8', 'RING'],
  ['t-8', 't-7', 'RING'],
  ['t-7', 't-6', 'RING'],
  ['t-6', 't-5', 'RING'],
  ['t-5', 't-4', 'RING'],
  ['t-4', 't-3', 'RING'],
  ['t-3', 't-2', 'RING'],
  ['t-2', 't-1', 'RING'],
  ['t-1', 't-0', 'RING'],

  // Cột trái (X_L)
  ['t-0', 'l-7', 'RING'],
  ['l-7', 'l-6', 'RING'],
  ['l-6', 'l-5', 'RING'],
  ['l-5', 'l-4', 'RING'],
  ['l-4', 'l-3', 'RING'],
  ['l-3', 'l-2', 'RING'],
  ['l-2', 'l-1', 'RING'],
  ['l-1', 'start-0', 'RING'],

  // Trục dọc A (X_A)
  ['t-2', 'a-1', 'SPOKE'],
  ['a-1', 'a-2', 'SPOKE'],
  ['a-2', 'a-3', 'SPOKE'],
  ['a-3', 'a-4', 'SPOKE'],
  ['a-4', 'a-5', 'SPOKE'],
  ['a-5', 'a-6', 'SPOKE'],
  ['a-6', 'a-7', 'SPOKE'],
  ['a-7', 'b-2', 'SPOKE'],

  // Trục dọc B (X_B)
  ['t-4', 'm-1', 'SPOKE'],
  ['m-1', 'm-2', 'SPOKE'],
  ['m-2', 'm-3', 'SPOKE'],
  ['m-3', 'm-4', 'SPOKE'],
  ['m-4', 'm-5', 'SPOKE'],
  ['m-5', 'm-6', 'SPOKE'],
  ['m-6', 'm-7', 'SPOKE'],
  ['m-7', 'b-4', 'SPOKE'],

  // Trục dọc C (X_C)
  ['t-7', 'c-1', 'SPOKE'],
  ['c-1', 'c-2', 'SPOKE'],
  ['c-2', 'c-3', 'SPOKE'],
  ['c-3', 'c-4', 'SPOKE'],
  ['c-4', 'c-5', 'SPOKE'],
  ['c-5', 'c-6', 'SPOKE'],
  ['c-6', 'c-7', 'SPOKE'],
  ['c-7', 'b-7', 'SPOKE'],

  // Chỉ giữ đường nối thật trên bản đồ, cầu Đường Cờ Xanh ↔ Tiệm Băng Kính và các Shop 2 cửa cùng 1 tòa nhà.
  // Đã bỏ toàn bộ nối tắt giữa các công trình không liên quan (c-2↔r-2, c-4↔r-4, school-0↔c-4) và lối vào/ra Trường học (dịch chuyển bằng hiệu ứng).
  ['t-5', 'c-1', 'SPOKE'],       // Đường Cờ Xanh ↔ Tiệm Băng Kính
  ['l-6', 'a-2', 'SPOKE'],       // Y2: Trà Hồng (2 cửa lấy rương)
  ['m-3', 'm-mid-g', 'SPOKE'],   // Y3: Ngã tư Giữa (Sách & Quà) ↔ Ô Tốt nghiệp
  ['m-mid-g', 'c-3', 'SPOKE'],   // Y3: Ô Tốt nghiệp ↔ Hồi phục KN
  ['l-4', 'a-4', 'SPOKE'],       // Y4: Cá Voi (2 cửa lấy rương)
  ['a-5', 'm-5', 'SPOKE'],       // Y5: Công Viên (2 cửa lấy rương)
  ['l-2', 'a-6', 'SPOKE'],       // Y6: Rau Củ (2 cửa lấy rương)
];

export const BOARD_EDGES: BoardEdge[] = RAW_EDGES.map(([from, to, kind]) => ({ from, to, kind }));

export const BOARD_NODE_MAP: Record<string, BoardNode> = BOARD_NODES.reduce((acc, n) => {
  acc[n.id] = n;
  return acc;
}, {} as Record<string, BoardNode>);

// Bảng kề hai chiều
export const ADJACENCY_MAP: Record<string, string[]> = BOARD_NODES.reduce((acc, n) => {
  acc[n.id] = [];
  return acc;
}, {} as Record<string, string[]>);

for (const edge of BOARD_EDGES) {
  if (ADJACENCY_MAP[edge.from] && !ADJACENCY_MAP[edge.from].includes(edge.to)) {
    ADJACENCY_MAP[edge.from].push(edge.to);
  }
  if (ADJACENCY_MAP[edge.to] && !ADJACENCY_MAP[edge.to].includes(edge.from)) {
    ADJACENCY_MAP[edge.to].push(edge.from);
  }
}

export const START_NODE_IDS = ['start-0'];
export const BUS_STOP_NODE_IDS = BOARD_NODES.filter((n) => n.type === 'BUS_STOP').map((n) => n.id);

export const MIN_TOTAL_CRATES = 19;
export const DEFAULT_TOTAL_CRATES = 32;
export const MAX_CUSTOM_CRATES = 65;

export function clampTotalCrates(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_TOTAL_CRATES;
  const rounded = Math.round(value);
  return Math.max(MIN_TOTAL_CRATES, Math.min(MAX_CUSTOM_CRATES, rounded));
}

export function createInitialShops(targetTotal?: number): ShopState[] {
  // Siêu Thị Vàng (shop_14) never holds crates directly — players landing there pick 1 crate from any other stocked shop.
  const NO_CRATE_SHOP_ID = 'shop_14';
  const eligibleIndices = SHOP_BLUEPRINTS.map((bp, idx) => ({ bp, idx }))
    .filter(({ bp }) => bp.id !== NO_CRATE_SHOP_ID)
    .map(({ idx }) => idx);
  const counts = SHOP_BLUEPRINTS.map((bp) => (bp.id === NO_CRATE_SHOP_ID ? 0 : bp.initialCrates));
  const defaultSum = counts.reduce((sum, n) => sum + n, 0);
  const target = clampTotalCrates(targetTotal);

  if (target !== defaultSum) {
    const priorityIndices = eligibleIndices
      .slice()
      .sort((a, b) => SHOP_BLUEPRINTS[b].initialCrates - SHOP_BLUEPRINTS[a].initialCrates || a - b);

    if (target < eligibleIndices.length) {
      for (const idx of eligibleIndices) counts[idx] = 0;
      for (let i = 0; i < target; i++) {
        counts[priorityIndices[i]] = 1;
      }
    } else {
      // Guarantee every eligible shop starts with at least 1 crate, then layer up evenly (cap 2 → 3 → 4)
      for (const idx of eligibleIndices) counts[idx] = 1;
      let remaining = target - eligibleIndices.length;

      const caps = [2, 3, 4];
      for (const cap of caps) {
        if (remaining <= 0) break;
        const tierGroups = [
          priorityIndices.filter((i) => SHOP_BLUEPRINTS[i].initialCrates >= 3),
          priorityIndices.filter((i) => SHOP_BLUEPRINTS[i].initialCrates >= 2),
          priorityIndices,
        ];
        for (const group of tierGroups) {
          for (const idx of group) {
            if (remaining <= 0) break;
            if (counts[idx] < cap) {
              counts[idx] += 1;
              remaining -= 1;
            }
          }
          if (remaining <= 0) break;
        }
      }
    }
  }

  return SHOP_BLUEPRINTS.map((bp, idx) => ({
    id: bp.id,
    name: bp.name,
    nodeId: bp.nodeId,
    initialCrates: counts[idx],
    crates: counts[idx],
    destroyed: false,
    protectedOnce: false,
    accentColor: bp.accentColor,
    category: bp.category,
  }));
}

export const TILE_META: Record<
  NodeType,
  { title: string; badge: string; bg: string; border: string; text: string }
> = {
  START: {
    title: 'Xuất phát',
    badge: 'START',
    bg: '#1c1f24',
    border: '#ffffff',
    text: '#ffffff',
  },
  SHOP: {
    title: 'Shop tiếp tế',
    badge: 'SHOP',
    bg: '#FFF7ED',
    border: '#EA580C',
    text: '#7C2D12',
  },
  BUS_STOP: {
    title: 'Trạm xe buýt',
    badge: 'BUS',
    bg: '#23262d',
    border: '#ffffff',
    text: '#fb923c',
  },
  CARD_ADD: {
    title: 'Thêm trang bị',
    badge: '+1',
    bg: '#16a34a',
    border: '#ffffff',
    text: '#ffffff',
  },
  CARD_DROP: {
    title: 'Bớt trang bị',
    badge: '-1',
    bg: '#e11d48',
    border: '#ffffff',
    text: '#ffffff',
  },
  SKIP_TURN: {
    title: 'Vô trường / Dừng lượt',
    badge: 'DỪNG',
    bg: '#b91c1c',
    border: '#ffffff',
    text: '#ffffff',
  },
  SCHOOL: {
    title: 'Trường học',
    badge: 'TRƯỜNG',
    bg: '#dcfce7',
    border: '#dc2626',
    text: '#14532d',
  },
  GRADUATION: {
    title: 'Ô Tốt nghiệp',
    badge: 'TỐT NGHIỆP',
    bg: '#16a34a',
    border: '#fef08a',
    text: '#ffffff',
  },
  MOVE_FORWARD_3: {
    title: 'Đi 3 ô',
    badge: 'ĐI 3 Ô',
    bg: '#dc2626',
    border: '#ffffff',
    text: '#ffffff',
  },
  SHOP_BOOM: {
    title: 'Nổ Shop',
    badge: 'NỔ SHOP',
    bg: '#b91c1c',
    border: '#ffffff',
    text: '#ffffff',
  },
  LOSE_CRATE: {
    title: 'Mất thùng đồ',
    badge: '-1',
    bg: '#78350f',
    border: '#ffffff',
    text: '#ffffff',
  },
  SKILL_RESTORE: {
    title: 'Khôi phục kỹ năng',
    badge: 'HỒI KN',
    bg: '#f8fafc',
    border: '#16a34a',
    text: '#14532d',
  },
  PATH: {
    title: 'Đường phố',
    badge: '·',
    bg: '#262930',
    border: '#ffffff',
    text: '#e2e8f0',
  },
};
