import { BoardNode, FragmentDefinition, TileType } from '../types/game';
import fragmentAirTile from '../assets/fragment-air-tile.png';
import fragmentWaterTile from '../assets/fragment-water-tile.png';
import fragmentFireTile from '../assets/fragment-fire-tile.png';
import fragmentEarthTile from '../assets/fragment-earth-tile.png';

// Spacing factor matching Flutter's 100.0 spacing
const S = 100;

export const FRAGMENTS: Record<number, FragmentDefinition> = {
  1: {
    id: 1,
    name: 'Fragment du Feu',
    shortName: 'Feu',
    emoji: '🔥',
    tileImage: fragmentFireTile,
    defaultPosition: 9,
    gradientStart: '#B84A27',
    gradientEnd: '#7D2616',
    borderColor: '#D4AF37',
  },
  2: {
    id: 2,
    name: "Fragment de l'Eau",
    shortName: 'Eau',
    emoji: '💦',
    tileImage: fragmentWaterTile,
    defaultPosition: 86,
    gradientStart: '#2E6B9E',
    gradientEnd: '#1B4366',
    borderColor: '#D4AF37',
  },
  3: {
    id: 3,
    name: "Fragment de l'Air",
    shortName: 'Air',
    emoji: '🌪',
    tileImage: fragmentAirTile,
    defaultPosition: 48,
    gradientStart: '#8C9BA5',
    gradientEnd: '#59656F',
    borderColor: '#D4AF37',
  },
  4: {
    id: 4,
    name: 'Fragment de la Terre',
    shortName: 'Terre',
    emoji: '🌿',
    tileImage: fragmentEarthTile,
    defaultPosition: 65,
    gradientStart: '#4A7C59',
    gradientEnd: '#2C4F36',
    borderColor: '#D4AF37',
  },
};

export const DEFAULT_FRAGMENT_MAP: Record<number, number> = {
  9: 1,
  86: 2,
  48: 3,
  65: 4,
};

export const SPECIAL_POSITIONS = {
  START: 0,
  PRE_FINISH: 25,
  FINISH: 26,
  SHOPS: [29, 78],
  MINIGAMES: [3, 13, 42, 52, 63],
  DUELS: [6, 46, 84],
  POCO_DEL_MUERTE: 67,
  PORTALS: [75, 81],
  INTERSECTIONS: [8, 43, 51, 82],
  FRAGMENTS: [9, 86, 48, 65],
  EXPLOSION_DESTROYED: [40, 41, 42, 52, 53, 54],
};

// Exact bidirectional paths from BoardPathsSeeder.php
export const RAW_BOARD_PATHS: [number, number][] = [
  // === HUB CENTRAL ===
  [0, 1], [1, 0],
  [0, 15], [15, 0],
  [0, 20], [20, 0],
  [0, 27], [27, 0],
  [0, 40], [40, 0],
  [0, 54], [54, 0],

  // === LOSANGE DU HAUT ===
  [1, 2], [2, 1],
  [2, 3], [3, 2],
  [3, 4], [4, 3],
  [3, 60], [60, 3],
  [4, 5], [5, 4],
  [5, 6], [6, 5],
  [6, 7], [7, 6],
  [7, 8], [8, 7],
  [8, 9], [9, 8],
  [8, 30], [30, 8],
  [9, 10], [10, 9],
  [10, 11], [11, 10],
  [11, 12], [12, 11],
  [12, 13], [13, 12],
  [13, 14], [14, 13],
  [14, 15], [15, 14],

  // === BRANCHE DROITE : SANCTUAIRE (RACCOURCI) ===
  [20, 21], [21, 20],
  [21, 25], [25, 21],
  [25, 26], // 25 -> 26 uniquement

  // === BRANCHE HAUT ===
  [27, 28], [28, 27],
  [28, 29], [29, 28],
  [29, 30], [30, 29],

  // === LOSANGE DU BAS ===
  [40, 41], [41, 40],
  [41, 42], [42, 41],
  [42, 43], [43, 42],
  [43, 44], [44, 43],
  [43, 70], [70, 43],
  [43, 71], [71, 43],
  [44, 45], [45, 44],
  [45, 46], [46, 45],
  [46, 47], [47, 46],
  [47, 48], [48, 47],
  [48, 49], [49, 48],
  [49, 50], [50, 49],
  [50, 51], [51, 50],
  [51, 52], [52, 51],
  [51, 80], [80, 51],
  [52, 53], [53, 52],
  [53, 54], [54, 53],

  // === COURBE GAUCHE ===
  [60, 61], [61, 60],
  [61, 62], [62, 61],
  [62, 63], [63, 62],
  [63, 64], [64, 63],
  [64, 65], [65, 64],
  [65, 66], [66, 65],
  [66, 67], [67, 66],
  [67, 68], [68, 67],
  [68, 69], [69, 68],
  [69, 70], [70, 69],

  // === COURBE EXTÉRIEURE BAS ===
  [71, 72], [72, 71],
  [72, 73], [73, 72],
  [73, 74], [74, 73],
  [74, 75], [75, 74],
  [75, 81], // Portail aller
  [75, 76], [76, 75],
  [76, 77], [77, 76],
  [77, 78], [78, 77],
  [78, 79], [79, 78],
  [79, 80], [80, 79],

  // === ÎLE CIRCULAIRE (81-89) ===
  [81, 82], [82, 81],
  [82, 83], [83, 82],
  [83, 84], [84, 83],
  [84, 85], [85, 84],
  [85, 86], [86, 85],
  [86, 87], [87, 86],
  [87, 88], [88, 87],
  [88, 89], [89, 88],
  [89, 82], [82, 89],
  [81, 75], // Portail retour
];

