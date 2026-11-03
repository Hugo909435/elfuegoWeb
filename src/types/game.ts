export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface Role {
  id: string;
  name: string;
  emoji: string;
  icon: string;
  description: string;
  abilityName: string;
  abilityDescription: string;
  abilityType: 'actif' | 'passif';
  abilityEffect:
    | 'dice_1_to_8'
    | 'exchange_fragment'
    | 'block_fragment'
    | 'swap_position_boost'
    | 'random_teleport'
    | 'reroll_dice'
    | 'random_spell_card';
  maxUses?: number;
  cooldownTurns?: number;
  isPassive: boolean;
}

export type CardEffectType =
  | 'trap_coin'
  | 'steal_fragment'
  | 'cursed_dice_player'
  | 'cursed_dice_trap'
  | 'blessed_dice'
  | 'teleport_random'
  | 'teleport_target'
  | 'coins'
  | 'explosion'
  | 'fragment_chaos'
  | 'banquo'
  | 'trap_storm'
  | 'sprint'
  | 'block_player';

export interface Card {
  id: string;
  name: string;
  emoji: string;
  description: string;
  effectType: CardEffectType;
  price: number;
  rarity: Rarity;
  isUniquePerGame?: boolean;
}

export type TileType =
  | 'start'
  | 'finish'
  | 'normal'
  | 'minigame'
  | 'duel'
  | 'shop'
  | 'intersection'
  | 'teleport'
  | 'ritual'
  | 'fragment'
  | 'poco_del_muerte'
  | 'destroyed';

export interface FragmentDefinition {
  id: number;
  name: string;
  shortName: string;
  emoji: string;
  tileImage?: string;
  defaultPosition: number;
  gradientStart: string;
  gradientEnd: string;
  borderColor: string;
}

export interface BoardNode {
  position: number;
  x: number;
  y: number;
  nextNodes: number[];
  isStart?: boolean;
  isFinish?: boolean;
  type: TileType;
  emoji: string;
  label?: string;
  fragmentId?: number;
  description?: string;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  role: Role;
  position: number;
  lastDirectionPosition: number | null;
  hasRolledFirstDice: boolean;
  hasPlayedTurn: boolean;
  coins: number;
  fragments: number;
  fragmentIds: number[];
  cards: Card[];
  isBlocked: boolean; // Tornade de sable (saute 1 tour)
  isBlockedFromFragments: boolean; // Voleur à Plumes Noires (1 tour sans fragments)
  cursedDice: boolean; // Dé maudit (max 3)
  blessedDice: boolean; // Dé bénit (2d6)
  sprintBoost: boolean; // Sprint (+3 au lancer)
  nextRollBonus: number; // Danseur des Vents (+2 au prochain lancer)
  rerollDiceActive: boolean; // Voyageur Temporel (2 dés, garde le meilleur)
  ritualFireUsed: boolean; // A déjà tenté le Rituel du Feu
  roleUsesLeft?: number;
  roleCooldown: number;
  turnsPlayedCount: number;
  lastDiceRoll?: number;
  isHost: boolean;
  isBot?: boolean;
}

export type MiniGameType =
  | 'quick_math'
  | 'perfect_stop'
  | 'memory_ritual'
  | 'basket_duel'
  | 'pong_duel'
  | 'penalty_duel'
  | 'snake_royale'
  | 'impulse_tag'
  | 'push_battle'
  | 'tank_battle'
  | 'road_drift_duel'
  | 'sprint'
  | 'colorhunt'
  | 'synchro';

export interface MiniGameSession {
  type: MiniGameType;
  title: string;
  description: string;
  phase: 'roulette' | 'briefing' | 'playing' | 'results';
  startedAt: number;
  participants: string[];
  ready?: Record<string, boolean>;
  scores: Record<string, number>;
  finished: Record<string, boolean>;
  rewards?: Record<string, number>;
  resultSummary?: string;
  isRitualFire?: boolean;
  ritualTriggerPlayerId?: string;
  isDuel?: boolean;
  duelChallengerId?: string;
  duelOpponentId?: string;
  mapIndex?: number;
}

export type PocoDelMurteEffectType =
  | 'apocalypse_toros'
  | 'renversement_destin'
  | 'vortex_matcho'
  | 'explosion_cristal'
  | 'dechainement_feu';

