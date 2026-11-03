import { useEffect, useRef, useState } from 'react';
import { BoardView } from './components/BoardView';
import { DiceNarratorAnnouncer } from './components/DiceNarratorAnnouncer';
import { DiceRoller } from './components/DiceRoller';
import { TurnNarratorAnnouncer } from './components/TurnNarratorAnnouncer';
import {
  BanquoModal,
  PlayerStatsModal,
  RoleAbilityModal,
} from './components/InteractiveCardModals';
import { Lobby } from './components/Lobby';
import { HomeScreen } from './components/HomeScreen';
import { MiniGameModal } from './components/minigames/MiniGameModal';
import { NarratorRulesModal } from './components/NarratorRulesModal';
import { PlayerCardsModal } from './components/PlayerCardsModal';
import { PocoDelMurteModal } from './components/PocoDelMurteModal';
import { ShopModal } from './components/ShopModal';
import { TvView } from './components/TvView';
import { VictoryModal } from './components/VictoryModal';
import { FRAGMENTS } from './game/boardData';
import {
  createBotPlayer,
  createInitialGameState,
  createInitialPlayer,
  GameEngine,
} from './game/engine';
import { p2p } from './network/p2p';
import { GameState, NetworkMessage, Player, Role, PocoRouletteSession, PocoDelMurteEffectType } from './types/game';

