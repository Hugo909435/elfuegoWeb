import {
  BOARD_ADJACENCY,
  BOARD_NODES,
  DEFAULT_FRAGMENT_MAP,
  FRAGMENTS,
  SPECIAL_POSITIONS,
} from './boardData';
import { CARDS_DATA } from './cardsData';
import { ROLES_DATA } from './rolesData';
import {
  Card,
  GameState,
  MiniGameType,
  PendingMovement,
  Player,
  PlayerRanking,
  PocoDelMurteEffectType,
} from '../types/game';

export const MINIGAME_CATALOG: {
  type: MiniGameType;
  mode: 'duel' | 'multiplayer';
  title: string;
  emoji: string;
  description: string;
  controls: string;
  rules: string[];
}[] = [
  {
    type: 'quick_math',
    mode: 'multiplayer',
    title: 'Quick Math',
    emoji: '🧮',
    description: 'Résolvez un maximum de calculs mentaux avant la fin du chrono !',
    controls: 'Touchez la bonne réponse parmi les 4 propositions.',
    rules: [
      'Vous disposez de 10 secondes pour résoudre un maximum d\'additions.',
      'Chaque bonne réponse rapporte +15 points.',
      'Une mauvaise réponse passe directement au calcul suivant.',
    ],
  },
  {
    type: 'perfect_stop',
    mode: 'multiplayer',
    title: 'Perfect Stop',
    emoji: '⏱️',
    description: 'Arrêtez le chronomètre au plus près des cibles (5s, 10s et 15s) ! Le plus faible écart cumulé l\'emporte !',
    controls: 'Appuyez sur STOP à chaque manche au moment où vous pensez atteindre la cible.',
    rules: [
      'Le mini-jeu se dispute en 3 manches avec des cibles croissantes : 5s, 10s et 15s !',
      'Manche 1 (5s) : invisible dès 2.5s • Manche 2 (10s) : invisible dès 5.0s • Manche 3 (15s) : invisible dès 5.0s !',
      'Le joueur qui obtient le moins d\'écart cumulé avec la cible sur les 3 manches remporte la victoire 👑 !',
      'À la fin des 3 manches, le récapitulatif complet de vos temps et le classement final sont affichés.',
    ],
  },
  {
    type: 'memory_ritual',
    mode: 'multiplayer',
    title: 'Rituel du Feu',
    emoji: '🌋',
    description: 'Épreuve d\'élimination illimitée : soyez le dernier survivant à reproduire les séquences élémentaires !',
    controls: 'Observez la séquence des 4 éléments puis reproduisez-la sans faire d\'erreur.',
    rules: [
      'Rondes illimitées : chaque nouvelle ronde ajoute +1 élément à la séquence sacrée !',
      'Élimination directe : la moindre erreur élimine le joueur de la compétition.',
      'L\'épreuve continue tant qu\'il reste au moins 2 survivants en lice.',
      'Le dernier joueur debout remporte la victoire suprême ! En cas d\'échec simultané des finalistes, une égalité parfaite est déclarée ⚖️.',
    ],
  },
  {
    type: 'basket_duel',
    mode: 'duel',
    title: 'Basket Duel 1v1',
    emoji: '🏀',
    description: 'Duel de tirs au panier ! Marquez un maximum de paniers en 30 secondes !',
    controls: 'Tirez la balle vers l\'arrière (fronde) et relâchez pour tirer.',
    rules: [
      'Chaque joueur a 30 secondes pour marquer un maximum de paniers.',
      'Visez avec l\'arc de trajectoire et ajustez la puissance de tir.',
      'Panier direct : +1 point • Tir longue distance ou avec la planche : +2 points !',
      'Le joueur qui marque le plus de points remporte le duel 1v1 !',
    ],
  },
  {
    type: 'pong_duel',
    mode: 'duel',
    title: 'Pong Classique 1v1',
    emoji: '🏓',
    description: 'Le duel d\'arcade légendaire ! Renvoyez la balle avec votre raquette et marquez 2 points !',
    controls: 'Glissez verticalement sur l\'écran pour déplacer votre raquette.',
    rules: [
      'Premier joueur à atteindre 2 points remporte le duel.',
      'La balle accélère à chaque renvoi (+4% jusqu\'à 1.7× la vitesse initiale).',
      'L\'angle de rebond dépend de l\'endroit où la balle touche la raquette (jusqu\'à 60°).',
      'Le vainqueur du Duel 1v1 vole 2 pièces 🪙 (ou 1 carte 🎴) à son adversaire !',
    ],
  },
  {
    type: 'penalty_duel',
    mode: 'duel',
    title: 'Tirs au But 1v1',
    emoji: '⚽',
    description: 'Séance de tirs au but face-à-face ! Tirez avec précision et plongez comme gardien pour stopper l\'adversaire !',
    controls: 'Tireur : Balayez la balle vers les cages • Gardien : Plongez pour stopper le tir.',
    rules: [
      'Chaque joueur tire à tour de rôle (3 tirs chacun) et garde les cages en alternance.',
      'Tireur : balayez la balle vers les lucarnes ou les coins pour contourner le gardien.',
      'Gardien : anticipez la frappe et plongez du bon côté pour faire l\'arrêt !',
      'Le joueur qui marque le plus de buts à la fin de la séance remporte le duel 1v1 !',
    ],
  },
  {
    type: 'snake_royale',
    mode: 'multiplayer',
    title: 'Snake Royale',
    emoji: '🐍',
    description: 'Survivez dans une arène géante remplie de pommes et devenez le plus grand serpent !',
    controls: 'Flèches / ZQSD ou boutons tactiles pour diriger votre serpent.',
    rules: [
      'Mangez des pommes 🍎 pour grandir (+1 au score). Les pommes dorées ⭐ rapportent +2 !',
      'Le dernier serpent qui survit remporte automatiquement la 1re place 👑 !',
      '⚠️ Pour la 2e place et les suivantes : le classement dépend uniquement des pommes mangées 🍎 (et non de l\'ordre d\'élimination) !',
      'Heurter un mur ou le corps d\'un autre serpent = élimination immédiate ! Les serpents éliminés laissent une traînée de pommes !',
    ],
  },
  {
    type: 'impulse_tag',
    mode: 'multiplayer',
    title: 'Impulse Tag',
    emoji: '⚡',
    description: 'Défense de but multi-balles ultra rapide ! Renvoyez les balles élémentaires et survivez aux 2 buts !',
    controls: 'Glissez votre doigt sur l\'écran (ou flèches / ZQSD) pour diriger le gardien.',
    rules: [
      'Chaque joueur défend son propre but contre plusieurs balles à haute vitesse qui rebondissent partout !',
      'Attention : 2 buts encaissés = ÉLIMINATION immédiate de la partie 💀 !',
      'Anticipez les trajectoires et utilisez les angles pour renvoyer la balle vers les cages adverses !',
      'Le classement final est déterminé par l\'ordre d\'élimination : le dernier survivant est sacré Champion 👑 !',
    ],
  },
  {
    type: 'push_battle',
    mode: 'multiplayer',
    title: 'Sumo Battle',
    emoji: '🤼',
    description: 'Poussez vos adversaires hors du ring qui rétrécit ! Chargez pour vous enflammer !',
    controls: 'Relâchez pour pivoter • Maintenez pour foncer tout droit et t\'enflammer 🔥.',
    rules: [
      'Votre sumo tourne sur lui-même en continu. Maintenez l\'appui pour foncer tout droit !',
      'Maintenir la charge à fond pendant 1.1s vous enflamme 🔥 et projette vos rivaux bien plus loin !',
      'Tomber hors du ring coûte 1 cœur ❤️. Le ring rétrécit progressivement ! Dernier survivant l\'emporte 👑 !',
    ],
  },
  {
    type: 'tank_battle',
    mode: 'multiplayer',
    title: 'Tank Battle',
    emoji: '💥',
    description: 'Bataille de blindés explosive dans l\'arène ! Obus à ricochets et zone rétrécie !',
    controls: 'Tapez pour tirer (inverse la rotation) • Maintenez pour avancer.',
    rules: [
      'Votre char tourne sur lui-même. Un appui court tire un obus et inverse le sens de rotation !',
      'Les obus ricochent sur les murs et les obstacles de l\'arène !',
      'Chaque joueur possède 3 vies ❤️. Fuyez la zone rouge sous peine de destruction immédiate !',
    ],
  },
  {
    type: 'road_drift_duel',
    mode: 'multiplayer',
    title: 'Course Road Drift',
    emoji: '🏎️',
    description: 'Course automobile survitaminée ! Dérapages contrôlés et trajectoires parfaites !',
    controls: 'Boutons GAUCHE / DROITE ou touches A/D / Flèches pour braquer.',
    rules: [
      'Accélérez à pleine vitesse sur le circuit du temple !',
      'Braquez serré pour faire déraper votre bolide et garder l\'avantage dans les virages !',
      'Bouclez les 2 tours en tête pour décrocher la victoire 🏆 !',
    ],
  },
  {
    type: 'sprint',
    mode: 'multiplayer',
    title: 'Sprint 300m',
    emoji: '🏃',
    description: 'Sprint d\'athlétisme olympique ! Alternez impérativement GAUCHE et DROITE pour franchir la ligne de 300m en premier !',
    controls: 'Alternez le pied GAUCHE et DROITE (boutons en bas, moitiés d\'écran ou touches ← et →).',
    rules: [
      'Sprint de 300 mètres : franchissez la ligne d\'arrivée le plus vite possible !',
      'Alternez impérativement GAUCHE et DROITE : appuyer deux fois sur le même pied vous fait trébucher !',
      'Sur la télévision, admirez la vue panoramique intégrale des 300 mètres du stade olympique !',
    ],
  },
  {
    type: 'colorhunt',
    mode: 'multiplayer',
    title: 'Color Hunt',
    emoji: '🎨',
    description: 'Chasse aux couleurs en direct ! Trouvez et capturez la couleur cible avec votre caméra le plus fidèlement possible !',
    controls: 'Cadrez un objet avec le réticule de la caméra et prenez la photo 📸.',
    rules: [
      'Une couleur parmi les 50 nuances officielles s\'affiche (Rouge Bordeaux, Vert Olive, Bleu Pétrole, etc.).',
      'Cadrez un objet réel dans le réticule et capturez-le avec l\'obturateur avant la fin des 30 secondes.',
      'Plus l\'écart perceptuel (ΔE) est faible et rapide, plus vous marquez de points (jusqu\'à 100 pts par manche) sur les 5 manches !',
    ],
  },
  {
    type: 'synchro',
    mode: 'multiplayer',
    title: 'Synchro Party',
    emoji: '🔗',
    description: 'Jeu de télépathie et synchronisation ! Devinez le même mot que vos compagnons !',
    controls: 'Tapez un seul mot au singulier et validez avant la fin du temps.',
    rules: [
      'Une question s\'affiche. Tapez spontanément un seul mot qui vous vient à l\'esprit.',
      'Chaque joueur qui donne le même mot que vous vous rapporte +100 points !',
      'Si tous les joueurs se synchronisent sur le même mot, un super bonus de +100 pts est débloqué ✨ !',
    ],
  },
];