export interface PocoRouletteSession {
  triggeredByPlayerId: string;
  triggeredByPlayerName: string;
  selectedEffect: PocoDelMurteEffectType;
  startedAt: number;
  stage?: 'choice' | 'taunt' | 'spin' | 'result';
  fakeChosenEffect?: PocoDelMurteEffectType;
}

export interface BanquoSession {
  collectorPlayerId: string;
  collectorName: string;
  pendingPlayerIds: string[];
  results: Record<string, { dice: number; stolen: number }>;
}

export interface PendingMovement {
  playerId: string;
  diceValue: number;
  baseRoll: number;
  secondRoll?: number;
  sprintBonus: number;
  roleBonus: number;
  pathSegment: number[];
  stepsRemaining: number;
  availableNextPositions: number[];
  cameFrom: number | null;
  passedThroughShop: boolean;
  collectedFragments: number[];
  animationStepId: number;
}

export interface PlacedTrap {
  position: number;
  cardEffect: 'trap_coin' | 'cursed_dice_trap';
  placedByPlayerId: string;
  placedByPlayerName: string;
}

export interface PlayerRanking {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  rank: number;
  fragments: number;
  fragmentIds: number[];
  coins: number;
  position: number;
  score: number;
}

export interface GameState {
  roomId: string;
  status: 'lobby' | 'playing' | 'minigame' | 'poco_roulette' | 'gameover';
  turnCount: number;
  currentTurnPlayerId: string;
  players: Player[];
  fragmentMap: Record<number, number>; // position (9, 86, 48, 65) -> fragmentId (1..4)
  pendingMovement?: PendingMovement | null;
  shopOpenForPlayerId?: string | null;
  pendingDuelChoice?: {
    challengerId: string;
    challengerName: string;
    position: number;
  } | null;
  activeMiniGame?: MiniGameSession;
  activePocoRoulette?: PocoRouletteSession;
  activeBanquo?: BanquoSession;
  ritualFirePosition: number | null;
  traps: PlacedTrap[];
  hasExplosion: boolean;
  destroyedPositions: number[];
  blockedPaths: Record<number, number[]>;
  lastDice?: {
    value: number;
    baseRoll?: number;
    secondRoll?: number;
    sprintBonus?: number;
    roleBonus?: number;
    isCursed?: boolean;
    isBlessed?: boolean;
    playerId: string;
    playerName: string;
    timestamp?: number;
  };
  winnerId?: string;
  rankings?: PlayerRanking[];
  hasTvConnected?: boolean;
  notification?: {
    text: string;
    icon?: string;
    playerName?: string;
    type: 'info' | 'success' | 'danger' | 'warning';
    timestamp: number;
  };
}

// Network messages between peer phones
export type NetworkMessage =
  | {
      type: 'JOIN_LOBBY';
      player: { id?: string; name: string; avatar: string; color?: string; roleId?: string };
    }
  | { type: 'JOIN_TV' }
  | { type: 'START_GAME_REQUEST' }
  | { type: 'UPDATE_LOBBY_PLAYER'; playerId: string; name?: string; color?: string; roleId?: string }
  | { type: 'STATE_SYNC'; state: GameState }
  | { type: 'ROLL_DICE'; diceValue?: number; secondRoll?: number }
  | { type: 'CHOOSE_PATH'; targetPosition: number }
  | { type: 'COMPLETE_MOVEMENT_STEP' }
  | { type: 'CLOSE_SHOP' }
  | { type: 'BUY_CARD'; cardId: string }
  | { type: 'USE_CARD'; cardId: string; targetPlayerId?: string; targetPosition?: number; stealDiceRoll?: number }
  | {
      type: 'USE_ABILITY';
      targetPlayerId?: string;
      myFragmentId?: number;
      targetFragmentId?: number;
    }
  | { type: 'ROLL_BANQUO_DICE'; playerId: string; diceValue: number }
  | { type: 'POCO_STAGE_CHANGE'; stage: 'choice' | 'taunt' | 'spin' | 'result'; fakeChosenEffect?: PocoDelMurteEffectType }
  | { type: 'RESOLVE_POCO_ROULETTE' }
  | { type: 'START_MINIGAME_AFTER_ROULETTE' }
  | { type: 'READY_FOR_MINIGAME'; playerId?: string }
  | { type: 'SUBMIT_MINIGAME_SCORE'; score: number }
  | { type: 'CLOSE_MINIGAME_RESULTS' }
  | { type: 'CHOOSE_DUEL_OPPONENT'; opponentId: string }
  | { type: 'END_TURN' };
