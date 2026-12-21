import { createEquipmentDeck } from '../data/equipmentCards';
import { createInitialGameState } from './engine';
import { EquipmentCardDef, GameSettings, GameState, SetupPlayerDraft } from '../types/game';

export type TutorialStepKey =
  | 'DRAW'
  | 'PLAY_CARD'
  | 'USE_SKILL'
  | 'ROLL_MOVE'
  | 'PUSH_AND_MALL'
  | 'COMET_END';

export interface TutorialStepDef {
  key: TutorialStepKey;
  title: string;
  body: string;
  actionHint: string;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    key: 'DRAW',
    title: 'Mục tiêu & Rút bài đầu lượt',
    body: 'Thu thập nhiều thùng đồ từ 19 Shop nhất trước khi Sao Chổi phá hủy hết. Mọi hành động đều mở sau khi rút bài.',
    actionHint: 'Nhấn nút Rút bài ở thanh dưới hoặc chồng bài.',
  },
  {
    key: 'PLAY_CARD',
    title: 'Dùng thẻ trang bị & thông báo thẻ',
    body: 'Thẻ Đỏ dùng trong lượt, thẻ Xanh dùng phòng thủ. Mỗi khi ai dùng thẻ, thông báo sẽ hiện rõ ở đầu bản đồ.',
    actionHint: 'Chọn 1 thẻ trên tay (ví dụ "Trà Lạc Quan" hoặc "Giày Trượt Patin") rồi xác nhận dùng.',
  },
  {
    key: 'USE_SKILL',
    title: 'Kỹ năng cung hoàng đạo',
    body: 'Mỗi nhân vật có 1 kỹ năng riêng (dùng 1 lần cho tới khi đi qua ô hồi phục).',
    actionHint: 'Nhấn nút Kỹ năng nhân vật, chọn 1 Shop đồ ăn đang sáng trên bản đồ để lấy thùng ngay.',
  },
  {
    key: 'ROLL_MOVE',
    title: 'Gieo xúc xắc & vào Shop nhận thùng',
    body: 'Gieo xúc xắc xong, các ô hợp lệ sẽ phát sáng trên bản đồ. Đi vào Shop còn hàng sẽ tự động nhận 1 thùng đồ!',
    actionHint: 'Gieo xúc xắc rồi bấm chọn ô đích màu sáng trên bản đồ.',
  },
  {
    key: 'PUSH_AND_MALL',
    title: 'Đẩy đối thủ & Siêu Thị Vàng',
    body: 'Dừng đúng ô có đối thủ sẽ đẩy họ theo hướng bạn chọn và cướp 1 thùng của người cuối dây chuyền. Đứng ở ô Siêu Thị Vàng được lấy 1 thùng từ bất kỳ Shop nào.',
    actionHint: 'Xem nhanh trên bản đồ rồi nhấn Tiếp tục.',
  },
  {
    key: 'COMET_END',
    title: 'Sự kiện Sao Chổi & kết thúc lượt',
    body: 'Sau khi người cuối cùng trong vòng kết thúc lượt, thiên thạch Sao Chổi sẽ tự động rơi xuống phá hủy 1 Shop.',
    actionHint: 'Nhấn "Thử thả Sao Chổi" hoặc Kết thúc lượt để xem hiệu ứng thiên thạch!',
  },
];

function takeCardByEffect(
  deck: EquipmentCardDef[],
  effect: EquipmentCardDef['effect'],
  value?: number
): EquipmentCardDef | null {
  const idx = deck.findIndex(
    (c) => c.effect === effect && (value === undefined || c.value === value)
  );
  if (idx === -1) return null;
  const [picked] = deck.splice(idx, 1);
  return picked;
}

/**
 * Tạo ván chơi hướng dẫn nhanh hoàn toàn cục bộ (không lưu localStorage, không gửi Firestore).
 */
export function createTutorialGameState(settings: GameSettings): GameState {
  const drafts: SetupPlayerDraft[] = [
    {
      id: 'tut_player',
      name: 'Bạn',
      zodiacId: 'cu_giai_nu',
      pawnColor: '#06B6D4',
      isBot: false,
      botDifficulty: 'EASY',
    },
    {
      id: 'tut_bot',
      name: 'Bot Hướng Dẫn',
      zodiacId: 'kim_nguu_nu',
      pawnColor: '#F59E0B',
      isBot: true,
      botDifficulty: 'EASY',
    },
  ];

  const base = createInitialGameState(drafts, {
    ...settings,
    totalCrates: 32,
  });

  // Đảm bảo deck sạch để rút thẻ dễ dùng trong trận hướng dẫn
  const deck = createEquipmentDeck();
  const handCards: EquipmentCardDef[] = [];
  const tea = takeCardByEffect(deck, 'TEA_TILE_IMMUNITY');
  const patin = takeCardByEffect(deck, 'PATIN_BOOST_2');
  const setTwo = takeCardByEffect(deck, 'SET_DICE_VALUE', 2);
  if (tea) handCards.push(tea);
  if (patin) handCards.push(patin);
  if (setTwo) handCards.push(setTwo);

  // Đảm bảo Shop gần vị trí xuất phát luôn có hàng để người chơi dễ trải nghiệm
  const shops = base.shops.map((s) =>
    s.id === 'shop_01' || s.id === 'shop_02' || s.id === 'shop_16'
      ? { ...s, crates: Math.max(s.crates, 2), destroyed: false }
      : s
  );

  // Xếp lá Sao Chổi đánh vào một Shop dễ nhìn trên bản đồ (shop_02)
  const targetCometIdx = base.cometDeck.findIndex((c) => c.shopId === 'shop_02');
  const cometDeck = [...base.cometDeck];
  if (targetCometIdx > 0) {
    const [picked] = cometDeck.splice(targetCometIdx, 1);
    cometDeck.unshift(picked);
  }

  return {
    ...base,
    shops,
    cometDeck,
    equipmentDeck: deck,
    currentPlayerIndex: 0,
    cometHolderIndex: 1,
    phase: 'DRAW',
    turnDeadlineMs: undefined,
    players: base.players.map((p, idx) =>
      idx === 0
        ? {
            ...p,
            nodeId: 'start-0',
            inSchool: false,
            hand: handCards,
            skillUsed: false,
            hasDrawnThisTurn: false,
            hasRolledThisTurn: false,
            crates: 0,
            forcedDiceNext: 1,
          }
        : {
            ...p,
            nodeId: 'b-2',
            inSchool: false,
            crates: 1,
          }
    ),
    logs: [
      {
        id: 'tut_init',
        round: 1,
        text: 'Chào mừng đến trận hướng dẫn nhanh! Hãy làm theo từng bước ở khung hướng dẫn.',
        tone: 'INFO',
        timestamp: new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      },
    ],
  };
}