export const BOARD_ADJACENCY: Record<number, number[]> = {};
for (const [from, to] of RAW_BOARD_PATHS) {
  if (!BOARD_ADJACENCY[from]) BOARD_ADJACENCY[from] = [];
  if (!BOARD_ADJACENCY[from].includes(to)) {
    BOARD_ADJACENCY[from].push(to);
  }
}

// Unique visual edges for SVG rendering (excluding 75 <-> 81 teleporter line)
export const VISUAL_EDGES: [number, number][] = [];
const seenEdgeKeys = new Set<string>();
for (const [from, to] of RAW_BOARD_PATHS) {
  if ((from === 75 && to === 81) || (from === 81 && to === 75)) continue;
  const key = from < to ? `${from}-${to}` : `${to}-${from}`;
  if (!seenEdgeKeys.has(key)) {
    seenEdgeKeys.add(key);
    VISUAL_EDGES.push([from, to]);
  }
}

export function buildBoardNodes(): Record<number, BoardNode> {
  const nodes: Record<number, BoardNode> = {};

  const resolveTileMetadata = (pos: number): {
    type: TileType;
    emoji: string;
    label: string;
    description: string;
    fragmentId?: number;
  } => {
    if (pos === 0) {
      return {
        type: 'start',
        emoji: '🏁',
        label: 'Départ',
        description: 'Point de départ de tous les aventuriers. Le premier lancer de dé y est toujours de 3 !',
      };
    }
    if (pos === 26) {
      return {
        type: 'finish',
        emoji: '🦬',
        label: 'Sanctuaire des Toros enflammés',
        description: 'Collectez les 4 fragments élémentaires (🔥💦🌪🌿) et atteignez cette case pour remporter la victoire ! Sans les 4 fragments, vous serez renvoyé au départ.',
      };
    }
    if (DEFAULT_FRAGMENT_MAP[pos] !== undefined) {
      const frag = FRAGMENTS[DEFAULT_FRAGMENT_MAP[pos]];
      return {
        type: 'fragment',
        emoji: frag.emoji,
        label: frag.name,
        description: 'Passez sur cette case ou arrêtez-vous dessus pour collecter ce fragment élémentaire indispensable à la victoire !',
        fragmentId: frag.id,
      };
    }
    if (SPECIAL_POSITIONS.MINIGAMES.includes(pos)) {
      return {
        type: 'minigame',
        emoji: '🎮',
        label: 'Mini-jeu',
        description: 'Déclenche un mini-jeu pour tous les joueurs ! Gagnez des pièces selon votre classement (+3 🪙, +2 🪙, +1 🪙).',
      };
    }
    if (SPECIAL_POSITIONS.DUELS.includes(pos)) {
      return {
        type: 'duel',
        emoji: '⚔️',
        label: 'Duel 1v1',
        description: 'Arène 1 contre 1 ! Choisissez un adversaire à défier en duel : le vainqueur lui vole 2 pièces (ou 1 carte) !',
      };
    }
    if (SPECIAL_POSITIONS.SHOPS.includes(pos)) {
      return {
        type: 'shop',
        emoji: '💰',
        label: 'Boutique',
        description: 'Passez par cette case ou arrêtez-vous dessus pour acheter des cartes magiques et des pièges avec vos pièces !',
      };
    }
    if (pos === SPECIAL_POSITIONS.POCO_DEL_MUERTE) {
      return {
        type: 'poco_del_muerte',
        emoji: '💀',
        label: 'Poco del Muerte',
        description: 'Le Puits de la Mort ! Déclenche une roulette maudite aux effets dévastateurs pour tous les joueurs de la partie.',
      };
    }
    if (SPECIAL_POSITIONS.PORTALS.includes(pos)) {
      return {
        type: 'teleport',
        emoji: '🌀',
        label: 'Portail',
        description: "Téléportation mystique entre le continent (case 75) et l'Île Secrète (case 81).",
      };
    }
    if (SPECIAL_POSITIONS.INTERSECTIONS.includes(pos)) {
      return {
        type: 'intersection',
        emoji: '♺',
        label: 'Intersection',
        description: 'Carrefour stratégique vous permettant de choisir votre direction lors de votre déplacement.',
      };
    }
    if (pos === 25) {
      return {
        type: 'normal',
        emoji: `${pos}`,
        label: 'Porte du Sanctuaire',
        description: 'Dernière étape avant le Sanctuaire des Toros enflammés. Attention : si vous vous arrêtez ici sans les 4 fragments, vous êtes renvoyé au départ !',
      };
    }
    return {
      type: 'normal',
      emoji: `${pos}`,
      label: `Case ${pos}`,
      description: 'Case normale du plateau. Des pièges ou le Rituel du Feu peuvent y apparaître.',
    };
  };

  const add = (pos: number, x: number, y: number) => {
    const meta = resolveTileMetadata(pos);
    nodes[pos] = {
      position: pos,
      x: Math.round(x),
      y: Math.round(y),
      nextNodes: BOARD_ADJACENCY[pos] || [],
      type: meta.type,
      emoji: meta.emoji,
      label: meta.label,
      description: meta.description,
      fragmentId: meta.fragmentId,
      isStart: pos === 0,
      isFinish: pos === 26,
    };
  };

  // === HUB CENTRAL ===
  add(0, 0.0, 0.0);

  // === LOSANGE DU HAUT (1..15) ===
  add(1, -S * 0.8, -S * 0.8);
  add(2, -S * 1.4, -S * 1.4);
  add(3, -S * 2.0, -S * 2.0);
  add(4, -S * 2.2, -S * 2.8);
  add(5, -S * 1.8, -S * 3.5);
  add(6, -S * 1.2, -S * 4.0);
  add(7, -S * 0.7, -S * 4.55);
  add(8, 0.0, -S * 5.0);
  add(9, S * 0.7, -S * 4.55);
  add(10, S * 1.2, -S * 4.0);
  add(11, S * 1.8, -S * 3.5);
  add(12, S * 2.2, -S * 2.8);
  add(13, S * 2.0, -S * 2.0);
  add(14, S * 1.4, -S * 1.4);
  add(15, S * 0.8, -S * 0.8);

  // === BRANCHE SANCTUAIRE (20, 21, 25, 26) ===
  add(20, S * 1.2, 0.0);
  add(21, S * 2.2, 0.0);
  add(25, S * 3.2, 0.0);
  add(26, S * 4.2, 0.0);

  // === RACCOURCI HAUT (27..30) ===
  add(27, 0.0, -S * 0.9);
  add(28, 0.0, -S * 1.8);
  add(29, 0.0, -S * 2.7);
  add(30, 0.0, -S * 3.6);

  // === LOSANGE DU BAS (40..54) ===
  add(40, -S * 0.8, S * 0.8);
  add(41, -S * 1.4, S * 1.4);
  add(42, -S * 2.0, S * 2.0);
  add(43, -S * 2.2, S * 2.8);
  add(44, -S * 1.65, S * 3.35);
  add(45, -S * 1.2, S * 4.0);
  add(46, -S * 0.6, S * 4.5);
  add(47, 0.0, S * 4.8);
  add(48, S * 0.6, S * 4.5);
  add(49, S * 1.2, S * 4.0);
  add(50, S * 1.8, S * 3.5);
  add(51, S * 2.15, S * 2.75);
  add(52, S * 2.0, S * 2.0);
  add(53, S * 1.4, S * 1.4);
  add(54, S * 0.8, S * 0.8);

  // === COURBE GAUCHE (60..70) ===
  add(60, -S * 2.8, -S * 2.0);
  add(61, -S * 3.5, -S * 1.4);
  add(62, -S * 4.2, -S * 0.7);
  add(63, -S * 4.8, 0.0);
  add(64, -S * 5.2, S * 0.7);
  add(65, -S * 5.4, S * 1.4);
  add(66, -S * 5.2, S * 2.1);
  add(67, -S * 4.8, S * 2.7);
  add(68, -S * 4.2, S * 3.2);
  add(69, -S * 3.5, S * 3.6);
  add(70, -S * 2.6, S * 3.4);

  // === COURBE EXTÉRIEURE BAS (71..80) ===
  add(71, -S * 2.25, S * 4.2);
  add(72, -S * 1.5, S * 4.8);
  add(73, -S * 1.05, S * 5.4);
  add(74, -S * 0.58, S * 6.25);
  add(75, 0.0, S * 6.85);
  add(76, S * 0.58, S * 6.25);
  add(77, S * 1.05, S * 5.4);
  add(78, S * 1.5, S * 4.8);
  add(79, S * 2.45, S * 4.1);
  add(80, S * 3.05, S * 3.35);

  // === ÎLE CIRCULAIRE (81..89) ===
  const islandCenterX = -S * 4.5;
  const islandCenterY = -S * 4.0;
  const islandRadius = S * 1.2;

  add(81, islandCenterX, islandCenterY);
  for (let i = 0; i < 8; i++) {
    const angle = (i * 45.0) * (Math.PI / 180.0);
    const x = islandCenterX + islandRadius * Math.cos(angle);
    const y = islandCenterY + islandRadius * Math.sin(angle);
    add(82 + i, x, y);
  }

  return nodes;
}

export const BOARD_NODES = buildBoardNodes();

// Helper to get the active FragmentDefinition on a tile (supports Fragment Chaos shuffle)
export function getFragmentForPosition(
  position: number,
  fragmentMap: Record<number, number> = DEFAULT_FRAGMENT_MAP
): FragmentDefinition | undefined {
  const fragId = fragmentMap[position];
  return fragId ? FRAGMENTS[fragId] : undefined;
}