export const DUEL_MINIGAME_CATALOG = MINIGAME_CATALOG.filter(
  (game) => game.mode === 'duel'
);

export const MULTIPLAYER_MINIGAME_CATALOG = MINIGAME_CATALOG.filter(
  (game) => game.mode === 'multiplayer'
);

// Le Rituel du Feu est déclenché uniquement par sa case dédiée.
export const MULTIPLAYER_ROULETTE_CATALOG = MULTIPLAYER_MINIGAME_CATALOG.filter(
  (game) => game.type !== 'memory_ritual'
);

export const POCO_EFFECTS: Record<
  PocoDelMurteEffectType,
  { name: string; emoji: string; description: string; color: string }
> = {
  apocalypse_toros: {
    name: 'Apocalypse des Toros',
    emoji: '🧨',
    description: 'Chaque joueur perd 1 fragment élémentaire choisi au hasard !',
    color: '#D32F2F',
  },
  renversement_destin: {
    name: 'Renversement du Destin',
    emoji: '🔁',
    description: 'Les positions de tous les joueurs sont échangées circulairement sur le plateau !',
    color: '#7B1FA2',
  },
  vortex_matcho: {
    name: 'Vortex du Matcho Suprême',
    emoji: '🌀',
    description: 'Tous les joueurs sont aspirés et téléportés ensemble sur une même case aléatoire !',
    color: '#1976D2',
  },
  explosion_cristal: {
    name: 'Explosion du Cristal El Matcho',
    emoji: '👹',
    description: 'Tous les fragments de tous les joueurs sont détruits, sauf 1 fragment conservé au hasard !',
    color: '#E64A19',
  },
  dechainement_feu: {
    name: 'Déchaînement des Esprits du Feu',
    emoji: '🔥',
    description: 'Les inventaires de fragments de tous les joueurs sont échangés circulairement !',
    color: '#F57C00',
  },
};

export function createInitialPlayer(params: {
  id: string;
  name: string;
  avatar: string;
  color: string;
  roleId?: string;
  isHost: boolean;
  isBot?: boolean;
}): Player {
  const role =
    ROLES_DATA.find((r) => r.id === params.roleId) || ROLES_DATA[0];

  return {
    id: params.id,
    name: params.name,
    avatar: params.avatar,
    color: params.color,
    role,
    position: 0,
    lastDirectionPosition: null,
    hasRolledFirstDice: false,
    hasPlayedTurn: false,
    coins: 5,
    fragments: 0,
    fragmentIds: [],
    cards: [],
    isBlocked: false,
    isBlockedFromFragments: false,
    cursedDice: false,
    blessedDice: false,
    sprintBoost: false,
    nextRollBonus: 0,
    rerollDiceActive: false,
    ritualFireUsed: false,
    roleUsesLeft: role.maxUses,
    roleCooldown: 0,
    turnsPlayedCount: 0,
    isHost: params.isHost,
    isBot: params.isBot,
  };
}

export function createInitialGameState(roomId: string, initialPlayers: Player[]): GameState {
  return {
    roomId,
    status: 'lobby',
    turnCount: 1,
    currentTurnPlayerId: initialPlayers[0]?.id || '',
    players: initialPlayers,
    fragmentMap: { ...DEFAULT_FRAGMENT_MAP },
    pendingMovement: null,
    shopOpenForPlayerId: null,
    ritualFirePosition: null,
    traps: [],
    hasExplosion: false,
    destroyedPositions: [],
    blockedPaths: {},
    winnerId: undefined,
  };
}

export function createBotPlayer(index: number): Player {
  const botNames = ['Toro Fuego', 'Lobo Sombra', 'Aguila Sol', 'Jaguar Oro'];
  const botAvatars = ['🐂', '🐺', '🦅', '🐆'];
  const botColors = ['#E53935', '#8E24AA', '#FB8C00', '#00ACC1'];
  const role = ROLES_DATA[(index + 1) % ROLES_DATA.length];

  return createInitialPlayer({
    id: `bot-${Date.now()}-${index}-${Math.floor(Math.random() * 1000)}`,
    name: botNames[index % botNames.length],
    avatar: botAvatars[index % botAvatars.length],
    color: botColors[index % botColors.length],
    roleId: role.id,
    isHost: false,
    isBot: true,
  });
}

export class GameEngine {
  /**
   * Retourne les cases suivantes valides depuis currentPosition en excluant :
   * - les chemins détruits par Explosion (blockedPaths)
   * - la case d'où l'on vient (previousPosition / anti demi-tour)
   * - le retour immédiat 75 -> 81 si l'on vient de 81
   */
  public static getValidNextPositions(
    currentPosition: number,
    previousPosition: number | null,
    blockedPaths: Record<number, number[]> = {}
  ): number[] {
    const rawNext = BOARD_ADJACENCY[currentPosition] || [];
    const blockedFromHere = blockedPaths[currentPosition] || [];

    let filtered = rawNext.filter((pos) => !blockedFromHere.includes(pos));

    // Si on est sur 75 et qu'on vient de 81, ne pas reprendre le portail vers 81
    if (currentPosition === 75 && previousPosition === 81) {
      filtered = filtered.filter((pos) => pos !== 81);
    }

    // Exclure la case précédente (anti demi-tour)
    if (previousPosition !== null) {
      const withoutPrev = filtered.filter((pos) => pos !== previousPosition);
      if (withoutPrev.length > 0) {
        filtered = withoutPrev;
      }
    }

    return filtered;
  }

  /**
   * Vérifie si un joueur a au moins 3 fragments et fait apparaître dynamiquement
   * la case Rituel du Feu sur une case normale libre du plateau.
   */
  public static checkAndSpawnRitualFire(state: GameState): GameState {
    if (state.ritualFirePosition !== null) return state;

    const someoneHasThreeFragments = state.players.some(
      (p) => p.fragmentIds.length >= 3 && !p.ritualFireUsed
    );
    if (!someoneHasThreeFragments) return state;

    const occupiedPositions = new Set(state.players.map((p) => p.position));
    const trappedPositions = new Set(state.traps.map((t) => t.position));
    const destroyedSet = new Set(state.destroyedPositions);

    const candidatePositions = Object.values(BOARD_NODES)
      .filter(
        (node) =>
          node.type === 'normal' &&
          node.position !== 0 &&
          node.position !== 25 &&
          node.position !== 26 &&
          !occupiedPositions.has(node.position) &&
          !trappedPositions.has(node.position) &&
          !destroyedSet.has(node.position)
      )
      .map((n) => n.position);

    if (candidatePositions.length === 0) return state;

    const spawnPos =
      candidatePositions[Math.floor(Math.random() * candidatePositions.length)];

    return {
      ...state,
      ritualFirePosition: spawnPos,
      notification: {
        text: `🌋 LE RITUEL DU FEU est apparu sur la case ${spawnPos} ! Atteignez-le avec 3 fragments pour tenter de gagner le 4e !`,
        icon: '🌋',
        type: 'warning',
        timestamp: Date.now(),
      },
    };
  }

  /**
   * Parcourt le plateau pas-à-pas (algorithme buildCompletePath de DiceRolesController.php).
   * S'arrête automatiquement aux intersections (> 1 chemin valide) s'il reste des pas.
   */
  public static buildMovementSegment(
    state: GameState,
    player: Player,
    startPosition: number,
    stepsToTake: number,
    initialCameFrom: number | null,
    initialPassedShop: boolean,
    initialCollectedFragments: number[]
  ): {
    updatedPlayer: Player;
    pathSegment: number[];
    stepsRemaining: number;
    availableNextPositions: number[];
    cameFrom: number | null;
    passedThroughShop: boolean;
    collectedFragments: number[];
  } {
    let currentPosition = startPosition;
    let previousPosition = initialCameFrom;
    let passedThroughShop = initialPassedShop;
    const collectedFragments = [...initialCollectedFragments];
    const updatedPlayer: Player = {
      ...player,
      fragmentIds: [...player.fragmentIds],
    };
    const pathSegment: number[] = [];

    for (let step = 0; step < stepsToTake; step++) {
      // 🌀 Règle spéciale portail : si on est sur 75 et qu'on ne vient pas de 81, téléportation auto vers 81 (coûte 1 pas)
      if (currentPosition === 75 && previousPosition !== 81) {
        previousPosition = 75;
        currentPosition = 81;
        pathSegment.push(81);
        continue;
      }

      const validNext = GameEngine.getValidNextPositions(
        currentPosition,
        previousPosition,
        state.blockedPaths
      );

      if (validNext.length === 0) {
        break;
      }

      // 🛤️ INTERSECTION : plus d'1 chemin valide -> on s'arrête et on demande au joueur !
      if (validNext.length > 1) {
        updatedPlayer.position = currentPosition;
        updatedPlayer.lastDirectionPosition = previousPosition;
        updatedPlayer.fragments = updatedPlayer.fragmentIds.length;
        return {
          updatedPlayer,
          pathSegment,
          stepsRemaining: stepsToTake - step,
          availableNextPositions: validNext,
          cameFrom: previousPosition,
          passedThroughShop,
          collectedFragments,
        };
      }

      // Un seul chemin : on avance d'1 case
      const nextPos = validNext[0];
      previousPosition = currentPosition;
      currentPosition = nextPos;
      pathSegment.push(currentPosition);

      // ✨ Effets de PASSAGE sur currentPosition :
      // 1. Fragment Élémentaire (9, 86, 48, 65)
      const fragmentIdOnTile = state.fragmentMap[currentPosition];
      if (
        fragmentIdOnTile &&
        !updatedPlayer.isBlockedFromFragments &&
        !updatedPlayer.fragmentIds.includes(fragmentIdOnTile)
      ) {
        updatedPlayer.fragmentIds.push(fragmentIdOnTile);
        updatedPlayer.fragments = updatedPlayer.fragmentIds.length;
        collectedFragments.push(fragmentIdOnTile);
      }

      // 2. Boutique (29, 78)
      if (SPECIAL_POSITIONS.SHOPS.includes(currentPosition)) {
        passedThroughShop = true;
      }
    }

    updatedPlayer.position = currentPosition;
    updatedPlayer.lastDirectionPosition = previousPosition;
    updatedPlayer.fragments = updatedPlayer.fragmentIds.length;

    return {
      updatedPlayer,
      pathSegment,
      stepsRemaining: 0,
      availableNextPositions: [],
      cameFrom: previousPosition,
      passedThroughShop,
      collectedFragments,
    };
  }

