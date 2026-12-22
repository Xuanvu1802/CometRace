export type ScreenMode = 'MENU' | 'SETUP' | 'MULTIPLAYER_LOBBY' | 'PLAYING';

export type NodeType =
  | 'START'
  | 'SHOP'
  | 'BUS_STOP'
  | 'CARD_ADD'
  | 'CARD_DROP'
  | 'SKIP_TURN'
  | 'MOVE_FORWARD_3'
  | 'SHOP_BOOM'
  | 'LOSE_CRATE'
  | 'SKILL_RESTORE'
  | 'SCHOOL'
  | 'GRADUATION'
  | 'PATH';

export interface BoardNode {
  id: string;
  label: string;
  type: NodeType;
  x: number; // Logical 0..1000 coordinate
  y: number; // Logical 0..1000 coordinate
  ring: 'INNER' | 'MIDDLE' | 'OUTER';
  shopId?: string;
  shopTheme?: string;
  description?: string;
}

export interface BoardEdge {
  from: string;
  to: string;
  kind?: 'RING' | 'SPOKE';
}

export type BaseZodiacSign =
  | 'bach_duong'
  | 'kim_nguu'
  | 'song_tu'
  | 'cu_giai'
  | 'su_tu'
  | 'xu_nu'
  | 'thien_binh'
  | 'thien_yet'
  | 'nhan_ma'
  | 'ma_ket'
  | 'bao_binh'
  | 'song_ngu';

export type CharacterGender = 'MALE' | 'FEMALE';

export type SkillTiming = 'OWN_TURN' | 'ANYTIME';

export type ZodiacId =
  | 'bach_duong_nam'
  | 'bach_duong_nu'
  | 'kim_nguu_nam'
  | 'kim_nguu_nu'
  | 'song_tu_nam'
  | 'song_tu_nu'
  | 'cu_giai_nu'
  | 'cu_giai_nam'
  | 'su_tu_nam'
  | 'su_tu_nu'
  | 'xu_nu_nu'
  | 'xu_nu_nam'
  | 'thien_binh_nu'
  | 'thien_binh_nam'
  | 'thien_yet_nu'
  | 'thien_yet_nam'
  | 'nhan_ma_nam'
  | 'nhan_ma_nu'
  | 'ma_ket_nu'
  | 'ma_ket_nam'
  | 'bao_binh_nam'
  | 'bao_binh_nu'
  | 'song_ngu_nam'
  | 'song_ngu_nu';

export type SkillEffectType =
  | 'RAM_DISCARD_PUSH_2'
  | 'PULL_TO_BUS'
  | 'RECOVER_2_DISCARD'
  | 'TRADE_1_FOR_2'
  | 'HELP_REROLL_MOVE'
  | 'COPY_LAST_USED_CARD'
  | 'GRAB_FOOD_SHOP_CRATE'
  | 'PERFECT_DICE'
  | 'IMMUNE_EQUIP_CARD'
  | 'INTERCEPT_SHOP_COLLECT'
  | 'BAN_CARDS_TURN'
  | 'CANCEL_OPPONENT_SKILL'
  | 'SUMMON_NEXT_OR_SCHOOL'
  | 'STEAL_RANDOM_CARD'
  | 'DESTROY_OPPONENT_CRATE'
  | 'OTHERS_DISCARD_1'
  | 'EXTRA_ROLL_MOVE'
  | 'TELEPORT_STOCKED_SHOP'
  | 'GRADUATE_TO_BUS'
  | 'FORCE_DIRECTION'
  | 'TILE_IMMUNITY'
  | 'REVERSE_OPPONENT_DICE'
  | 'SLEEP_PLAYER'
  | 'SHARE_REMAINING_CRATES';

export interface ZodiacCharacter {
  id: ZodiacId;
  baseSign: BaseZodiacSign;
  gender: CharacterGender;
  name: string;
  englishName: string;
  element: 'Lửa' | 'Đất' | 'Khí' | 'Nước';
  color: string;
  accentColor: string;
  symbol: string;
  skillName: string;
  skillTiming: SkillTiming;
  skillDescription: string;
  skillNote?: string;
  skillEffect: SkillEffectType;
  isEditableSample: boolean;
}

export type CardColorType = 'RED' | 'BLUE';

export type EquipmentCategory = 'DEFENSE' | 'ATTACK' | 'SUPPORT';