export function App() {
  const [hasStarted, setHasStarted] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string>('');
  const [isHost, setIsHost] = useState(false);
  const [isTvMode, setIsTvMode] = useState(false);
  const [roomCode, setRoomCode] = useState('');

  // Positions affichées case par case pendant l'animation de déplacement
  const [displayedPositions, setDisplayedPositions] = useState<
    Record<string, number>
  >({});
  const [isAnimatingMovement, setIsAnimatingMovement] = useState(false);

  // Modales du HUD flottant
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showCardsPanel, setShowCardsPanel] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  
  // Un seul message du narrateur actif à la fois : 'rules' | 'turn' | 'dice' | null
  const [activeNarrator, setActiveNarrator] = useState<
    'rules' | 'turn' | 'dice' | null
  >(null);
  const lastSeenDiceTimestampRef = useRef<number>(0);
  const lastAnnouncedTurnRef = useRef<number>(-1);

  // Mode sourdine des messages des autres joueurs (sauvegardé en local)
  const [muteOthers, setMuteOthers] = useState<boolean>(
    () => localStorage.getItem('elfuego_mute_others') === 'true'
  );
  const [muteFeedbackToast, setMuteFeedbackToast] = useState<string | null>(null);

  const toggleMuteOthers = () => {
    setMuteOthers((prev) => {
      const next = !prev;
      localStorage.setItem('elfuego_mute_others', String(next));
      if (next) {
        // En activant la sourdine, fermer immédiatement les annonces de dés d'autres joueurs
        setActiveNarrator((cur) => (cur === 'dice' ? null : cur));
        setMuteFeedbackToast('🔕 Sourdine activée : messages et dés des adversaires masqués');
      } else {
        setMuteFeedbackToast('🔔 Sourdine désactivée : tous les messages et dés sont affichés');
      }
      return next;
    });
  };

  useEffect(() => {
    if (!muteFeedbackToast) return;
    const timer = setTimeout(() => {
      setMuteFeedbackToast(null);
    }, 2800);
    return () => clearTimeout(timer);
  }, [muteFeedbackToast]);

  const gameStateRef = useRef<GameState | null>(null);
  gameStateRef.current = gameState;

  const isHostRef = useRef<boolean>(false);
  isHostRef.current = isHost;

  const lastAnimatedStepIdRef = useRef<number>(0);

  // Met à jour l'état local et le diffuse en P2P à tous les téléphones si Hôte
  const updateAndBroadcast = (newState: GameState) => {
    gameStateRef.current = newState;
    setGameState(newState);
    if (isHostRef.current) {
      p2p.broadcast({ type: 'STATE_SYNC', state: newState });
    }
  };

  // ==========================================================================
  // 1. CRÉATION / CONNEXION SALON P2P & SOLO
  // ==========================================================================
  const handleHostGame = async (
    name: string,
    avatar: string,
    color: string,
    role: Role
  ) => {
    const code = Math.random().toString(36).substring(2, 6).toUpperCase();
    const myId = `host-${Date.now()}`;
    setMyPlayerId(myId);
    setIsHost(true);
    setIsTvMode(false);
    isHostRef.current = true;
    setRoomCode(code);

    const hostPlayer = createInitialPlayer({
      id: myId,
      name,
      avatar,
      color,
      roleId: role.id,
      isHost: true,
    });

    const initial = createInitialGameState(code, [hostPlayer]);
    setGameState(initial);
    gameStateRef.current = initial;

    try {
      await p2p.createRoom(
        code,
        () => {},
        (peerId, msg) => {
          handleIncomingMessage(msg, peerId);
        },
        (peerId) => {
          if (gameStateRef.current) {
            const filtered = gameStateRef.current.players.filter(
              (p) => p.id !== peerId
            );
            updateAndBroadcast({
              ...gameStateRef.current,
              players: filtered,
            });
          }
        }
      );
    } catch (err) {
      console.error('Failed to init host peer:', err);
    }
  };

  const handleJoinGame = async (
    code: string,
    name: string,
    avatar: string,
    color: string,
    role: Role
  ) => {
    try {
      setIsHost(false);
      setIsTvMode(false);
      isHostRef.current = false;
      setRoomCode(code.toUpperCase());

      // ✅ FIX CRITIQUE P2P : Utiliser le vrai peerId retourné par PeerJS comme myPlayerId !
      const peerId = await p2p.joinRoom(
        code,
        (msg) => handleIncomingMessage(msg),
        () => {
          alert('Déconnecté de la partie !');
          setGameState(null);
        }
      );

      setMyPlayerId(peerId);

      // Envoyer à l'hôte le profil complet choisi (nom, avatar, couleur, rôle)
      p2p.sendToHost({
        type: 'JOIN_LOBBY',
        player: {
          id: peerId,
          name,
          avatar,
          color,
          roleId: role.id,
        },
      });

      const me = createInitialPlayer({
        id: peerId,
        name,
        avatar,
        color,
        roleId: role.id,
        isHost: false,
      });
      setGameState(createInitialGameState(code.toUpperCase(), [me]));
    } catch (err) {
      alert(
        "Impossible de rejoindre la partie. Vérifiez que le code de salle est correct !"
      );
      console.error(err);
    }
  };

  // 📺 HÉBERGER LA PARTIE SUR UN ÉCRAN TÉLÉVISION (La TV n'est pas un joueur)
  const handleHostTvGame = async () => {
    const code = Math.random().toString(36).substring(2, 6).toUpperCase();
    setMyPlayerId('tv-screen');
    setIsHost(true);
    setIsTvMode(true);
    isHostRef.current = true;
    setRoomCode(code);

    const initial = createInitialGameState(code, []);
    initial.hasTvConnected = true;
    setGameState(initial);
    gameStateRef.current = initial;

    try {
      await p2p.createRoom(
        code,
        () => {},
        (peerId, msg) => {
          handleIncomingMessage(msg, peerId);
        },
        (peerId) => {
          if (gameStateRef.current) {
            const filtered = gameStateRef.current.players.filter(
              (p) => p.id !== peerId
            );
            updateAndBroadcast({
              ...gameStateRef.current,
              players: filtered,
            });
          }
        }
      );
    } catch (err) {
      console.error('Failed to init TV host peer:', err);
    }
  };

  // 📺 CONNECTER UN ÉCRAN TÉLÉVISION À UNE PARTIE CRÉÉE SUR TÉLÉPHONE
  const handleJoinTvGame = async (code: string) => {
    try {
      setIsHost(false);
      setIsTvMode(true);
      isHostRef.current = false;
      setRoomCode(code.toUpperCase());

      const peerId = await p2p.joinRoom(
        code,
        (msg) => handleIncomingMessage(msg),
        () => {
          alert('Écran TV déconnecté de la partie !');
          setGameState(null);
        }
      );

      setMyPlayerId(`tv-${peerId}`);
      p2p.sendToHost({ type: 'JOIN_TV' });

      const init = createInitialGameState(code.toUpperCase(), []);
      init.hasTvConnected = true;
      setGameState(init);
    } catch (err) {
      alert(
        "Impossible de connecter l'écran TV. Vérifiez que le code de salle est correct !"
      );
      console.error(err);
    }
  };

  const handleStartSolo = (
    name: string,
    avatar: string,
    color: string,
    role: Role,
    botCount: number
  ) => {
    const myId = 'player-solo';
    setMyPlayerId(myId);
    setIsHost(true);
    setIsTvMode(false);
    isHostRef.current = true;
    setRoomCode('SOLO');

    const me = createInitialPlayer({
      id: myId,
      name,
      avatar,
      color,
      roleId: role.id,
      isHost: true,
    });

    const bots: Player[] = [];
    for (let i = 0; i < botCount; i++) {
      bots.push(createBotPlayer(i));
    }

    const state = createInitialGameState('SOLO', [me, ...bots]);
    state.status = 'playing';
    setDisplayedPositions({
      [me.id]: 0,
      ...Object.fromEntries(bots.map((b) => [b.id, 0])),
    });
    setGameState(state);
    gameStateRef.current = state;
    setActiveNarrator('rules');
  };

  const handleAddBot = () => {
    const current = gameStateRef.current;
    if (!current || !isHostRef.current) return;
    const bot = createBotPlayer(current.players.length);
    updateAndBroadcast({
      ...current,
      players: [...current.players, bot],
    });
  };

  const handleStartGame = () => {
    if (!isHostRef.current) {
      p2p.sendToHost({ type: 'START_GAME_REQUEST' });
      return;
    }
    const current = gameStateRef.current;
    if (!current || current.players.length === 0) return;
    const initPos: Record<string, number> = {};
    current.players.forEach((p) => {
      initPos[p.id] = p.position;
    });
    setDisplayedPositions(initPos);

    const updated: GameState = {
      ...current,
      status: 'playing',
      currentTurnPlayerId: current.players[0].id,
      notification: {
        text: `🔥 La partie commence ! C'est au tour de ${current.players[0].name} !`,
        icon: '🏁',
        type: 'info',
        timestamp: Date.now(),
      },
    };
    updateAndBroadcast(updated);
    setActiveNarrator('rules');
  };

  // ==========================================================================
  // 2. RÉCEPTION DES MESSAGES P2P
  // ==========================================================================
  const handleIncomingMessage = (msg: NetworkMessage, peerId?: string) => {
    const current = gameStateRef.current;
    if (!current) return;

    switch (msg.type) {
      case 'STATE_SYNC': {
        const prevStatus = gameStateRef.current?.status;
        setGameState(msg.state);
        gameStateRef.current = msg.state;
        if (prevStatus === 'lobby' && msg.state.status === 'playing') {
          setActiveNarrator('rules');
        }
        break;
      }

      case 'JOIN_TV': {
        if (!isHostRef.current) break;
        updateAndBroadcast({
          ...current,
          hasTvConnected: true,
        });
        break;
      }

      case 'START_GAME_REQUEST': {
        if (!isHostRef.current) break;
        handleStartGame();
        break;
      }

      case 'JOIN_LOBBY': {
        if (!isHostRef.current || !peerId) break;
        const existingIdx = current.players.findIndex((p) => p.id === peerId);
        const newPlayer = createInitialPlayer({
          id: peerId,
          name: msg.player.name,
          avatar: msg.player.avatar,
          color: msg.player.color || '#1E90FF',
          roleId: msg.player.roleId,
          isHost: false,
        });
        const nextPlayers = [...current.players];
        if (existingIdx >= 0) {
          nextPlayers[existingIdx] = newPlayer;
        } else {
          nextPlayers.push(newPlayer);
        }
        updateAndBroadcast({
          ...current,
          players: nextPlayers,
          currentTurnPlayerId:
            current.currentTurnPlayerId || nextPlayers[0]?.id || '',
        });
        break;
      }

      case 'ROLL_DICE': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleRoll(
          current,
          msg.diceValue,
          msg.secondRoll
        );
        updateAndBroadcast(updated);
        break;
      }

      case 'CHOOSE_PATH': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleChoosePath(current, msg.targetPosition);
        updateAndBroadcast(updated);
        break;
      }

      case 'CLOSE_SHOP': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleCloseShop(current);
        updateAndBroadcast(updated);
        break;
      }

      case 'BUY_CARD': {
        if (!isHostRef.current || !peerId) break;
        const updated = GameEngine.handleBuyCard(current, peerId, msg.cardId);
        updateAndBroadcast(updated);
        break;
      }

      case 'USE_CARD': {
        if (!isHostRef.current || !peerId) break;
        const updated = GameEngine.handleUseCard(
          current,
          peerId,
          msg.cardId,
          msg.targetPlayerId,
          msg.stealDiceRoll
        );
        updateAndBroadcast(updated);
        break;
      }

      case 'USE_ABILITY': {
        if (!isHostRef.current || !peerId) break;
        const updated = GameEngine.handleUseAbility(current, peerId, {
          targetPlayerId: msg.targetPlayerId,
          myFragmentId: msg.myFragmentId,
          targetFragmentId: msg.targetFragmentId,
        });
        updateAndBroadcast(updated);
        break;
      }

      case 'ROLL_BANQUO_DICE': {
        if (!isHostRef.current) break;
        const voterId = peerId || msg.playerId;
        const updated = GameEngine.handleRollBanquoDice(
          current,
          voterId,
          msg.diceValue
        );
        updateAndBroadcast(updated);
        break;
      }

      case 'POCO_STAGE_CHANGE': {
        if (!isHostRef.current) break;
        if (!current.activePocoRoulette) break;
        const updatedPoco: PocoRouletteSession = {
          ...current.activePocoRoulette,
          stage: msg.stage,
          ...(msg.fakeChosenEffect ? { fakeChosenEffect: msg.fakeChosenEffect } : {}),
        };
        const updatedState: GameState = {
          ...current,
          activePocoRoulette: updatedPoco,
        };
        updateAndBroadcast(updatedState);
        break;
      }

      case 'RESOLVE_POCO_ROULETTE': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleResolvePocoRoulette(current);
        updateAndBroadcast(updated);
        break;
      }

      case 'START_MINIGAME_AFTER_ROULETTE': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleStartMiniGameAfterRoulette(current);
        updateAndBroadcast(updated);
        break;
      }

      case 'READY_FOR_MINIGAME': {
        if (!isHostRef.current) break;
        const readyId = peerId || msg.playerId || '';
        if (!readyId) break;
        const updated = GameEngine.handlePlayerReadyForMiniGame(
          current,
          readyId
        );
        updateAndBroadcast(updated);
        break;
      }

      case 'SUBMIT_MINIGAME_SCORE': {
        if (!isHostRef.current || !peerId) break;
        const updated = GameEngine.handleSubmitMiniGameScore(
          current,
          peerId,
          msg.score
        );
        updateAndBroadcast(updated);
        break;
      }

      case 'CLOSE_MINIGAME_RESULTS': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleCloseMiniGameResults(current);
        updateAndBroadcast(updated);
        break;
      }

      case 'CHOOSE_DUEL_OPPONENT': {
        if (!isHostRef.current) break;
        const updated = GameEngine.handleChooseDuelOpponent(
          current,
          msg.opponentId
        );
        updateAndBroadcast(updated);
        break;
      }
    }
  };

  // ==========================================================================
  // 3. ANIMATION CASE PAR CASE DU PION (pendingMovement.pathSegment)
  // ==========================================================================
  useEffect(() => {
    if (!gameState) return;

    const pending = gameState.pendingMovement;
    if (!pending) {
      // Synchroniser immédiatement les positions affichées avec les positions réelles (téléportations, etc.)
      const synced: Record<string, number> = {};
      gameState.players.forEach((p) => {
        synced[p.id] = p.position;
      });
      setDisplayedPositions(synced);
      setIsAnimatingMovement(false);
      return;
    }

    if (lastAnimatedStepIdRef.current === pending.animationStepId) {
      return;
    }
    lastAnimatedStepIdRef.current = pending.animationStepId;

    const segment = pending.pathSegment;
    if (segment.length === 0) {
      // Arrêt immédiat sur une intersection (ex: dès la case de départ d'un tour)
      setIsAnimatingMovement(false);
      if (pending.stepsRemaining === 0 && isHostRef.current) {
        const doneState = GameEngine.completeMovement(gameState);
        updateAndBroadcast(doneState);
      }
      return;
    }

    setIsAnimatingMovement(true);
    let idx = 0;

    const interval = setInterval(() => {
      const nextTile = segment[idx];
      if (nextTile !== undefined) {
        setDisplayedPositions((prev) => ({
          ...prev,
          [pending.playerId]: nextTile,
        }));
      }
      idx++;

      if (idx >= segment.length) {
        clearInterval(interval);
        setTimeout(() => {
          setIsAnimatingMovement(false);
          const latest = gameStateRef.current;
          if (
            latest &&
            latest.pendingMovement &&
            latest.pendingMovement.animationStepId ===
              pending.animationStepId &&
            latest.pendingMovement.stepsRemaining === 0 &&
            isHostRef.current
          ) {
            const completed = GameEngine.completeMovement(latest);
            updateAndBroadcast(completed);
          }
        }, 280);
      }
    }, 340);

    return () => clearInterval(interval);
  }, [gameState?.pendingMovement?.animationStepId, gameState?.players]);

  // ==========================================================================
  // 4. INTELLIGENCE ARTIFICIELLE DES BOTS (SUR L'HÔTE)
  // ==========================================================================
  useEffect(() => {
    if (!gameState || !isHost || gameState.status !== 'playing') return;
    if (
      gameState.activeBanquo ||
      gameState.shopOpenForPlayerId ||
      isAnimatingMovement
    ) {
      return;
    }

    const activePlayer = gameState.players.find(
      (p) => p.id === gameState.currentTurnPlayerId
    );
    if (!activePlayer || !activePlayer.isBot) return;

    // Cas A : Le Bot est arrêté à une intersection -> il choisit intelligemment une branche
    if (
      gameState.pendingMovement &&
      gameState.pendingMovement.stepsRemaining > 0 &&
      gameState.pendingMovement.availableNextPositions.length > 0
    ) {
      const timer = setTimeout(() => {
        const current = gameStateRef.current;
        if (!current || !current.pendingMovement) return;
        const choices = current.pendingMovement.availableNextPositions;

        // Si le bot a 4 fragments et peut aller vers 20/25/26, privilégier le Sanctuaire
        let picked = choices[Math.floor(Math.random() * choices.length)];
        if (activePlayer.fragmentIds.length >= 4) {
          if (choices.includes(20)) picked = 20;
          else if (choices.includes(26)) picked = 26;
        } else {
          // Éviter d'aller vers 20 (Sanctuaire) si < 4 fragments !
          const safeChoices = choices.filter((c) => c !== 20);
          if (safeChoices.length > 0) {
            picked =
              safeChoices[Math.floor(Math.random() * safeChoices.length)];
          }
        }

        const nextState = GameEngine.handleChoosePath(current, picked);
        updateAndBroadcast(nextState);
      }, 650);
      return () => clearTimeout(timer);
    }

    // Cas B : Début du tour du Bot -> il lance le dé
    if (!gameState.pendingMovement && !activePlayer.hasPlayedTurn) {
      const timer = setTimeout(() => {
        const current = gameStateRef.current;
        if (!current || current.status !== 'playing') return;
        const rolled = GameEngine.handleRoll(current);
        updateAndBroadcast(rolled);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [
    gameState?.currentTurnPlayerId,
    gameState?.status,
    gameState?.pendingMovement?.animationStepId,
    gameState?.activeBanquo,
    gameState?.shopOpenForPlayerId,
    isAnimatingMovement,
    isHost,
  ]);

  // ==========================================================================
  // ORDONNANCEMENT STRICT DES MESSAGES DU NARRATEUR (UN SEUL MESSAGE À LA FOIS)
  // Il faut impérativement attendre que le premier message soit fermé pour voir le suivant !
  // ==========================================================================
  useEffect(() => {
    if (!gameState || gameState.status !== 'playing') {
      return;
    }

    // Toujours marquer le dé comme vu si un autre message bloque, pour éviter les dés périmés
    const diceTs = gameState.lastDice?.timestamp || 0;
    if (activeNarrator !== null) {
      if (diceTs > lastSeenDiceTimestampRef.current) {
        lastSeenDiceTimestampRef.current = diceTs;
      }
      return;
    }

    // 1. Priorité au résultat du dé s'il vient d'être lancé
    if (gameState.lastDice && diceTs > lastSeenDiceTimestampRef.current) {
      lastSeenDiceTimestampRef.current = diceTs;
      const isMyRoll = gameState.lastDice.playerId === myPlayerId;
      // Si la sourdine est activée et que ce n'est pas mon dé, on ignore l'affichage
      if (muteOthers && !isMyRoll) {
        // Ignorer le dé des autres
      } else {
        setActiveNarrator('dice');
        return;
      }
    }

    // 2. Sinon, "C'est à votre tour !" si c'est au tour du joueur local
    const me =
      gameState.players.find((p) => p.id === myPlayerId) ||
      gameState.players[0];
    const isMeTurn = Boolean(me && gameState.currentTurnPlayerId === me.id);
    const canMeRoll =
      isMeTurn &&
      !me.hasPlayedTurn &&
      !gameState.pendingMovement &&
      !gameState.activeBanquo &&
      !gameState.shopOpenForPlayerId &&
      !isAnimatingMovement;

    if (canMeRoll && lastAnnouncedTurnRef.current !== gameState.turnCount) {
      lastAnnouncedTurnRef.current = gameState.turnCount;
      setActiveNarrator('turn');
      return;
    }
  }, [
    activeNarrator,
    gameState?.status,
    gameState?.turnCount,
    gameState?.currentTurnPlayerId,
    gameState?.lastDice?.timestamp,
    gameState?.pendingMovement,
    gameState?.activeBanquo,
    gameState?.shopOpenForPlayerId,
    isAnimatingMovement,
    myPlayerId,
    muteOthers,
  ]);

  // ==========================================================================
  // 5. ACTIONS DU JOUEUR LOCAL
  // ==========================================================================
  const handleRollDice = (firstDie?: number, secondDie?: number) => {
    if (!gameState) return;
    setActiveNarrator(null);
    if (isHost) {
      const nextState = GameEngine.handleRoll(gameState, firstDie, secondDie);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({
        type: 'ROLL_DICE',
        diceValue: firstDie,
        secondRoll: secondDie,
      });
    }
  };

  const handleSelectMove = (targetPosition: number) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleChoosePath(gameState, targetPosition);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'CHOOSE_PATH', targetPosition });
    }
  };

  const handleBuyCard = (cardId: string) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleBuyCard(gameState, myPlayerId, cardId);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'BUY_CARD', cardId });
    }
  };

  const handleCloseShop = () => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleCloseShop(gameState);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'CLOSE_SHOP' });
    }
  };

  const handleUseCard = (
    cardId: string,
    targetPlayerId?: string,
    stealDiceRoll?: number
  ) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleUseCard(
        gameState,
        myPlayerId,
        cardId,
        targetPlayerId,
        stealDiceRoll
      );
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({
        type: 'USE_CARD',
        cardId,
        targetPlayerId,
        stealDiceRoll,
      });
    }
  };

  const handleUseAbility = (options?: {
    targetPlayerId?: string;
    myFragmentId?: number;
    targetFragmentId?: number;
  }) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleUseAbility(
        gameState,
        myPlayerId,
        options
      );
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({
        type: 'USE_ABILITY',
        targetPlayerId: options?.targetPlayerId,
        myFragmentId: options?.myFragmentId,
        targetFragmentId: options?.targetFragmentId,
      });
    }
  };

  const handleRollBanquo = (diceValue: number) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleRollBanquoDice(
        gameState,
        myPlayerId,
        diceValue
      );
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({
        type: 'ROLL_BANQUO_DICE',
        playerId: myPlayerId,
        diceValue,
      });
    }
  };

  const handleResolvePocoRoulette = () => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleResolvePocoRoulette(gameState);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'RESOLVE_POCO_ROULETTE' });
    }
  };

  const handlePocoStageChange = (
    stage: 'choice' | 'taunt' | 'spin' | 'result',
    fakeChosenEffect?: PocoDelMurteEffectType
  ) => {
    if (!gameState || !gameState.activePocoRoulette) return;
    if (isHost) {
      const updatedPoco: PocoRouletteSession = {
        ...gameState.activePocoRoulette,
        stage,
        ...(fakeChosenEffect ? { fakeChosenEffect } : {}),
      };
      const updatedState: GameState = {
        ...gameState,
        activePocoRoulette: updatedPoco,
      };
      updateAndBroadcast(updatedState);
    } else {
      p2p.sendToHost({
        type: 'POCO_STAGE_CHANGE',
        stage,
        fakeChosenEffect,
      });
    }
  };

  const handleStartMiniGameAfterRoulette = () => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleStartMiniGameAfterRoulette(gameState);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'START_MINIGAME_AFTER_ROULETTE' });
    }
  };

  const handleReadyForMiniGame = () => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handlePlayerReadyForMiniGame(
        gameState,
        myPlayerId
      );
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'READY_FOR_MINIGAME', playerId: myPlayerId });
    }
  };

  const handleSubmitMiniGameScore = (score: number) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleSubmitMiniGameScore(
        gameState,
        myPlayerId,
        score
      );
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'SUBMIT_MINIGAME_SCORE', score });
    }
  };

  const handleCloseMiniGameResults = () => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleCloseMiniGameResults(gameState);
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'CLOSE_MINIGAME_RESULTS' });
    }
  };

  const handleChooseDuelOpponent = (opponentId: string) => {
    if (!gameState) return;
    if (isHost) {
      const nextState = GameEngine.handleChooseDuelOpponent(
        gameState,
        opponentId
      );
      updateAndBroadcast(nextState);
    } else {
      p2p.sendToHost({ type: 'CHOOSE_DUEL_OPPONENT', opponentId });
    }
  };

  // ==========================================================================
  // 6. RENDU : PAGE D'ACCUEIL VIDÉO, LOBBY, ÉCRAN TÉLÉVISION OU PLATEAU JOUEUR
  // ==========================================================================
  if (!hasStarted) {
    return <HomeScreen onPlay={() => setHasStarted(true)} />;
  }

  if (!gameState || gameState.status === 'lobby') {
    return (
      <Lobby
        onHostGame={handleHostGame}
        onJoinGame={handleJoinGame}
        onHostTvGame={handleHostTvGame}
        onJoinTvGame={handleJoinTvGame}
        onStartSolo={handleStartSolo}
        onBackToHome={() => setHasStarted(false)}
        roomCode={roomCode}
        isHost={isHost}
        isTvMode={isTvMode}
        hasTvConnected={gameState?.hasTvConnected}
        connectedPlayers={gameState?.players || []}
        onStartGame={handleStartGame}
        onAddBot={handleAddBot}
      />
    );
  }

  // 📺 Si cet appareil est le compte "Télévision" (Spectateur Grand Écran)
  if (isTvMode) {
    return (
      <TvView
        gameState={gameState}
        displayedPositions={displayedPositions}
        isHost={isHost}
        onStartAfterRoulette={handleStartMiniGameAfterRoulette}
        onCloseMiniGameResults={handleCloseMiniGameResults}
        onResolvePocoRoulette={handleResolvePocoRoulette}
        onRestart={() => {
          p2p.disconnect();
          setIsTvMode(false);
          setGameState(null);
        }}
      />
    );
  }

  const myPlayer =
    gameState.players.find((p) => p.id === myPlayerId) || gameState.players[0];
  const currentTurnPlayer =
    gameState.players.find((p) => p.id === gameState.currentTurnPlayerId) ||
    gameState.players[0];
  const isMyTurn = gameState.currentTurnPlayerId === myPlayer.id;

  const canRoll =
    isMyTurn &&
    gameState.status === 'playing' &&
    !myPlayer.hasPlayedTurn &&
    !gameState.pendingMovement &&
    !gameState.activeBanquo &&
    !gameState.shopOpenForPlayerId &&
    !isAnimatingMovement;

  const availableMoves =
    !isAnimatingMovement &&
    gameState.pendingMovement &&
    gameState.pendingMovement.playerId === myPlayer.id &&
    gameState.pendingMovement.stepsRemaining > 0
      ? gameState.pendingMovement.availableNextPositions
      : [];

  const stepsRemaining =
    !isAnimatingMovement && gameState.pendingMovement
      ? gameState.pendingMovement.stepsRemaining
      : 0;

  const winnerPlayer = gameState.winnerId
    ? gameState.players.find((p) => p.id === gameState.winnerId)
    : undefined;

  // Gestion de la visibilité des notifications selon le mode sourdine
  const visibleNotification = (() => {
    if (muteFeedbackToast) {
      return {
        text: muteFeedbackToast,
        icon: muteOthers ? '🔕' : '🔔',
      };
    }
    const notif = gameState?.notification;
    if (!notif) return null;

    // Si le mode sourdine est activé, masquer tous les messages et actions des autres joueurs
    if (muteOthers) {
      // 1. Si la notification concerne un autre joueur par son nom
      if (notif.playerName && notif.playerName !== myPlayer.name) {
        return null;
      }
      // 2. Si le texte annonce le tour d'un autre joueur (ex: "Au tour de Rojo 👺 !")
      if (notif.text.includes('Au tour de ') && !notif.text.includes(myPlayer.name)) {
        return null;
      }
      // 3. Si le texte décrit une action d'un autre joueur (début du message par le nom d'un autre joueur)
      const otherNames = gameState.players
        .filter((p) => p.id !== myPlayer.id)
        .map((p) => p.name);
      const isOtherAction = otherNames.some(
        (name) => notif.text.startsWith(name) || notif.text.includes(` ${name} `)
      );
      if (isOtherAction) {
        return null;
      }
    }

    return notif;
  })();

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-[#0A0A0A] select-none">
      {/* PLATEAU INTERACTIF 87 CASES */}
      <BoardView
        players={gameState.players}
        displayedPositions={displayedPositions}
        currentTurnPlayerId={gameState.currentTurnPlayerId}
        myPlayerId={myPlayer.id}
        availableMoves={availableMoves}
        stepsRemaining={stepsRemaining}
        diceValue={gameState.pendingMovement?.diceValue}
        ritualFirePosition={gameState.ritualFirePosition}
        fragmentMap={gameState.fragmentMap}
        traps={gameState.traps}
        destroyedPositions={gameState.destroyedPositions}
        blockedPaths={gameState.blockedPaths}
        onSelectMove={handleSelectMove}
      />

      {/* ====================================================================
          HUD MOBILE UNIFIÉ EN HAUT (Zéro chevauchement sur téléphone)
          ==================================================================== */}
      <div className="fixed top-0 inset-x-0 z-30 pointer-events-none px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] flex flex-col gap-1.5">
        {/* LIGNE 1 : Mes Fragments/Pièces (Gauche) & Boutons Trophée/Cartes (Droite) */}
        <div className="flex items-start justify-between gap-2 pointer-events-auto">
          <div className="flex flex-col gap-1 min-w-0">
            {/* Barre compacte de mes 4 Fragments Élémentaires & Pièces */}
            <div className="px-2.5 py-1 rounded-xl bg-black/85 border border-[#D4AF37]/70 shadow-md flex items-center gap-2 text-xs w-fit">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map((fid) => {
                  const owned = myPlayer.fragmentIds.includes(fid);
                  return (
                    <span
                      key={fid}
                      title={FRAGMENTS[fid].name}
                      className={`w-5 h-5 rounded-full overflow-hidden flex items-center justify-center text-xs border ${
                        owned
                          ? 'bg-[#D4AF37]/25 border-[#D4AF37] opacity-100 shadow-[0_0_6px_rgba(255,215,0,0.6)]'
                          : 'bg-white/5 border-white/10 opacity-30 grayscale'
                      }`}
                    >
                      {FRAGMENTS[fid].tileImage ? (
                        <img
                          src={FRAGMENTS[fid].tileImage}
                          alt={FRAGMENTS[fid].name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        FRAGMENTS[fid].emoji
                      )}
                    </span>
                  );
                })}
              </div>
              <span className="text-[#D4AF37] font-black text-[11px]">
                🪙 {myPlayer.coins}
              </span>
              <span className="text-gray-300 font-bold text-[10px]">
                📍 {displayedPositions[myPlayer.id] ?? myPlayer.position}
              </span>
            </div>
          </div>

          {/* Boutons ronds Sourdine 🔔/🔕, Trophée (Stats) & Cartes (Mobile 44x44px) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMuteOthers}
              className={`w-11 h-11 rounded-full border-2 flex items-center justify-center text-lg shadow-xl active:scale-90 transition-colors ${
                muteOthers
                  ? 'bg-[#3A1E1E] border-[#E07A2E] text-[#FFA07A]'
                  : 'bg-linear-to-br from-[#2A2A2A] to-[#1A1A1A] border-[#D4AF37] text-white'
              }`}
              title={
                muteOthers
                  ? 'Sourdine active : Seuls vos lancers sont affichés (cliquez pour afficher tous les lancers)'
                  : 'Tous les lancers sont affichés (cliquez pour masquer ceux des autres)'
              }
            >
              {muteOthers ? '🔕' : '🔔'}
            </button>

            <button
              type="button"
              onClick={() => setShowStatsModal(true)}
              className="w-11 h-11 rounded-full bg-linear-to-br from-[#2A2A2A] to-[#1A1A1A] border-2 border-[#D4AF37] flex items-center justify-center text-lg shadow-xl active:scale-90"
              title="Statistiques des joueurs"
            >
              🏆
            </button>

            <button
              type="button"
              onClick={() => setShowCardsPanel(true)}
              className="relative w-11 h-11 rounded-full bg-linear-to-br from-[#2A2A2A] to-[#1A1A1A] border-2 border-[#D4AF37] flex items-center justify-center text-lg shadow-xl active:scale-90"
              title="Mes Cartes"
            >
              🃏
              {myPlayer.cards.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-600 border border-white text-white font-black text-[10px] flex items-center justify-center">
                  {myPlayer.cards.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* LIGNE 5 : Notification Toast d'action */}
        {visibleNotification && (
          <div className="mx-auto w-full max-w-sm px-3.5 py-2 rounded-2xl bg-black/90 border-2 border-[#D4AF37] text-white text-xs font-extrabold shadow-2xl flex items-center gap-2 animate-fade-in">
            <span className="text-base shrink-0">
              {visibleNotification.icon || '🔔'}
            </span>
            <span className="leading-snug line-clamp-2">
              {visibleNotification.text}
            </span>
          </div>
        )}
      </div>

      {/* 4. BAS-GAUCHE : Le Dé de Plateau 3D Mobile */}
      <DiceRoller
        player={myPlayer}
        isMyTurn={isMyTurn}
        canRoll={canRoll}
        lastDice={gameState.lastDice}
        onRollComplete={handleRollDice}
      />

      {/* 5. BAS-DROITE : Bouton Compétence de Rôle 🎭 */}
      <div className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 pointer-events-auto">
        <button
          type="button"
          onClick={() => setShowRoleModal(true)}
          className="relative w-15 h-15 rounded-full bg-linear-to-br from-[#5B3266] via-[#43234C] to-[#2B1532] border-2 border-[#D4AF37] flex flex-col items-center justify-center shadow-xl active:scale-90 transition-transform"
          title={`Rôle : ${myPlayer.role.name}`}
        >
          <span className="text-2xl leading-none">{myPlayer.role.emoji}</span>
          <span className="text-[9px] font-black text-[#D4AF37] uppercase mt-0.5">
            {myPlayer.role.isPassive
              ? 'Passif'
              : myPlayer.roleCooldown > 0
              ? `${myPlayer.roleCooldown}t`
              : myPlayer.roleUsesLeft !== undefined
              ? `${myPlayer.roleUsesLeft}x`
              : 'Actif'}
          </span>
        </button>
      </div>

      {/* ====================================================================
          MODALES CONTEXTUELLES & ÉVÉNEMENTS DE PARTIE
          ==================================================================== */}

      {/* 👈 Annonceur Narrateur "C'est à votre tour !" */}
      <TurnNarratorAnnouncer
        isOpen={activeNarrator === 'turn'}
        autoCloseTimeoutMs={3500}
        onClose={() => setActiveNarrator(null)}
      />

      {/* 🎲 Annonceur Narrateur du Dé (Surgit d'en bas avec le chiffre au-dessus) */}
      <DiceNarratorAnnouncer
        isOpen={activeNarrator === 'dice'}
        onClose={() => setActiveNarrator(null)}
        lastDice={gameState.lastDice}
        activePlayerName={currentTurnPlayer.name}
        isMyRoll={gameState.lastDice?.playerId === myPlayer.id}
        autoCloseTimeoutMs={3200}
        muteOthers={muteOthers}
        onToggleMuteOthers={toggleMuteOthers}
      />

      {/* 🎩 Modale du Narrateur Emblématique (Explication des Règles BD) */}
      <NarratorRulesModal
        isOpen={activeNarrator === 'rules'}
        onClose={() => setActiveNarrator(null)}
      />

      {/* 🏆 Modale Statistiques des Joueurs */}
      {showStatsModal && (
        <PlayerStatsModal
          players={gameState.players}
          currentTurnPlayerId={gameState.currentTurnPlayerId}
          onClose={() => setShowStatsModal(false)}
        />
      )}

      {/* 🃏 Panneau Latéral Mes Cartes */}
      {showCardsPanel && (
        <PlayerCardsModal
          player={myPlayer}
          allPlayers={gameState.players}
          isMyTurn={isMyTurn && !myPlayer.hasPlayedTurn && !isAnimatingMovement}
          onUseCard={handleUseCard}
          onClose={() => setShowCardsPanel(false)}
        />
      )}

      {/* 🎭 Modale Compétence de Rôle */}
      {showRoleModal && (
        <RoleAbilityModal
          player={myPlayer}
          players={gameState.players}
          isMyTurn={isMyTurn && !myPlayer.hasPlayedTurn && !isAnimatingMovement}
          onUseAbility={handleUseAbility}
          onClose={() => setShowRoleModal(false)}
        />
      )}

      {/* 💰 Modale Boutique (ouverte automatiquement au passage sur les cases 29 et 78) */}
      {gameState.shopOpenForPlayerId === myPlayer.id && (
        <ShopModal
          player={myPlayer}
          hasExplosionInGame={gameState.hasExplosion}
          onBuyCard={handleBuyCard}
          onClose={handleCloseShop}
        />
      )}

      {/* ⚔️ Modale Choix de l'Adversaire pour la Case Duel 1v1 */}
      {gameState.pendingDuelChoice &&
        gameState.pendingDuelChoice.challengerId === myPlayer.id && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="w-full max-w-md max-h-[85dvh] epic-container rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col text-white">
              <div className="p-4 bg-[#2A1215] border-b-2 border-[#E07A2E] text-center">
                <div className="text-3xl mb-1">⚔️</div>
                <h2 className="text-xl font-black text-[#D4AF37] uppercase tracking-wider">
                  ARÈNE DUEL 1 CONTRE 1
                </h2>
                <p className="text-xs text-gray-200 mt-1">
                  Choisissez quel joueur affronter en 1v1 ! Le vainqueur vole{' '}
                  <b className="text-[#D4AF37]">2 pièces 🪙</b> (ou{' '}
                  <b className="text-[#D4AF37]">1 carte 🎴</b>) au perdant !
                </p>
              </div>

              <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
                {gameState.players
                  .filter((p) => p.id !== myPlayer.id)
                  .map((opp) => (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => handleChooseDuelOpponent(opp.id)}
                      className="w-full p-3.5 rounded-2xl bg-black/55 hover:bg-[#2A1812] border-2 border-[#D4AF37]/60 flex items-center justify-between gap-3 active:scale-95 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-full flex items-center justify-center text-2xl border-2 border-white shrink-0"
                          style={{ backgroundColor: opp.color }}
                        >
                          {opp.avatar}
                        </div>
                        <div className="text-left min-w-0">
                          <div
                            className="font-black text-sm truncate"
                            style={{ color: opp.color }}
                          >
                            {opp.name}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-300 font-bold mt-0.5">
                            <span>🪙 {opp.coins} pièces</span>
                            <span>•</span>
                            <span>🎴 {opp.cards.length} cartes</span>
                          </div>
                        </div>
                      </div>
                      <span className="px-3 py-1.5 rounded-xl bg-[#D9381E] border border-[#FFF8E7] text-white font-black text-xs shrink-0">
                        ⚔️ DÉFIER
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}

      {/* 🎲 Modale Banquo (quand la carte Banquo est jouée) */}
      {gameState.activeBanquo && (
        <BanquoModal
          session={gameState.activeBanquo}
          myPlayerId={myPlayer.id}
          players={gameState.players}
          onRollBanquo={handleRollBanquo}
        />
      )}

      {/* 💀 Modale Roulette Poco del Muerte (Case 67) */}
      {gameState.status === 'poco_roulette' && gameState.activePocoRoulette && (
        <PocoDelMurteModal
          session={gameState.activePocoRoulette}
          myPlayerId={myPlayer.id}
          isHost={isHost}
          onStageChange={handlePocoStageChange}
          onResolve={handleResolvePocoRoulette}
        />
      )}

      {/* 🎮 Modale Roulette + Mini-Jeu / Rituel du Feu */}
      {gameState.status === 'minigame' && gameState.activeMiniGame && (
        <MiniGameModal
          session={gameState.activeMiniGame}
          players={gameState.players}
          myPlayerId={myPlayer.id}
          isHost={isHost}
          onStartAfterRoulette={handleStartMiniGameAfterRoulette}
          onReadyForMiniGame={handleReadyForMiniGame}
          onSubmitScore={handleSubmitMiniGameScore}
          onCloseResults={handleCloseMiniGameResults}
        />
      )}

      {/* 🏆 Modale Finale de Victoire & Podium */}
      {gameState.status === 'gameover' && winnerPlayer && (
        <VictoryModal
          winner={winnerPlayer}
          players={gameState.players}
          rankings={gameState.rankings}
          onRestart={() => {
            p2p.disconnect();
            setGameState(null);
          }}
        />
      )}
    </div>
  );
}

export default App;