  /**
   * Lance le dé pour le joueur actif et calcule le premier segment de déplacement.
   */
  public static handleRoll(
    state: GameState,
    customFirstDie?: number,
    customSecondDie?: number
  ): GameState {
    const playerIndex = state.players.findIndex(
      (p) => p.id === state.currentTurnPlayerId
    );
    if (playerIndex === -1) return state;

    const player = { ...state.players[playerIndex] };
    if (player.hasPlayedTurn || state.pendingMovement) return state;

    player.hasRolledFirstDice = true;
    const isCursed = player.cursedDice;
    const isBlessed = player.blessedDice;

    let baseRoll = 1;
    let secondRoll: number | undefined = undefined;
    let sprintBonus = 0;
    let roleBonus = 0;

    const maxFace = isCursed
      ? 3
      : player.role.abilityEffect === 'dice_1_to_8'
      ? 8
      : 6;

    if (isBlessed) {
      const d1 = customFirstDie ?? Math.floor(Math.random() * 6) + 1;
      const d2 = customSecondDie ?? Math.floor(Math.random() * 6) + 1;
      baseRoll = d1;
      secondRoll = d2;
    } else if (player.rerollDiceActive) {
      const d1 = customFirstDie ?? Math.floor(Math.random() * maxFace) + 1;
      const d2 = customSecondDie ?? Math.floor(Math.random() * maxFace) + 1;
      baseRoll = Math.max(d1, d2);
      secondRoll = Math.min(d1, d2);
    } else {
      baseRoll =
        customFirstDie && customFirstDie <= maxFace
          ? customFirstDie
          : Math.floor(Math.random() * maxFace) + 1;
    }

    if (player.sprintBoost) {
      sprintBonus = 3;
    }
    if (player.nextRollBonus > 0) {
      roleBonus = player.nextRollBonus;
    }

    // Consommer les états de dé du tour
    player.cursedDice = false;
    player.blessedDice = false;
    player.sprintBoost = false;
    player.nextRollBonus = 0;
    player.rerollDiceActive = false;

    const totalDice =
      baseRoll + (isBlessed && secondRoll ? secondRoll : 0) + sprintBonus + roleBonus;
    player.lastDiceRoll = totalDice;

    const segment = GameEngine.buildMovementSegment(
      state,
      player,
      player.position,
      totalDice,
      player.lastDirectionPosition,
      false,
      []
    );

    const updatedPlayers = [...state.players];
    updatedPlayers[playerIndex] = segment.updatedPlayer;

    const pendingMovement: PendingMovement = {
      playerId: player.id,
      diceValue: totalDice,
      baseRoll,
      secondRoll,
      sprintBonus,
      roleBonus,
      pathSegment: segment.pathSegment,
      stepsRemaining: segment.stepsRemaining,
      availableNextPositions: segment.availableNextPositions,
      cameFrom: segment.cameFrom,
      passedThroughShop: segment.passedThroughShop,
      collectedFragments: segment.collectedFragments,
      animationStepId: Date.now(),
    };

    let nextState: GameState = {
      ...state,
      players: updatedPlayers,
      pendingMovement,
      lastDice: {
        value: totalDice,
        baseRoll,
        secondRoll,
        sprintBonus,
        roleBonus,
        isCursed,
        isBlessed,
        playerId: player.id,
        playerName: player.name,
        timestamp: Date.now(),
      },
      notification:
        segment.collectedFragments.length > 0
          ? {
              text: `${player.name} a collecté ${segment.collectedFragments
                .map((id) => `${FRAGMENTS[id]?.emoji} ${FRAGMENTS[id]?.name}`)
                .join(', ')} au passage !`,
              icon: '💎',
              playerName: player.name,
              type: 'success',
              timestamp: Date.now(),
            }
          : state.notification,
    };

    nextState = GameEngine.checkAndSpawnRitualFire(nextState);
    return nextState;
  }

  /**
   * Appelé lorsqu'un joueur choisit une branche à une intersection pendant son déplacement.
   * Consomme 1 pas pour aller sur chosenPosition, puis poursuit automatiquement le chemin pour les pas restants.
   */
  public static handleChoosePath(
    state: GameState,
    chosenPosition: number
  ): GameState {
    const pending = state.pendingMovement;
    if (!pending || pending.stepsRemaining <= 0) return state;
    if (!pending.availableNextPositions.includes(chosenPosition)) return state;

    const playerIndex = state.players.findIndex(
      (p) => p.id === pending.playerId
    );
    if (playerIndex === -1) return state;

    const player: Player = {
      ...state.players[playerIndex],
      fragmentIds: [...state.players[playerIndex].fragmentIds],
    };

    const previousPosition = player.position;
    player.position = chosenPosition;
    player.lastDirectionPosition = previousPosition;

    let passedThroughShop = pending.passedThroughShop;
    const collectedFragments = [...pending.collectedFragments];

    // Vérifier les effets de PASSAGE sur chosenPosition (qui consomme 1 pas)
    const fragIdOnChosen = state.fragmentMap[chosenPosition];
    if (
      fragIdOnChosen &&
      !player.isBlockedFromFragments &&
      !player.fragmentIds.includes(fragIdOnChosen)
    ) {
      player.fragmentIds.push(fragIdOnChosen);
      player.fragments = player.fragmentIds.length;
      collectedFragments.push(fragIdOnChosen);
    }

    if (SPECIAL_POSITIONS.SHOPS.includes(chosenPosition)) {
      passedThroughShop = true;
    }

    const remainingAfterChoice = pending.stepsRemaining - 1;

    // Continuer l'avancement pour les pas restants
    const segment = GameEngine.buildMovementSegment(
      state,
      player,
      chosenPosition,
      remainingAfterChoice,
      previousPosition,
      passedThroughShop,
      collectedFragments
    );

    const updatedPlayers = [...state.players];
    updatedPlayers[playerIndex] = segment.updatedPlayer;

    const fullPathSegment = [chosenPosition, ...segment.pathSegment];

    const updatedPending: PendingMovement = {
      ...pending,
      pathSegment: fullPathSegment,
      stepsRemaining: segment.stepsRemaining,
      availableNextPositions: segment.availableNextPositions,
      cameFrom: segment.cameFrom,
      passedThroughShop: segment.passedThroughShop,
      collectedFragments: segment.collectedFragments,
      animationStepId: Date.now(),
    };

    let nextState: GameState = {
      ...state,
      players: updatedPlayers,
      pendingMovement: updatedPending,
      notification:
        segment.collectedFragments.length > pending.collectedFragments.length
          ? {
              text: `${player.name} a collecté ${
                FRAGMENTS[
                  segment.collectedFragments[
                    segment.collectedFragments.length - 1
                  ]
                ]?.emoji
              } ${
                FRAGMENTS[
                  segment.collectedFragments[
                    segment.collectedFragments.length - 1
                  ]
                ]?.name
              } !`,
              icon: '💎',
              playerName: player.name,
              type: 'success',
              timestamp: Date.now(),
            }
          : state.notification,
    };

    nextState = GameEngine.checkAndSpawnRitualFire(nextState);
    return nextState;
  }