export type CardEffectType =
  | 'TEA_TILE_IMMUNITY'
  | 'CANCEL_LAST_CARD'
  | 'REFLECT_ATTACK_CARD'
  | 'BUS_TICKET'
  | 'REVEAL_TOP_DECK_CARD'
  | 'TRIPWIRE_DESTROY_CARD'
  | 'STEAL_OPPONENT_CARD'
  | 'SWAP_ANY_TWO_PLAYERS'
  | 'FOLLOW_PLAYER'
  | 'STOMACH_SKIP_TURN'
  | 'LIBRA_PERFUME_SUMMON'
  | 'ROADBLOCK_FORCE_DIR'
  | 'HITCHHIKE_SHARE_CRATE'
  | 'ALL_TO_SCHOOL'
  | 'PULL_FRIEND_TO_SCHOOL'
  | 'STOP_MOVE_TURN'
  | 'BLACKOUT_NO_COLLECT'
  | 'SNATCH_CRATE'
  | 'SET_DICE_VALUE'
  | 'DRAW_1_CARD'
  | 'ALL_DRAW_1_CARD'
  | 'A_PLUS_GRADUATE'
  | 'FLIGHT_TO_SHOP'
  | 'ONLINE_BUY_CRATE'
  | 'PERFECT_DICE_CARD'
  | 'PATIN_BOOST_2';

export interface EquipmentCardDef {
  id: string;
  templateId: string;
  name: string;
  type: CardColorType;
  category?: EquipmentCategory;
  iconKey: string;
  artKey?: string;
  description: string;
  note?: string;
  specialReq?: string;
  condition: string;
  timing: string;
  effect: CardEffectType;
  value?: number;
}

export interface ShopState {
  id: string;
  name: string;
  nodeId: string;
  initialCrates: number;
  crates: number;
  destroyed: boolean;
  protectedOnce: boolean;
  accentColor: string;
  category: string;
}

export interface CometCard {
  id: string;
  shopId: string;
  shopName: string;
  headline: string;
  flavor: string;
}

export type BotDifficulty = 'EASY' | 'NORMAL' | 'HARD';

export interface PlayerState {
  id: string;
  name: string;
  zodiacId: ZodiacId;
  pawnColor: string;
  nodeId: string;
  crates: number;
  hand: EquipmentCardDef[];
  skillUsed: boolean;
  skipNextTurn: boolean;
  inSchool?: boolean;
  shieldComet: boolean;
  shieldPush: boolean;
  shieldLoseCrate: boolean;
  bonusDiceNext: number;
  extraCollectAvailable: boolean;
  hasDrawnThisTurn: boolean;
  hasRolledThisTurn: boolean;
  hasMovedThisTurn: boolean;
  eliminatedInTiebreaker: boolean;
  shieldEquipmentCard?: boolean;
  interceptCollectArmed?: boolean;
  shareCratesArmed?: boolean;
  cardsBannedTurns?: number;
  tileImmuneTurns?: number;
  reverseDiceNext?: boolean;
  sleepTurns?: number;
  forcedDiceNext?: number | null;
  directionForcedById?: string | null;
  cancelNextCardArmed?: boolean;
  reflectAttackArmed?: boolean;
  hitchhikeArmed?: boolean;
  noCollectTurns?: number;
  fullSkipTurns?: number;
  isBot?: boolean;
  botDifficulty?: BotDifficulty;
  uid?: string;
  stats: {
    cratesCollected: number;
    cratesStolen: number;
    cratesLost: number;
    pushesPerformed: number;
    cardsPlayed: number;
  };
}

export type TurnPhase =
  | 'DRAW'
  | 'ROLL'
  | 'MOVE'
  | 'RESOLVE_TILE'
  | 'ACTION'
  | 'COMET_PHASE'
  | 'TIEBREAKER_INTRO'
  | 'GAME_OVER';

