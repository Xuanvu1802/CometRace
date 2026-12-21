import { CometCard } from '../types/game';
import { createInitialShops } from './boardMap';
import { shuffleArray } from './equipmentCards';

const FLAVORS = [
  'Đuôi sao chổi quét ngang mái hiên lung linh!',
  'Một quả thiên thạch vàng rực lao thẳng xuống quầy hàng!',
  'Cảnh báo đỏ trên toàn hành tinh cầu vồng!',
  'Chủ tiệm vội vàng chạy thoát khi tia lửa bùng sáng!',
  'Ánh sáng rực trời biến khu mua sắm thành hố thiên thạch!',
];

/**
 * Bộ bài Sao Chổi gồm đúng 19 lá, mỗi lá tương ứng 1 Shop trên bản đồ (không gồm ô đặc biệt Siêu Thị Vàng).
 */
export function createCometDeck(): CometCard[] {
  const shops = createInitialShops();
  const cards: CometCard[] = shops.map((shop, idx) => ({
    id: `comet_${idx + 1}_${shop.id}`,
    shopId: shop.id,
    shopName: shop.name,
    headline: `Sao Chổi nhắm trúng ${shop.name}!`,
    flavor: FLAVORS[idx % FLAVORS.length],
  }));
  return shuffleArray(cards);
}