  /**
   * Finalise le déplacement une fois que tous les pas ont été consommés (stepsRemaining === 0).
   * Applique les effets d'ARRIVÉE (pièges, case 25/26, boutique, Poco del Muerte, Rituel du Feu, Mini-jeu).
   */
  public static completeMovement(state: GameState): GameState {
    const pending = state.pendingMovement;
    if (!pending || pending.stepsRemaining > 0) return state;

    const playerIndex = state.players.findIndex(
      (p) => p.id === pending.playerId
    );
    if (playerIndex === -1) return state;

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      fragmentIds: [...p.fragmentIds],
    }));
    const player = updatedPlayers[playerIndex];
    player.hasPlayedTurn = true;

    const finalPosition = player.position;
    let notification = state.notification;
    let status = state.status;
    let winnerId = state.winnerId;
    let rankings = state.rankings;
    let activePocoRoulette = state.activePocoRoulette;
    let activeMiniGame = state.activeMiniGame;
    let shopOpenForPlayerId: string | null = null;

    // 1. Pièges sur la case finale (restent actifs toute la partie !)
    const trapsAtPosition = state.traps.filter(
      (t) => t.position === finalPosition
    );
    for (const trap of trapsAtPosition) {
      if (trap.cardEffect === 'trap_coin') {
        const stolen = Math.min(1, player.coins);
        player.coins -= stolen;
        const owner = updatedPlayers.find(
          (p) => p.id === trap.placedByPlayerId
        );
        if (owner && stolen > 0 && owner.id !== player.id) {
          owner.coins += stolen;
        }
        notification = {
          text: `🥷🏿 Piège à pièce déclenché sur la case ${finalPosition} ! ${player.name} perd 1 🪙 au profit de ${trap.placedByPlayerName} !`,
          icon: '🥷🏿',
          playerName: player.name,
          type: 'danger',
          timestamp: Date.now(),
        };
      } else if (trap.cardEffect === 'cursed_dice_trap') {
        player.cursedDice = true;
        notification = {
          text: `👹 Piège Dé Maudit déclenché sur la case ${finalPosition} ! Le prochain dé de ${player.name} sera limité à 3 !`,
          icon: '👹',
          playerName: player.name,
          type: 'danger',
          timestamp: Date.now(),
        };
      }
    }

    // 2. Vérification Cases 25 et 26 (Sanctuaire des Toros enflammés)
    if (finalPosition === 25) {
      if (player.fragmentIds.length < 4) {
        const missing = 4 - player.fragmentIds.length;
        player.position = 0;
        player.lastDirectionPosition = null;
        notification = {
          text: `❌ Fragments manquants (${missing} manquant${
            missing > 1 ? 's' : ''
          }) ! ${player.name} est renvoyé au Départ (case 0) !`,
          icon: '🔄',
          playerName: player.name,
          type: 'danger',
          timestamp: Date.now(),
        };
      } else {
        notification = {
          text: `✅ ${player.name} possède les 4 Fragments Élémentaires ! La porte du Sanctuaire (case 26) est ouverte !`,
          icon: '🎉',
          playerName: player.name,
          type: 'success',
          timestamp: Date.now(),
        };
      }
    } else if (finalPosition === 26) {
      if (player.fragmentIds.length < 4) {
        const missing = 4 - player.fragmentIds.length;
        player.position = 0;
        player.lastDirectionPosition = null;
        notification = {
          text: `❌ Fragments manquants (${missing} manquant${
            missing > 1 ? 's' : ''
          }) ! ${player.name} est renvoyé au Départ (case 0) !`,
          icon: '🔄',
          playerName: player.name,
          type: 'danger',
          timestamp: Date.now(),
        };
      } else {
        // 🏆 VICTOIRE !
        status = 'gameover';
        winnerId = player.id;
        rankings = GameEngine.computeRankings(updatedPlayers);
        notification = {
          text: `🏆 VICTOIRE ! ${player.name} entre dans le Sanctuaire des Toros enflammés avec les 4 Fragments !`,
          icon: '🏆',
          playerName: player.name,
          type: 'success',
          timestamp: Date.now(),
        };
      }
    }

    // Si la partie est gagnée, on s'arrête là
    if (status === 'gameover') {
      return {
        ...state,
        status,
        players: updatedPlayers,
        pendingMovement: null,
        winnerId,
        rankings,
        notification,
      };
    }

    // 3. Ouverture de la Boutique si traversée ou atteinte (29 ou 78)
    if (pending.passedThroughShop && !player.isBot) {
      shopOpenForPlayerId = player.id;
    } else if (pending.passedThroughShop && player.isBot) {
      // Le bot achète automatiquement une carte s'il a assez de pièces
      const affordable = CARDS_DATA.filter(
        (c) =>
          c.price <= player.coins &&
          !(c.isUniquePerGame && state.hasExplosion)
      );
      if (affordable.length > 0) {
        const chosenCard =
          affordable[Math.floor(Math.random() * affordable.length)];
        player.coins -= chosenCard.price;
        player.cards.push(chosenCard);
      }
    }

    // 4. Effets de cases spéciales à l'arrivée (Poco del Muerte, Rituel du Feu, Mini-jeu)
    let nextState: GameState = {
      ...state,
      status,
      players: updatedPlayers,
      pendingMovement: null,
      shopOpenForPlayerId,
      activePocoRoulette,
      activeMiniGame,
      notification,
    };

    nextState = GameEngine.checkAndSpawnRitualFire(nextState);

    // Si la boutique est ouverte pour un joueur humain, les effets d'arrivée (ou fin de tour) se déclencheront à la fermeture de la boutique
    if (shopOpenForPlayerId) {
      return nextState;
    }

    return GameEngine.triggerLandingTileEventOrAdvanceTurn(
      nextState,
      player.id,
      finalPosition
    );
  }

  /**
   * Déclenche l'événement de la case d'arrivée (67 Poco del Muerte, Rituel du Feu, Mini-Jeu)
   * ou passe au tour suivant s'il n'y a pas d'événement bloquant.
   */
  public static triggerLandingTileEventOrAdvanceTurn(
    state: GameState,
    playerId: string,
    finalPosition: number
  ): GameState {
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return GameEngine.handleNextTurn(state);

    // 💀 Case 67 : Poco del Muerte
    if (finalPosition === SPECIAL_POSITIONS.POCO_DEL_MUERTE) {
      const effects: PocoDelMurteEffectType[] = [
        'apocalypse_toros',
        'renversement_destin',
        'vortex_matcho',
        'explosion_cristal',
        'dechainement_feu',
      ];
      const selectedEffect =
        effects[Math.floor(Math.random() * effects.length)];

      return {
        ...state,
        status: 'poco_roulette',
        activePocoRoulette: {
          triggeredByPlayerId: player.id,
          triggeredByPlayerName: player.name,
          selectedEffect,
          startedAt: Date.now(),
        },
        notification: {
          text: `💀 ${player.name} est tombé dans le POCO DEL MUERTE ! La roue du destin tourne...`,
          icon: '💀',
          playerName: player.name,
          type: 'danger',
          timestamp: Date.now(),
        },
      };
    }

    // 🌋 Case Rituel du Feu (si le joueur a 3 fragments et n'a pas encore tenté le rituel)
    if (
      state.ritualFirePosition !== null &&
      finalPosition === state.ritualFirePosition &&
      player.fragmentIds.length === 3 &&
      !player.ritualFireUsed
    ) {
      const initialReady: Record<string, boolean> = {};
      state.players.forEach((p) => {
        if (p.isBot) initialReady[p.id] = true;
      });

      return {
        ...state,
        status: 'minigame',
        activeMiniGame: {
          type: 'memory_ritual',
          title: '🌋 Rituel du Feu Sacré',
          description: `${player.name} tente le Rituel du Feu ! S'il réussit les 3 rondes, il obtient son 4e fragment. S'il échoue, il en perd un !`,
          phase: 'briefing',
          startedAt: Date.now(),
          participants: state.players.map((p) => p.id),
          ready: initialReady,
          scores: {},
          finished: {},
          isRitualFire: true,
          ritualTriggerPlayerId: player.id,
        },
        notification: {
          text: `🌋 ${player.name} déclenche le RITUEL DU FEU pour tenter d'obtenir son 4e fragment !`,
          icon: '🌋',
          playerName: player.name,
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    // 🎮 Case Mini-Jeu (3, 13, 42, 52, 63)
    if (SPECIAL_POSITIONS.MINIGAMES.includes(finalPosition)) {
      const pool = MULTIPLAYER_ROULETTE_CATALOG;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      const initialReady: Record<string, boolean> = {};
      state.players.forEach((p) => {
        if (p.isBot) initialReady[p.id] = true;
      });

      return {
        ...state,
        status: 'minigame',
        activeMiniGame: {
          type: chosen.type,
          title: chosen.title,
          description: chosen.description,
          phase: 'roulette',
          startedAt: Date.now(),
          participants: state.players.map((p) => p.id),
          ready: initialReady,
          scores: {},
          finished: {},
          isRitualFire: false,
          mapIndex: Math.floor(Math.random() * 3),
        },
        notification: {
          text: `🎰 Case Mini-Jeu ! Tirage au sort en cours...`,
          icon: '🎰',
          playerName: player.name,
          type: 'info',
          timestamp: Date.now(),
        },
      };
    }

    // ⚔️ Case Duel 1v1 (6, 46, 84)
    if (SPECIAL_POSITIONS.DUELS.includes(finalPosition)) {
      const otherPlayers = state.players.filter((p) => p.id !== player.id);
      if (otherPlayers.length === 0) {
        return GameEngine.handleNextTurn(state);
      }

      // Si le joueur est un Bot ou s'il n'y a qu'un seul adversaire possible, lancer directement le Duel 1v1
      if (player.isBot || otherPlayers.length === 1) {
        const sortedOpponents = [...otherPlayers].sort(
          (a, b) => b.coins + b.cards.length * 2 - (a.coins + a.cards.length * 2)
        );
        const targetOpponent = sortedOpponents[0];
        return GameEngine.handleChooseDuelOpponent(
          {
            ...state,
            pendingDuelChoice: {
              challengerId: player.id,
              challengerName: player.name,
              position: finalPosition,
            },
          },
          targetOpponent.id
        );
      }

      // Sinon, ouvrir le sélecteur d'adversaire 1v1 pour le joueur humain
      return {
        ...state,
        pendingDuelChoice: {
          challengerId: player.id,
          challengerName: player.name,
          position: finalPosition,
        },
        notification: {
          text: `⚔️ ${player.name} s'arrête sur une Case 1v1 et choisit son adversaire !`,
          icon: '⚔️',
          playerName: player.name,
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    // Sinon, fin du tour automatique -> passage au joueur suivant
    return GameEngine.handleNextTurn(state);
  }

  /**
   * Lance le Duel 1v1 entre le challenger (tombé sur la case ⚔️) et l'adversaire choisi.
   */
  public static handleChooseDuelOpponent(
    state: GameState,
    opponentId: string
  ): GameState {
    const pendingDuel = state.pendingDuelChoice;
    const challengerId = pendingDuel?.challengerId || state.currentTurnPlayerId;
    const challenger = state.players.find((p) => p.id === challengerId);
    const opponent = state.players.find((p) => p.id === opponentId);

    if (!challenger || !opponent || challenger.id === opponent.id) {
      return GameEngine.handleNextTurn({
        ...state,
        pendingDuelChoice: null,
      });
    }

    const duelMeta =
      DUEL_MINIGAME_CATALOG[Math.floor(Math.random() * DUEL_MINIGAME_CATALOG.length)];

    const participants = [challenger.id, opponent.id];
    const initialReady: Record<string, boolean> = {};
    if (challenger.isBot) initialReady[challenger.id] = true;
    if (opponent.isBot) initialReady[opponent.id] = true;

    const bothBots = Boolean(challenger.isBot && opponent.isBot);

    return {
      ...state,
      status: 'minigame',
      pendingDuelChoice: null,
      activeMiniGame: {
        type: duelMeta.type,
        title: `⚔️ Duel 1v1 : ${challenger.name} VS ${opponent.name}`,
        description: `${challenger.name} défie ${opponent.name} en 1 contre 1 ! ${duelMeta.description}`,
        phase: bothBots ? 'playing' : 'briefing',
        startedAt: Date.now(),
        participants,
        ready: initialReady,
        scores: {},
        finished: {},
        isRitualFire: false,
        isDuel: true,
        duelChallengerId: challenger.id,
        duelOpponentId: opponent.id,
        mapIndex: Math.floor(Math.random() * 3),
      },
      notification: {
        text: `⚔️ DUEL 1V1 ! ${challenger.name} défie ${opponent.name} au ${duelMeta.title} !`,
        icon: '⚔️',
        playerName: challenger.name,
        type: 'warning',
        timestamp: Date.now(),
      },
    };
  }

  /**
   * Ferme la boutique ouverte au passage et poursuit les effets d'arrivée ou passe au tour suivant.
   */
  public static handleCloseShop(state: GameState): GameState {
    const playerId = state.shopOpenForPlayerId;
    if (!playerId) return state;

    const player = state.players.find((p) => p.id === playerId);
    const clearedState: GameState = {
      ...state,
      shopOpenForPlayerId: null,
    };

    if (!player || !player.hasPlayedTurn) {
      return clearedState;
    }

    return GameEngine.triggerLandingTileEventOrAdvanceTurn(
      clearedState,
      player.id,
      player.position
    );
  }

  /**
   * Applique l'effet global de la roulette Poco del Muerte (Case 67) et passe au tour suivant.
   */
  public static handleResolvePocoRoulette(state: GameState): GameState {
    const session = state.activePocoRoulette;
    if (!session) return state;

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      fragmentIds: [...p.fragmentIds],
    }));
    const effect = session.selectedEffect;
    const effectMeta = POCO_EFFECTS[effect];

    switch (effect) {
      case 'apocalypse_toros': {
        // Chaque joueur perd 1 fragment au hasard
        for (const p of updatedPlayers) {
          if (p.fragmentIds.length > 0) {
            const randIdx = Math.floor(Math.random() * p.fragmentIds.length);
            p.fragmentIds.splice(randIdx, 1);
            p.fragments = p.fragmentIds.length;
          }
        }
        break;
      }

      case 'renversement_destin': {
        // Échange circulaire des positions
        if (updatedPlayers.length > 1) {
          const oldPositions = updatedPlayers.map((p) => p.position);
          for (let i = 0; i < updatedPlayers.length; i++) {
            updatedPlayers[i].position =
              oldPositions[(i + 1) % updatedPlayers.length];
            updatedPlayers[i].lastDirectionPosition = null;
          }
        }
        break;
      }

      case 'vortex_matcho': {
        // Téléportation de tous les joueurs sur une même case aléatoire valide
        const destroyedSet = new Set(state.destroyedPositions);
        const validPositions = Object.values(BOARD_NODES)
          .filter(
            (n) =>
              n.position !== 0 &&
              n.position !== 25 &&
              n.position !== 26 &&
              n.position !== 67 &&
              !destroyedSet.has(n.position)
          )
          .map((n) => n.position);
        const targetPos =
          validPositions[Math.floor(Math.random() * validPositions.length)] || 0;
        for (const p of updatedPlayers) {
          p.position = targetPos;
          p.lastDirectionPosition = null;
        }
        break;
      }

      case 'explosion_cristal': {
        // Tous les fragments détruits sauf 1 au hasard par joueur
        for (const p of updatedPlayers) {
          if (p.fragmentIds.length > 1) {
            const keepIdx = Math.floor(Math.random() * p.fragmentIds.length);
            p.fragmentIds = [p.fragmentIds[keepIdx]];
            p.fragments = 1;
          }
        }
        break;
      }

      case 'dechainement_feu': {
        // Échange circulaire des inventaires de fragments
        if (updatedPlayers.length > 1) {
          const oldFragments = updatedPlayers.map((p) => [...p.fragmentIds]);
          for (let i = 0; i < updatedPlayers.length; i++) {
            updatedPlayers[i].fragmentIds =
              oldFragments[(i + 1) % updatedPlayers.length];
            updatedPlayers[i].fragments = updatedPlayers[i].fragmentIds.length;
          }
        }
        break;
      }
    }

    let nextState: GameState = {
      ...state,
      status: 'playing',
      players: updatedPlayers,
      activePocoRoulette: undefined,
      notification: {
        text: `💀 ${effectMeta.emoji} ${effectMeta.name} : ${effectMeta.description}`,
        icon: effectMeta.emoji,
        type: 'danger',
        timestamp: Date.now(),
      },
    };

    nextState = GameEngine.checkAndSpawnRitualFire(nextState);
    return GameEngine.handleNextTurn(nextState);
  }

  /**
   * Passe de la roulette de mini-jeu à l'écran des règles & démo vidéo ('briefing').
   */
  public static handleStartMiniGameAfterRoulette(state: GameState): GameState {
    if (!state.activeMiniGame) return state;
    const ready: Record<string, boolean> = {
      ...(state.activeMiniGame.ready || {}),
    };
    state.players.forEach((p) => {
      if (p.isBot) ready[p.id] = true;
    });

    return {
      ...state,
      activeMiniGame: {
        ...state.activeMiniGame,
        phase: 'briefing',
        ready,
        startedAt: Date.now(),
      },
    };
  }

  /**
   * Marque un joueur comme "Prêt" sur l'écran des règles du mini-jeu.
   * Dès que tous les joueurs sont prêts, passe à la phase 'playing' (qui lance le décompte 3-2-1-GO).
   */
  public static handlePlayerReadyForMiniGame(
    state: GameState,
    playerId: string
  ): GameState {
    if (!state.activeMiniGame) return state;

    const ready: Record<string, boolean> = {
      ...(state.activeMiniGame.ready || {}),
      [playerId]: true,
    };

    for (const p of state.players) {
      if (p.isBot) {
        ready[p.id] = true;
      }
    }

    const allReady = state.activeMiniGame.participants.every(
      (id) => ready[id]
    );

    return {
      ...state,
      activeMiniGame: {
        ...state.activeMiniGame,
        ready,
        phase: allReady ? 'playing' : state.activeMiniGame.phase,
        startedAt: allReady ? Date.now() : state.activeMiniGame.startedAt,
      },
    };
  }

  /**
   * Enregistre le score d'un joueur au mini-jeu et affiche l'écran des résultats quand tout le monde a fini.
   */
  public static handleSubmitMiniGameScore(
    state: GameState,
    playerId: string,
    score: number
  ): GameState {
    if (!state.activeMiniGame || state.activeMiniGame.phase === 'results') {
      return state;
    }

    const session = {
      ...state.activeMiniGame,
      scores: { ...state.activeMiniGame.scores, [playerId]: score },
      finished: { ...state.activeMiniGame.finished, [playerId]: true },
    };

    // Scores de rang déterministes pour road_drift_duel : 1er (1000), 2e (750), 3e (500), 4e (300)
    const driftTierScores = [1000, 750, 500, 300, 200];
    const takenDriftScores = Object.values(session.scores);
    const availableDriftScores = driftTierScores.filter((s) => !takenDriftScores.includes(s));

    // Faire jouer les bots participants automatiquement
    for (const p of state.players) {
      if (
        p.isBot &&
        session.participants.includes(p.id) &&
        !session.finished[p.id]
      ) {
        session.scores[p.id] =
          session.type === 'basket_duel'
            ? Math.floor(Math.random() * 8) + 6
            : session.type === 'pong_duel'
            ? (score >= 2 ? Math.floor(Math.random() * 2) : 2)
            : session.type === 'penalty_duel'
            ? (score >= 2 ? Math.floor(Math.random() * 2) : 3)
            : session.type === 'snake_royale'
            ? (score >= 10000
                ? Math.floor(Math.random() * 12) + 3 // Le joueur est le survivant (1er 👑), les bots sont classés par leurs pommes (3 à 14 🍎)
                : (Math.random() < 0.45 ? 10000 + Math.floor(Math.random() * 8) + 2 : Math.max(0, score - Math.floor(Math.random() * 4) - 1)))
            : session.type === 'impulse_tag'
            ? Math.floor(Math.random() * 70) + 30 // score basé sur la survie
            : session.type === 'perfect_stop'
            ? 10000 - (Math.floor(Math.random() * 800) + 450) // Écart cumulé bot entre 0.45s et 1.25s (sur 5s + 10s + 15s)
            : session.type === 'push_battle'
            ? Math.floor(Math.random() * 80) + 35
            : session.type === 'tank_battle'
            ? Math.floor(Math.random() * 85) + 30
            : session.type === 'road_drift_duel'
            ? (availableDriftScores.shift() ?? 150)
            : session.type === 'sprint'
            ? Math.floor(Math.random() * 350) + 550
            : session.type === 'colorhunt'
            ? Math.floor(Math.random() * 220) + 240
            : session.type === 'synchro'
            ? Math.floor(Math.random() * 3) * 100 + 100
            : Math.floor(Math.random() * 65) + 25;
        session.finished[p.id] = true;
      }
    }

    const allFinished = session.participants.every((id) => session.finished[id]);
    if (!allFinished) {
      return {
        ...state,
        activeMiniGame: session,
      };
    }

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      cards: [...p.cards],
      fragmentIds: [...p.fragmentIds],
    }));

    // ⚔️ Cas particulier : Duel 1v1
    if (session.isDuel && session.duelChallengerId && session.duelOpponentId) {
      const challenger = updatedPlayers.find(
        (p) => p.id === session.duelChallengerId
      );
      const opponent = updatedPlayers.find(
        (p) => p.id === session.duelOpponentId
      );

      let duelSummary = '⚔️ Duel 1v1 terminé !';
      const rewardsMap: Record<string, number> = {};

      if (challenger && opponent) {
        const cScore = session.scores[challenger.id] || 0;
        const oScore = session.scores[opponent.id] || 0;
        const winner = cScore >= oScore ? challenger : opponent;
        const loser = cScore >= oScore ? opponent : challenger;
        const wScore = Math.max(cScore, oScore);
        const lScore = Math.min(cScore, oScore);

        const stolenCoins = Math.min(2, loser.coins);
        loser.coins -= stolenCoins;
        const totalCoinGain = stolenCoins > 0 ? stolenCoins + 1 : 2;
        winner.coins += totalCoinGain;

        let stolenCardName: string | null = null;
        if (stolenCoins === 0 && loser.cards.length > 0) {
          const randCardIdx = Math.floor(Math.random() * loser.cards.length);
          const [stolenCard] = loser.cards.splice(randCardIdx, 1);
          winner.cards.push(stolenCard);
          stolenCardName = `${stolenCard.emoji} ${stolenCard.name}`;
        }

        rewardsMap[winner.id] = totalCoinGain;
        rewardsMap[loser.id] = -stolenCoins;

        duelSummary = stolenCardName
          ? `⚔️ ${winner.name} terrasse ${loser.name} (${wScore} à ${lScore}) et lui vole la carte ${stolenCardName} (+${totalCoinGain} 🪙) !`
          : stolenCoins > 0
          ? `⚔️ ${winner.name} remporte le Duel 1v1 contre ${loser.name} (${wScore} à ${lScore}) et lui vole ${stolenCoins} 🪙 (+1 🪙 bonus) !`
          : `⚔️ ${winner.name} remporte le Duel 1v1 contre ${loser.name} (${wScore} à ${lScore}) et gagne +${totalCoinGain} 🪙 !`;
      }

      return {
        ...state,
        status: 'minigame',
        players: updatedPlayers,
        activeMiniGame: {
          ...session,
          phase: 'results',
          rewards: rewardsMap,
          resultSummary: duelSummary,
        },
        notification: {
          text: duelSummary,
          icon: '⚔️',
          type: 'success',
          timestamp: Date.now(),
        },
      };
    }

    // 🌋 Cas particulier : Rituel du Feu
    if (session.isRitualFire && session.ritualTriggerPlayerId) {
      const triggerPlayer = updatedPlayers.find(
        (p) => p.id === session.ritualTriggerPlayerId
      );
      let ritualFirePosition = state.ritualFirePosition;
      let notificationText = '';

      if (triggerPlayer) {
        const wonRitual = (session.scores[triggerPlayer.id] || 0) >= 100;
        if (wonRitual) {
          const missingId = [1, 2, 3, 4].find(
            (id) => !triggerPlayer.fragmentIds.includes(id)
          );
          if (missingId) {
            triggerPlayer.fragmentIds.push(missingId);
            triggerPlayer.fragments = triggerPlayer.fragmentIds.length;
          }
          ritualFirePosition = null; // Le Rituel du Feu disparaît après réussite
          notificationText = `🌋🔥 INCROYABLE ! ${triggerPlayer.name} a triomphé du Rituel du Feu et obtient son 4e Fragment !`;
        } else {
          triggerPlayer.ritualFireUsed = true;
          if (triggerPlayer.fragmentIds.length > 0) {
            const lostIdx = Math.floor(
              Math.random() * triggerPlayer.fragmentIds.length
            );
            const lostId = triggerPlayer.fragmentIds.splice(lostIdx, 1)[0];
            triggerPlayer.fragments = triggerPlayer.fragmentIds.length;
            notificationText = `🌋💀 Échec au Rituel du Feu ! ${triggerPlayer.name} perd son ${FRAGMENTS[lostId]?.name} !`;
          } else {
            notificationText = `🌋💀 Échec au Rituel du Feu pour ${triggerPlayer.name} !`;
          }
        }
      }

      return {
        ...state,
        status: 'minigame',
        players: updatedPlayers,
        ritualFirePosition,
        activeMiniGame: {
          ...session,
          phase: 'results',
          resultSummary: notificationText,
        },
        notification: {
          text: notificationText,
          icon: '🌋',
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    // 🏆 Mini-jeu classique : Classement et distribution des pièces (+3 🪙, +2 🪙, +1 🪙)
    const sortedIds = [...session.participants].sort(
      (a, b) => (session.scores[b] || 0) - (session.scores[a] || 0)
    );

    const rewardsList = [3, 2, 1];
    const rewardsMap: Record<string, number> = {};
    const summaryParts: string[] = [];

    sortedIds.forEach((id, idx) => {
      const reward = rewardsList[idx] || 0;
      rewardsMap[id] = reward;
      const p = updatedPlayers.find((pl) => pl.id === id);
      if (p) {
        if (reward > 0) {
          p.coins += reward;
          const scoreDetail =
            session.type === 'perfect_stop'
              ? `Écart ${Math.max(0, (10000 - (session.scores[id] || 0)) / 1000).toFixed(2)}s`
              : session.type === 'snake_royale'
              ? `${session.scores[id] || 0} 🍎`
              : `${session.scores[id] || 0} pts`;
          summaryParts.push(`${idx + 1}er ${p.name} (${scoreDetail}) (+${reward} 🪙)`);
        }
      }
    });

    const summaryText = `🏆 Résultats ${session.title} : ${summaryParts.join(' • ')}`;

    return {
      ...state,
      status: 'minigame',
      players: updatedPlayers,
      activeMiniGame: {
        ...session,
        phase: 'results',
        rewards: rewardsMap,
        resultSummary: summaryText,
      },
      notification: {
        text: summaryText,
        icon: '🎮',
        type: 'success',
        timestamp: Date.now(),
      },
    };
  }

  /**
   * Ferme l'écran des résultats du mini-jeu et passe au tour suivant sur le plateau.
   */
  public static handleCloseMiniGameResults(state: GameState): GameState {
    if (!state.activeMiniGame) return state;
    const summary = state.activeMiniGame.resultSummary;
    const nextState: GameState = {
      ...state,
      status: 'playing',
      activeMiniGame: undefined,
    };
    const afterTurn = GameEngine.handleNextTurn(nextState);
    if (summary) {
      return {
        ...afterTurn,
        notification: {
          text: summary,
          icon: '🏆',
          type: 'success',
          timestamp: Date.now(),
        },
      };
    }
    return afterTurn;
  }

  /**
   * Achat d'une carte dans la boutique (max 3 cartes en main comme sur mobile).
   */
  public static handleBuyCard(
    state: GameState,
    playerId: string,
    cardId: string
  ): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    const card = CARDS_DATA.find((c) => c.id === cardId);
    if (!card) return state;

    if (card.isUniquePerGame && state.hasExplosion) {
      return {
        ...state,
        notification: {
          text: `⚠️ La carte Explosion a déjà été utilisée dans cette partie !`,
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    const player = {
      ...state.players[playerIndex],
      cards: [...state.players[playerIndex].cards],
    };

    if (player.coins < card.price) return state;

    player.coins -= card.price;
    player.cards.push({ ...card, id: `${card.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` });

    const updatedPlayers = [...state.players];
    updatedPlayers[playerIndex] = player;

    return {
      ...state,
      players: updatedPlayers,
      notification: {
        text: `🛒 ${player.name} a acheté ${card.emoji} ${card.name} !`,
        icon: card.emoji,
        playerName: player.name,
        type: 'info',
        timestamp: Date.now(),
      },
    };
  }

  /**
   * Utilisation de l'une des 14 cartes du jeu.
   */
  public static handleUseCard(
    state: GameState,
    playerId: string,
    cardId: string,
    targetPlayerId?: string,
    stealDiceRoll?: number
  ): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      cards: [...p.cards],
      fragmentIds: [...p.fragmentIds],
    }));
    const player = updatedPlayers[playerIndex];

    const cardIndex = player.cards.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) return state;

    const card = player.cards[cardIndex];

    // Vérifier la validité avant de consommer la carte
    if (
      (card.effectType === 'trap_coin' ||
        card.effectType === 'cursed_dice_trap') &&
      (player.position === 0 ||
        player.position === 25 ||
        player.position === 26 ||
        SPECIAL_POSITIONS.FRAGMENTS.includes(player.position) ||
        SPECIAL_POSITIONS.PORTALS.includes(player.position))
    ) {
      return {
        ...state,
        notification: {
          text: `⚠️ Impossible de poser un piège sur cette case spéciale !`,
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    // Retirer la carte de l'inventaire
    player.cards.splice(cardIndex, 1);

    let traps = [...state.traps];
    let fragmentMap = { ...state.fragmentMap };
    let hasExplosion = state.hasExplosion;
    let destroyedPositions = [...state.destroyedPositions];
    let blockedPaths = { ...state.blockedPaths };
    let activeBanquo = state.activeBanquo;
    let notificationText = `${player.name} utilise ${card.emoji} ${card.name} !`;
    let notificationType: 'info' | 'success' | 'danger' | 'warning' = 'info';

    switch (card.effectType) {
      case 'coins': {
        player.coins += 3;
        notificationText = `🪙 ${player.name} utilise Pièce et gagne +3 🪙 !`;
        notificationType = 'success';
        break;
      }

      case 'blessed_dice': {
        player.blessedDice = true;
        notificationText = `✨ ${player.name} active Dé Bénit (2 dés cumulés au prochain lancer) !`;
        notificationType = 'success';
        break;
      }

      case 'sprint': {
        player.sprintBoost = true;
        notificationText = `🏃 ${player.name} active Sprint (+3 au prochain lancer de dé) !`;
        notificationType = 'success';
        break;
      }

      case 'cursed_dice_player': {
        const target = updatedPlayers.find((p) => p.id === targetPlayerId);
        if (target) {
          target.cursedDice = true;
          notificationText = `💣 ${player.name} maudit le dé de ${target.name} (limité à 1-3) !`;
          notificationType = 'danger';
        }
        break;
      }

      case 'block_player': {
        const target = updatedPlayers.find((p) => p.id === targetPlayerId);
        if (target) {
          target.isBlocked = true;
          notificationText = `🌪️ Tornade de sable ! ${target.name} passera son prochain tour !`;
          notificationType = 'warning';
        }
        break;
      }

      case 'trap_coin': {
        traps.push({
          position: player.position,
          cardEffect: 'trap_coin',
          placedByPlayerId: player.id,
          placedByPlayerName: player.name,
        });
        notificationText = `🕷️ ${player.name} a posé un Piège Pièce sur la case ${player.position} !`;
        notificationType = 'warning';
        break;
      }

      case 'cursed_dice_trap': {
        traps.push({
          position: player.position,
          cardEffect: 'cursed_dice_trap',
          placedByPlayerId: player.id,
          placedByPlayerName: player.name,
        });
        notificationText = `💣 ${player.name} a posé un Piège Dé Maudit sur la case ${player.position} !`;
        notificationType = 'warning';
        break;
      }

      case 'trap_storm': {
        const occupied = new Set(traps.map((t) => t.position));
        const destroyedSet = new Set(destroyedPositions);
        const candidates = Object.values(BOARD_NODES)
          .filter(
            (n) =>
              n.type === 'normal' &&
              n.position !== 0 &&
              n.position !== 25 &&
              n.position !== 26 &&
              !occupied.has(n.position) &&
              !destroyedSet.has(n.position)
          )
          .map((n) => n.position);

        const placedAt: number[] = [];
        for (let i = 0; i < 3 && candidates.length > 0; i++) {
          const idx = Math.floor(Math.random() * candidates.length);
          const pos = candidates.splice(idx, 1)[0];
          traps.push({
            position: pos,
            cardEffect: 'trap_coin',
            placedByPlayerId: player.id,
            placedByPlayerName: player.name,
          });
          placedAt.push(pos);
        }
        notificationText = `⚡ Tempête de piège ! ${player.name} a semé 3 pièges sur les cases ${placedAt.join(', ')} !`;
        notificationType = 'warning';
        break;
      }

      case 'teleport_random': {
        const others = updatedPlayers.filter((p) => p.id !== player.id);
        if (others.length > 0) {
          const randTarget = others[Math.floor(Math.random() * others.length)];
          const tempPos = player.position;
          player.position = randTarget.position;
          randTarget.position = tempPos;
          player.lastDirectionPosition = null;
          randTarget.lastDirectionPosition = null;
          notificationText = `🔄 Téléportation Aléatoire ! ${player.name} échange sa place avec ${randTarget.name} !`;
        }
        break;
      }

      case 'teleport_target': {
        const target = updatedPlayers.find((p) => p.id === targetPlayerId);
        if (target && target.id !== player.id) {
          const tempPos = player.position;
          player.position = target.position;
          target.position = tempPos;
          player.lastDirectionPosition = null;
          target.lastDirectionPosition = null;
          notificationText = `🎯 Téléportation Ciblée ! ${player.name} échange sa place avec ${target.name} !`;
        }
        break;
      }

      case 'steal_fragment': {
        const target = updatedPlayers.find((p) => p.id === targetPlayerId);
        if (target) {
          // 20% de chance d'obtenir un 6 comme dans StealFragmentDialog mobile
          const roll =
            stealDiceRoll ??
            (Math.random() < 0.2 ? 6 : Math.floor(Math.random() * 5) + 1);
          const stealable = target.fragmentIds.filter(
            (id) => !player.fragmentIds.includes(id)
          );
          if (roll === 6 && stealable.length > 0) {
            const stolenId =
              stealable[Math.floor(Math.random() * stealable.length)];
            target.fragmentIds = target.fragmentIds.filter(
              (id) => id !== stolenId
            );
            target.fragments = target.fragmentIds.length;
            player.fragmentIds.push(stolenId);
            player.fragments = player.fragmentIds.length;
            notificationText = `🎁 [Dé : 6] Vol réussi ! ${player.name} dérobe le ${FRAGMENTS[stolenId]?.emoji} ${FRAGMENTS[stolenId]?.name} à ${target.name} !`;
            notificationType = 'success';
          } else {
            notificationText = `🎁 [Dé : ${roll}] Échec du vol de fragment contre ${target.name} (il fallait faire 6) !`;
            notificationType = 'warning';
          }
        }
        break;
      }

      case 'explosion': {
        hasExplosion = true;
        destroyedPositions = [...SPECIAL_POSITIONS.EXPLOSION_DESTROYED];
        blockedPaths = {
          0: [40, 54],
          51: [52],
          43: [42],
        };
        const sentBackNames: string[] = [];
        for (const p of updatedPlayers) {
          if (destroyedPositions.includes(p.position)) {
            p.position = 0;
            p.lastDirectionPosition = null;
            sentBackNames.push(p.name);
          }
        }
        notificationText = `💥 EXPLOSION CATACLYSMIQUE ! ${player.name} détruit les cases 40-42 et 52-54 !${
          sentBackNames.length > 0
            ? ` (${sentBackNames.join(', ')} renvoyé(s) au départ !)`
            : ''
        }`;
        notificationType = 'danger';
        break;
      }

      case 'fragment_chaos': {
        const positions = [9, 86, 48, 65];
        const ids = [1, 2, 3, 4];
        for (let i = ids.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [ids[i], ids[j]] = [ids[j], ids[i]];
        }
        fragmentMap = {
          [positions[0]]: ids[0],
          [positions[1]]: ids[1],
          [positions[2]]: ids[2],
          [positions[3]]: ids[3],
        };
        notificationText = `🌀 FRAGMENT EN FOLIE ! ${player.name} a mélangé l'emplacement des 4 Fragments Élémentaires sur le plateau !`;
        notificationType = 'warning';
        break;
      }

      case 'banquo': {
        const otherPlayers = updatedPlayers.filter((p) => p.id !== player.id);
        const results: Record<string, { dice: number; stolen: number }> = {};
        const pendingPlayerIds: string[] = [];

        for (const other of otherPlayers) {
          if (other.isBot) {
            const dice = Math.floor(Math.random() * 6) + 1;
            const stolen = Math.min(dice, other.coins);
            other.coins -= stolen;
            player.coins += stolen;
            results[other.id] = { dice, stolen };
          } else {
            pendingPlayerIds.push(other.id);
          }
        }

        if (pendingPlayerIds.length > 0) {
          activeBanquo = {
            collectorPlayerId: player.id,
            collectorName: player.name,
            pendingPlayerIds,
            results,
          };
          notificationText = `🎲 BANQUO ! Tous les adversaires doivent lancer le dé et payer ${player.name} !`;
        } else {
          const totalStolen = Object.values(results).reduce(
            (acc, r) => acc + r.stolen,
            0
          );
          notificationText = `🎲 BANQUO ! ${player.name} récolte ${totalStolen} 🪙 auprès de ses adversaires !`;
          notificationType = 'success';
        }
        break;
      }
    }

    let nextState: GameState = {
      ...state,
      players: updatedPlayers,
      traps,
      fragmentMap,
      hasExplosion,
      destroyedPositions,
      blockedPaths,
      activeBanquo,
      notification: {
        text: notificationText,
        icon: card.emoji,
        playerName: player.name,
        type: notificationType,
        timestamp: Date.now(),
      },
    };

    nextState = GameEngine.checkAndSpawnRitualFire(nextState);
    return nextState;
  }

  /**
   * Gère le lancer de dé d'un joueur victime de la carte Banquo.
   */
  public static handleRollBanquoDice(
    state: GameState,
    victimPlayerId: string,
    diceValue?: number
  ): GameState {
    const banquo = state.activeBanquo;
    if (!banquo || !banquo.pendingPlayerIds.includes(victimPlayerId)) {
      return state;
    }

    const updatedPlayers = state.players.map((p) => ({ ...p }));
    const victim = updatedPlayers.find((p) => p.id === victimPlayerId);
    const collector = updatedPlayers.find(
      (p) => p.id === banquo.collectorPlayerId
    );
    if (!victim || !collector) return state;

    const roll = diceValue ?? Math.floor(Math.random() * 6) + 1;
    const stolen = Math.min(roll, victim.coins);
    victim.coins -= stolen;
    collector.coins += stolen;

    const remainingIds = banquo.pendingPlayerIds.filter(
      (id) => id !== victimPlayerId
    );
    const updatedResults = {
      ...banquo.results,
      [victimPlayerId]: { dice: roll, stolen },
    };

    const allDone = remainingIds.length === 0;
    const totalCollected = Object.values(updatedResults).reduce(
      (sum, r) => sum + r.stolen,
      0
    );

    return {
      ...state,
      players: updatedPlayers,
      activeBanquo: allDone
        ? undefined
        : {
            ...banquo,
            pendingPlayerIds: remainingIds,
            results: updatedResults,
          },
      notification: {
        text: allDone
          ? `🎲 Banquo terminé ! ${collector.name} a empoché un total de ${totalCollected} 🪙 !`
          : `🎲 Banquo : ${victim.name} a fait ${roll} et cède ${stolen} 🪙 à ${collector.name} !`,
        icon: '🎲',
        type: 'info',
        timestamp: Date.now(),
      },
    };
  }

  /**
   * Activation de la compétence active du Rôle d'un joueur (RoleController.php).
   */
  public static handleUseAbility(
    state: GameState,
    playerId: string,
    options?: {
      targetPlayerId?: string;
      myFragmentId?: number;
      targetFragmentId?: number;
    }
  ): GameState {
    const playerIndex = state.players.findIndex((p) => p.id === playerId);
    if (playerIndex === -1) return state;

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      fragmentIds: [...p.fragmentIds],
      cards: [...p.cards],
    }));
    const player = updatedPlayers[playerIndex];
    const role = player.role;

    if (role.isPassive) return state;

    if (role.maxUses !== undefined && (player.roleUsesLeft ?? 0) <= 0) {
      return {
        ...state,
        notification: {
          text: `⚠️ Vous n'avez plus d'utilisations disponibles pour ${role.abilityName} !`,
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    if (player.roleCooldown > 0) {
      return {
        ...state,
        notification: {
          text: `⏳ Compétence en recharge (${player.roleCooldown} tour(s) restant(s)) !`,
          type: 'warning',
          timestamp: Date.now(),
        },
      };
    }

    let notificationText = `${player.name} active ${role.emoji} ${role.abilityName} !`;

    switch (role.abilityEffect) {
      case 'exchange_fragment': {
        // Sorcier des Plumes : Échange 1 fragment avec un autre joueur
        const target = updatedPlayers.find(
          (p) => p.id === options?.targetPlayerId
        );
        if (!target || player.fragmentIds.length === 0 || target.fragmentIds.length === 0) {
          return {
            ...state,
            notification: {
              text: `⚠️ Les deux joueurs doivent posséder au moins 1 fragment pour faire un échange !`,
              type: 'warning',
              timestamp: Date.now(),
            },
          };
        }
        const myFrag =
          options?.myFragmentId && player.fragmentIds.includes(options.myFragmentId)
            ? options.myFragmentId
            : player.fragmentIds[0];
        const theirFrag =
          options?.targetFragmentId &&
          target.fragmentIds.includes(options.targetFragmentId)
            ? options.targetFragmentId
            : target.fragmentIds.find((id) => !player.fragmentIds.includes(id)) ??
              target.fragmentIds[0];

        player.fragmentIds = player.fragmentIds.filter((id) => id !== myFrag);
        target.fragmentIds = target.fragmentIds.filter((id) => id !== theirFrag);
        if (!player.fragmentIds.includes(theirFrag)) {
          player.fragmentIds.push(theirFrag);
        }
        if (!target.fragmentIds.includes(myFrag)) {
          target.fragmentIds.push(myFrag);
        }
        player.fragments = player.fragmentIds.length;
        target.fragments = target.fragmentIds.length;

        notificationText = `🧙 Échange Spirituel ! ${player.name} échange son ${FRAGMENTS[myFrag]?.emoji} contre le ${FRAGMENTS[theirFrag]?.emoji} de ${target.name} !`;
        break;
      }

      case 'block_fragment': {
        // Voleur à Plumes Noires : Empêche un joueur de collecter des fragments pendant 1 tour
        const target = updatedPlayers.find(
          (p) => p.id === options?.targetPlayerId
        );
        if (!target) return state;
        target.isBlockedFromFragments = true;
        notificationText = `🐍 Plume d'Entrave ! ${target.name} ne pourra pas collecter de fragments pendant son prochain tour !`;
        break;
      }

      case 'swap_position_boost': {
        // Danseur des Vents : Échange sa position + gagne +2 au prochain lancer
        const target = updatedPlayers.find(
          (p) => p.id === options?.targetPlayerId
        );
        if (!target) return state;
        const tmp = player.position;
        player.position = target.position;
        target.position = tmp;
        player.lastDirectionPosition = null;
        target.lastDirectionPosition = null;
        player.nextRollBonus = 2;
        notificationText = `💃 Valse Éolienne ! ${player.name} échange sa place avec ${target.name} et gagne +2 à son prochain dé !`;
        break;
      }

      case 'random_teleport': {
        // Corbeau des Ombres : Téléportation sur une case aléatoire
        const destroyedSet = new Set(state.destroyedPositions);
        const validNodes = Object.values(BOARD_NODES).filter(
          (n) =>
            n.position !== 0 &&
            n.position !== 25 &&
            n.position !== 26 &&
            n.position !== player.position &&
            !destroyedSet.has(n.position)
        );
        if (validNodes.length > 0) {
          const randomNode =
            validNodes[Math.floor(Math.random() * validNodes.length)];
          player.position = randomNode.position;
          player.lastDirectionPosition = null;
          notificationText = `🕳️ Vol Nocturne ! ${player.name} émerge des ombres sur la case ${player.position} !`;
        }
        break;
      }

      case 'reroll_dice': {
        // Voyageur Temporel : Lance 2 dés au prochain lancer et garde le meilleur
        player.rerollDiceActive = true;
        notificationText = `⚡ Distorsion Temporelle ! ${player.name} lancera 2 dés et gardera le meilleur résultat !`;
        break;
      }
    }

    if (role.maxUses !== undefined && player.roleUsesLeft !== undefined) {
      player.roleUsesLeft = Math.max(0, player.roleUsesLeft - 1);
    }
    if (role.cooldownTurns) {
      player.roleCooldown = role.cooldownTurns;
    }

    let nextState: GameState = {
      ...state,
      players: updatedPlayers,
      notification: {
        text: notificationText,
        icon: role.emoji,
        playerName: player.name,
        type: 'info',
        timestamp: Date.now(),
      },
    };

    nextState = GameEngine.checkAndSpawnRitualFire(nextState);
    return nextState;
  }

  /**
   * Passe au joueur suivant en gérant :
   * - le saut de tour automatique si le joueur est bloqué (Tornade de sable)
   * - la décrémentation des temps de recharge (roleCooldown)
   * - le don passif du Mage du Hasard tous les 2 tours
   */
  public static handleNextTurn(state: GameState): GameState {
    if (state.status === 'gameover' || state.players.length === 0) {
      return state;
    }

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      cards: [...p.cards],
      fragmentIds: [...p.fragmentIds],
    }));

    // Nettoyer le blocage de fragments du joueur qui vient de terminer son tour
    const currentIndex = updatedPlayers.findIndex(
      (p) => p.id === state.currentTurnPlayerId
    );
    if (currentIndex !== -1) {
      updatedPlayers[currentIndex].isBlockedFromFragments = false;
      updatedPlayers[currentIndex].hasPlayedTurn = false;
    }

    let nextIndex = (currentIndex + 1) % updatedPlayers.length;
    let turnCount = state.turnCount + (nextIndex === 0 ? 1 : 0);
    let skippedPlayerName: string | null = null;

    // Vérifier si le joueur suivant est bloqué par Tornade de sable
    let attempts = 0;
    while (
      updatedPlayers[nextIndex].isBlocked &&
      attempts < updatedPlayers.length
    ) {
      skippedPlayerName = updatedPlayers[nextIndex].name;
      updatedPlayers[nextIndex].isBlocked = false;
      updatedPlayers[nextIndex].hasPlayedTurn = false;
      nextIndex = (nextIndex + 1) % updatedPlayers.length;
      if (nextIndex === 0) turnCount += 1;
      attempts++;
    }

    const nextPlayer = updatedPlayers[nextIndex];
    nextPlayer.hasPlayedTurn = false;
    nextPlayer.turnsPlayedCount = (nextPlayer.turnsPlayedCount || 0) + 1;

    if (nextPlayer.roleCooldown > 0) {
      nextPlayer.roleCooldown -= 1;
    }

    // 🪄 Passif Mage du Hasard : reçoit une carte sort aléatoire tous les 2 tours
    let mageGiftCard: Card | null = null;
    if (
      nextPlayer.role.abilityEffect === 'random_spell_card' &&
      nextPlayer.turnsPlayedCount % 2 === 0
    ) {
      const spellEffects = ['cursed_dice_player', 'blessed_dice', 'coins'];
      const spellPool = CARDS_DATA.filter((c) =>
        spellEffects.includes(c.effectType)
      );
      if (spellPool.length > 0) {
        const picked = spellPool[Math.floor(Math.random() * spellPool.length)];
        mageGiftCard = {
          ...picked,
          id: `${picked.id}-mage-${Date.now()}`,
        };
        nextPlayer.cards.push(mageGiftCard);
      }
    }

    let notificationText = `Au tour de ${nextPlayer.name} ${nextPlayer.avatar} !`;
    if (skippedPlayerName) {
      notificationText = `🌪️ ${skippedPlayerName} est bloqué par la Tornade de sable et passe son tour ! C'est à ${nextPlayer.name} !`;
    } else if (mageGiftCard) {
      notificationText = `🪄 Mage du Hasard : ${nextPlayer.name} reçoit automatiquement la carte ${mageGiftCard.emoji} ${mageGiftCard.name} !`;
    }

    return {
      ...state,
      status: 'playing',
      turnCount,
      currentTurnPlayerId: nextPlayer.id,
      players: updatedPlayers,
      pendingMovement: null,
      shopOpenForPlayerId: null,
      notification: {
        text: notificationText,
        icon: skippedPlayerName ? '🌪️' : mageGiftCard ? '🪄' : '🎲',
        playerName: nextPlayer.name,
        type: skippedPlayerName ? 'warning' : 'info',
        timestamp: Date.now(),
      },
    };
  }

  /**
   * Calcule le classement final selon la formule mobile :
   * (fragments * 1_000_000) + (coins * 1_000) + position
   */
  public static computeRankings(players: Player[]): PlayerRanking[] {
    const scored = players.map((p) => {
      const fragCount = p.fragmentIds.length;
      const score = fragCount * 1_000_000 + p.coins * 1_000 + p.position;
      return {
        playerId: p.id,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        rank: 1,
        fragments: fragCount,
        fragmentIds: [...p.fragmentIds],
        coins: p.coins,
        position: p.position,
        score,
      };
    });

    scored.sort((a, b) => b.score - a.score);
    scored.forEach((item, index) => {
      item.rank = index + 1;
    });

    return scored;
  }
}