export interface PendingSelection {
  kind:
    | 'BUS_STOP'
    | 'BUS_STOP_FOR_PLAYER'
    | 'DISCARD_EXCESS'
    | 'DISCARD_ONE'
    | 'CHOOSE_DICE_VALUE'
    | 'TARGET_PLAYER_SWAP'
    | 'TARGET_PLAYER_STEAL'
    | 'TARGET_PLAYER_SKIP'
    | 'TARGET_PLAYER_PUSH'
    | 'TARGET_PLAYER_RAM_DISCARD'
    | 'TARGET_DIRECTION_PUSH_2'
    | 'TARGET_KICK_DIRECTION'
    | 'TARGET_PLAYER_PULL_TO_BUS'
    | 'TARGET_PLAYER_TRADE_1_FOR_2'
    | 'TARGET_PLAYER_HELP_ROLL'
    | 'TARGET_PLAYER_BAN_CARDS'
    | 'TARGET_PLAYER_CANCEL_SKILL'
    | 'TARGET_PLAYER_SUMMON'
    | 'TARGET_PLAYER_STEAL_CARD'
    | 'TARGET_PLAYER_DESTROY_CRATE'
    | 'TARGET_PLAYER_GRADUATE_BUS'
    | 'TARGET_PLAYER_FORCE_DIRECTION'
    | 'TARGET_PLAYER_TILE_IMMUNE'
    | 'TARGET_PLAYER_REVERSE_DICE'
    | 'TARGET_PLAYER_SLEEP'
    | 'TARGET_PLAYER_TRIPWIRE'
    | 'TARGET_PLAYER_STOMACH_SKIP'
    | 'TARGET_PLAYER_FOLLOW'
    | 'TARGET_PLAYER_SCHOOL_BUDDY'
    | 'TARGET_PLAYER_BLACKOUT'
    | 'TARGET_PLAYER_SNATCH_CRATE'
    | 'TARGET_PLAYER_GRADUATE_ONLY'
    | 'TARGET_PLAYER_SWAP_FIRST'
    | 'TARGET_PLAYER_SWAP_SECOND'
    | 'TARGET_SHOP_GRAB'
    | 'TARGET_SHOP_PROTECT'
    | 'TARGET_SHOP_RESTORE'
    | 'TARGET_SHOP_TELEPORT'
    | 'TARGET_SHOP_TIEBREAKER';
  title: string;
  subtitle: string;
  sourceCardId?: string;
  sourceSkill?: boolean;
  pendingTargetPlayerId?: string;
  pendingTileNodeId?: string;
  pendingFromNodeId?: string;
  validDiceValues?: number[];
  validPlayerIds?: string[];
  validNodeIds?: string[];
  validShopIds?: string[];
  requiredCount?: number;
}

export interface PendingReaction {
  id: string;
  type: 'PUSH_STEAL' | 'COMET_PLAYER_HIT' | 'LOSE_CRATE_TILE';
  defenderPlayerId: string;
  attackerPlayerId?: string;
  title: string;
  description: string;
  matchingCardIds: string[];
  contextShopId?: string;
  pushedChainIds?: string[];
}

export interface ActiveCometReveal {
  card: CometCard;
  shopId: string;
  shopName: string;
  nodeId: string;
  cratesDestroyed: number;
  affectedPlayers: { playerId: string; name: string; lostCrate: boolean; blocked: boolean }[];
  wasProtectedByCard: boolean;
  remainingQueueCount: number;
}

export interface FloatingNotice {
  id: string;
  nodeId?: string;
  text: string;
  tone: 'GOLD' | 'RED' | 'BLUE' | 'MINT' | 'PURPLE';
}

export interface CardTileAlert {
  id: string;
  kind: 'ADD' | 'DROP' | 'IMMUNE' | 'EMPTY';
  playerName: string;
  cardName?: string;
  cardType?: CardColorType;
}

export interface TargetActionAlert {
  id: string;
  text: string;
  tone: 'RED' | 'PURPLE' | 'BLUE' | 'GOLD';
  title?: string;
  badgeText?: string;
  typeLabel?: string;
  artKey?: string;
  category?: EquipmentCategory;
  value?: number;
  zodiacSymbol?: string;
  zodiacColor?: string;
}

export interface AutoCollectEvent {
  id: string;
  playerId: string;
  playerName: string;
  shopId: string;
  shopName: string;
  nodeId: string;
  amount: number;
}

export interface SkillRestoreEvent {
  id: string;
  playerId: string;
  playerName: string;
  nodeId?: string;
  source: 'TILE' | 'CARD';
}

export interface CometStrikeEvent {
  id: string;
  shopId: string;
  shopName: string;
  nodeId: string;
  timestamp: number;
}

export interface DiceRollEvent {
  id: string;
  playerId: string;
  playerUid?: string;
  value: number;
}

export interface DrawCardEvent {
  id: string;
  playerId: string;
  playerUid?: string;
  playerName: string;
  cardName: string;
  cardType: CardColorType;
  source: 'TURN' | 'TILE';
}

export interface CrateLossEvent {
  id: string;
  playerId: string;
  playerName: string;
  nodeId: string;
  amount: number;
}

export type CardTargetCategory = 'SELF' | 'OPPONENT' | 'SHOP' | 'BUS_STOP';

export type CardPlayWorkflowStatus =
  | 'IDLE'
  | 'DRAGGING'
  | 'SELECTING_TARGET'
  | 'CONFIRMING'
  | 'RESOLVING'
  | 'CANCELLED';

export type CardTargetMode = 'NONE' | 'PLAYER' | 'SHOP' | 'NODE' | 'DICE';

export interface CardPlaySession {
  status: CardPlayWorkflowStatus;
  cardId: string;
  cardName: string;
  cardType: CardColorType;
  description: string;
  condition: string;
  targetMode: CardTargetMode;
  validPlayerIds: string[];
  validShopIds: string[];
  validNodeIds: string[];
  validDiceValues?: number[];
  selectedTargetId: string | null;
  selectedTargetLabel: string | null;
  selectedTargetMeta: string | null;
  isSkill?: boolean;
  zodiacId?: ZodiacId;
}

export interface GameLogEntry {
  id: string;
  round: number;
  timestamp: string;
  text: string;
  tone: 'INFO' | 'ACTION' | 'COMET' | 'STEAL' | 'SKILL' | 'WIN';
}

export type TotalCratesOption = number;
export type TurnDurationOption = 15 | 30 | 60;

export interface GameSettings {
  soundEnabled: boolean;
  cometVolume?: number;
  allowDuplicateZodiacs: boolean;
  showMoveHints: boolean;
  privacyGuard: boolean;
  totalCrates?: TotalCratesOption;
  turnDurationSeconds?: TurnDurationOption;
}

export interface GameState {
  version: number;
  id: string;
  createdAt: string;
  updatedAt: string;
  round: number;
  currentPlayerIndex: number;
  cometHolderIndex: number;
  phase: TurnPhase;
  diceValue: number | null;
  remainingSteps: number;
  isDiceRolling: boolean;
  movePath: string[];
  canCollectCurrentShop: boolean;
  extraRollQueued: boolean;
  shopBoomRollPending: boolean;
  pendingCometFlips: number;
  turnDeadlineMs?: number | null;
  isTiebreaker: boolean;
  tiebreakerShopId: string | null;
  winnerIds: string[];
  players: PlayerState[];
  shops: ShopState[];
  equipmentDeck: EquipmentCardDef[];
  equipmentDiscard: EquipmentCardDef[];
  cometDeck: CometCard[];
  cometDiscard: CometCard[];
  destroyedCratesTotal: number;
  pendingSelection: PendingSelection | null;
  pendingReaction: PendingReaction | null;
  activeCometReveal: ActiveCometReveal | null;
  peekedCometCards: CometCard[] | null;
  lastPushInfo: { pusherName: string; victimNames: string[]; stoleFrom: string | null } | null;
  lastAutoCollect?: AutoCollectEvent | null;
  lastSkillRestore?: SkillRestoreEvent | null;
  lastCometStrike?: CometStrikeEvent | null;
  lastDiceRollEvent?: DiceRollEvent | null;
  lastDrawEvent?: DrawCardEvent | null;
  controlledMoverPlayerId?: string | null;
  revealedTopCard?: EquipmentCardDef | null;
  logs: GameLogEntry[];
  settings: GameSettings;
}

export interface BoardDiceThrow {
  id: string;
  value: number;
  rolling: boolean;
  rollerName: string;
  rollerColor: string;
}

export interface SetupPlayerDraft {
  id: string;
  name: string;
  zodiacId: ZodiacId;
  pawnColor: string;
  isBot?: boolean;
  botDifficulty?: BotDifficulty;
  uid?: string;
}

export interface GuestPlayerIdentity {
  uid: string;
  displayName: string;
}

export type RoomStatus = 'LOBBY' | 'PLAYING' | 'FINISHED';

export interface MultiplayerRoom {
  code: string;
  hostUid: string;
  hostName: string;
  status: RoomStatus;
  maxPlayers: number;
  botCount: number;
  botDifficulty: BotDifficulty;
  allowDuplicateZodiacs: boolean;
  memberUids: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoomMember {
  uid: string;
  displayName: string;
  zodiacId: ZodiacId;
  pawnColor: string;
  ready: boolean;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface MatchStateDoc {
  roomCode: string;
  version: number;
  phase: TurnPhase;
  round: number;
  currentPlayerUid: string;
  activeResponderUid: string;
  lastActionBy: string;
  state: GameState;
  updatedAt?: unknown;
}
