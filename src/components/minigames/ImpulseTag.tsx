import { useMiniGameClock } from './useMiniGameClock';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Player } from '../../types/game';

interface ImpulseTagProps {
  players?: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

type Side = 'south' | 'north' | 'west' | 'east';

type ElementType = 'fire' | 'lightning' | 'ice' | 'vortex';

interface Point {
  x: number;
  y: number;
}

interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  element: ElementType;
  speed: number;
  trail: Point[];
  lastHitSide?: Side;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface Shockwave {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface GoalPlayer {
  id: string;
  name: string;
  avatar: string;
  color: string;
  side: Side;
  isHuman: boolean;
  isAlive: boolean;
  lives: number; // 2 lives: eliminated on 2nd goal!
  pos: number; // position along their goal axis (GOAL_START to GOAL_END)
  targetPos: number;
  paddleLength: number;
  eliminationRank?: number;
}

// Grande Arène Spacieuse
const ARENA_SIZE = 800;
const PADDLE_THICKNESS = 14;
const PADDLE_LENGTH = 74; // Gardien plus compact, agile et technique
const GOAL_PADDING = 34; // distance du mur
const CORNER_CHAMFER = 140; // grands angles biseautés qui renvoient les balles

// Buts nettement séparés (non collés) au centre de chaque côté
const GOAL_WIDTH = 270;
const GOAL_START = (ARENA_SIZE - GOAL_WIDTH) / 2; // 265
const GOAL_END = GOAL_START + GOAL_WIDTH; // 535

const BOT_TEMPLATES = [
  { id: 'bot_cyclone', name: 'Cyclone', avatar: '🌪️', color: '#38BDF8' },
  { id: 'bot_blaze', name: 'Inferno', avatar: '🔥', color: '#F87171' },
  { id: 'bot_spark', name: 'Électra', avatar: '⚡', color: '#FBBF24' },
  { id: 'bot_titan', name: 'Titan', avatar: '🛡️', color: '#A855F7' },
];

const ELEMENT_COLORS: Record<ElementType, { main: string; glow: string; name: string }> = {
  fire: { main: '#EF4444', glow: '#F87171', name: 'Feu' },
  lightning: { main: '#EAB308', glow: '#FDE047', name: 'Foudre' },
  ice: { main: '#06B6D4', glow: '#67E8F9', name: 'Glace' },
  vortex: { main: '#A855F7', glow: '#C084FC', name: 'Vortex' },
};

export const ImpulseTagGame: React.FC<ImpulseTagProps> = ({
  players = [],
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  onFinish,
}) => {
  const clock = useMiniGameClock();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Audio synthesizer via Web Audio API
  const playSfx = useCallback(
    (type: 'bounce' | 'impulse' | 'goal' | 'elimination' | 'spawn' | 'win') => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'bounce') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(460, now);
          osc.frequency.exponentialRampToValueAtTime(800, now + 0.06);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.06);
        } else if (type === 'impulse') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(200, now);
          osc.frequency.exponentialRampToValueAtTime(1100, now + 0.16);
          gain.gain.setValueAtTime(0.28, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.start(now);
          osc.stop(now + 0.16);
        } else if (type === 'goal') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(55, now + 0.35);
          gain.gain.setValueAtTime(0.3, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
        } else if (type === 'elimination') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(300, now);
          osc.frequency.linearRampToValueAtTime(150, now + 0.2);
          osc.frequency.exponentialRampToValueAtTime(40, now + 0.45);
          gain.gain.setValueAtTime(0.35, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.start(now);
          osc.stop(now + 0.45);
        } else if (type === 'spawn') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(350, now);
          osc.frequency.exponentialRampToValueAtTime(700, now + 0.12);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.12);
        } else if (type === 'win') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523, now);
          osc.frequency.setValueAtTime(659, now + 0.1);
          osc.frequency.setValueAtTime(784, now + 0.2);
          osc.frequency.setValueAtTime(1046, now + 0.35);
          gain.gain.setValueAtTime(0.24, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
          osc.start(now);
          osc.stop(now + 0.5);
        }
      } catch {
        // audio policy ignored
      }
    },
    []
  );

  const [combatants, setCombatants] = useState<GoalPlayer[]>([]);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [eliminationOrder, setEliminationOrder] = useState<GoalPlayer[]>([]);
  const [lastEliminated, setLastEliminated] = useState<{
    name: string;
    avatar: string;
    side: Side;
    time: number;
  } | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [matchTime, setMatchTime] = useState(0);

  const combatantsRef = useRef<GoalPlayer[]>([]);
  combatantsRef.current = combatants;
  const ballsRef = useRef<Ball[]>([]);
  ballsRef.current = balls;
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const isGameOverRef = useRef(isGameOver);
  isGameOverRef.current = isGameOver;

  const startTimeRef = useRef<number>(clock.now());
  const isPointerDownRef = useRef<boolean>(false);

  useEffect(() => {
    startTimeRef.current = clock.now();
  }, [clock]);

  const SIDES: Side[] = ['south', 'north', 'west', 'east'];

  // Initialisation des 4 gardiens
  useEffect(() => {
    const list: GoalPlayer[] = [];
    const usedIds = new Set<string>();

    // Joueur local au Sud (en bas de l'écran)
    let myP = players.find((p) => p.id === myPlayerId);
    if (!myP && !isTvMode) {
      myP = {
        id: myPlayerId || 'local_me',
        name: 'Moi',
        avatar: '⚡',
        color: '#10B981',
      } as Player;
    }

    if (myP && !isTvMode) {
      usedIds.add(myP.id);
      list.push({
        id: myP.id,
        name: myP.name,
        avatar: myP.avatar || '⚡',
        color: myP.color || '#10B981',
        side: 'south',
        isHuman: true,
        isAlive: true,
        lives: 2,
        pos: ARENA_SIZE / 2,
        targetPos: ARENA_SIZE / 2,
        paddleLength: PADDLE_LENGTH,
      });
    }

    // Autres côtés (Nord, Ouest, Est)
    const remainingSides: Side[] = SIDES.filter((s) => !list.some((gp) => gp.side === s));
    const otherPlayers = players.filter((p) => p.id !== myPlayerId);

    remainingSides.forEach((side, idx) => {
      const roomP = otherPlayers[idx];
      if (roomP && !usedIds.has(roomP.id)) {
        usedIds.add(roomP.id);
        list.push({
          id: roomP.id,
          name: roomP.name,
          avatar: roomP.avatar || '🛡️',
          color: roomP.color || '#3B82F6',
          side,
          isHuman: false,
          isAlive: true,
          lives: 2,
          pos: ARENA_SIZE / 2,
          targetPos: ARENA_SIZE / 2,
          paddleLength: PADDLE_LENGTH,
        });
      } else {
        const botT = BOT_TEMPLATES[idx % BOT_TEMPLATES.length];
        list.push({
          id: `bot_${botT.id}_${idx}`,
          name: botT.name,
          avatar: botT.avatar,
          color: botT.color,
          side,
          isHuman: false,
          isAlive: true,
          lives: 2,
          pos: ARENA_SIZE / 2,
          targetPos: ARENA_SIZE / 2,
          paddleLength: PADDLE_LENGTH,
        });
      }
    });

    setCombatants(list);

    // Balles initiales
    const initBalls: Ball[] = [
      {
        id: 1,
        x: ARENA_SIZE / 2 - 50,
        y: ARENA_SIZE / 2 - 40,
        vx: 260,
        vy: 220,
        radius: 10,
        element: 'fire',
        speed: 340,
        trail: [],
      },
      {
        id: 2,
        x: ARENA_SIZE / 2 + 50,
        y: ARENA_SIZE / 2 + 40,
        vx: -240,
        vy: -250,
        radius: 10,
        element: 'lightning',
        speed: 340,
        trail: [],
      },
    ];
    setBalls(initBalls);
  }, [players, myPlayerId, isTvMode, clock]);

  // Contrôles au clavier (Optionnel pour PC : Flèches / ZQSD)
  const keysDownRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (isTvMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      keysDownRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isTvMode, clock]);

  // 👆 CONTRÔLE DIRECT AU DOIGT (Comme sur le 1v1 Penalty / Pong)
  const updatePaddleFromPointer = useCallback((clientX: number, targetCanvas: HTMLCanvasElement) => {
    const rect = targetCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Calcul exact de l'échelle et du centrage object-contain (ratio 1:1)
    const size = Math.min(rect.width, rect.height);
    const canvasLeft = rect.left + (rect.width - size) / 2;

    const relX = (clientX - canvasLeft) / size;
    const arenaX = relX * ARENA_SIZE;

    const me = combatantsRef.current.find((c) => c.isHuman && c.isAlive);
    if (me) {
      // Déplacement libre le long de son but protégé
      const minPos = GOAL_START + me.paddleLength / 2 - 8;
      const maxPos = GOAL_END - me.paddleLength / 2 + 8;
      const target = Math.max(minPos, Math.min(maxPos, arenaX));
      me.targetPos = target;
      me.pos = target; // Réactivité instantanée sans aucun décalage
    }
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isTvMode) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    isPointerDownRef.current = true;
    updatePaddleFromPointer(e.clientX, e.currentTarget);
  }, [updatePaddleFromPointer, isTvMode]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isTvMode) return;
    if (isPointerDownRef.current || e.pointerType === 'touch') {
      updatePaddleFromPointer(e.clientX, e.currentTarget);
    }
  }, [updatePaddleFromPointer, isTvMode]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }, []);

  // Ajout progressif de balles supplémentaires avec vitesse adaptée à la durée
  useEffect(() => {
    if (isGameOver) return;
    const t1 = clock.setTimeout(() => {
      const elapsed = 14;
      const spawnSpeed = 380 + elapsed * 5; // ~450 px/s
      const angle = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 4 + Math.random() * 0.4);
      setBalls((prev) => [
        ...prev,
        {
          id: 3,
          x: ARENA_SIZE / 2,
          y: ARENA_SIZE / 2,
          vx: Math.cos(angle) * spawnSpeed,
          vy: Math.sin(angle) * spawnSpeed,
          radius: 10,
          element: 'ice',
          speed: spawnSpeed,
          trail: [],
        },
      ]);
      playSfx('spawn');
    }, 14000);

    const t2 = clock.setTimeout(() => {
      const elapsed = 28;
      const spawnSpeed = 420 + elapsed * 5; // ~560 px/s
      const angle = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 4 + Math.random() * 0.4);
      setBalls((prev) => [
        ...prev,
        {
          id: 4,
          x: ARENA_SIZE / 2,
          y: ARENA_SIZE / 2,
          vx: Math.cos(angle) * spawnSpeed,
          vy: Math.sin(angle) * spawnSpeed,
          radius: 10,
          element: 'vortex',
          speed: spawnSpeed,
          trail: [],
        },
      ]);
      playSfx('spawn');
    }, 28000);

    return () => {
      clock.clearTimeout(t1);
      clock.clearTimeout(t2);
    };
  }, [isGameOver, playSfx, clock]);

  // Chronomètre de survie
  useEffect(() => {
    if (isGameOver) return;
    const timer = clock.setInterval(() => {
      setMatchTime((t) => t + 1);
    }, 1000);
    return () => clock.clearInterval(timer);
  }, [isGameOver, clock]);

  // --------------------------------------------------------------------------
  // ⚡ BOUCLE PHYSIQUE : Rebond sur murs séparateurs, Défense & Buts Réels
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (isGameOver) return;
    let lastTime = clock.now();
    let animId: number;

    const gameTick = () => {
      const now = clock.now();
      const dt = Math.min((now - lastTime) / 1000, 0.045);
      lastTime = now;

      const currentCombatants = combatantsRef.current;
      const currentBalls = ballsRef.current;
      if (currentCombatants.length === 0) {
        animId = clock.requestAnimationFrame(gameTick);
        return;
      }

      const nextCombatants = currentCombatants.map((c) => ({ ...c }));
      const nextBalls = currentBalls.map((b) => ({ ...b, trail: [...b.trail] }));

      // 1. Déplacement Clavier pour PC (Flèches / ZQSD)
      const me = nextCombatants.find((c) => c.isHuman);
      if (me && me.isAlive) {
        const keys = keysDownRef.current;
        let moveDir = 0;
        if (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('KeyQ')) moveDir -= 1;
        if (keys.has('ArrowRight') || keys.has('KeyD')) moveDir += 1;

        if (moveDir !== 0) {
          const minPos = GOAL_START + me.paddleLength / 2 - 8;
          const maxPos = GOAL_END - me.paddleLength / 2 + 8;
          me.targetPos += moveDir * 700 * dt;
          me.targetPos = Math.max(minPos, Math.min(maxPos, me.targetPos));
          me.pos += (me.targetPos - me.pos) * 0.45;
        } else {
          me.pos += (me.targetPos - me.pos) * 0.45;
        }
      }

      // 2. IA des Gardiens Adversaires (Défendent uniquement leur zone de but)
      nextCombatants.forEach((c) => {
        if (c.isHuman || !c.isAlive) return;

        let targetBall: Ball | null = null;
        let minArrivalDist = 9999;

        nextBalls.forEach((b) => {
          let headingTowards = false;
          let dist = 999;
          if (c.side === 'north' && b.vy < 0 && b.x >= GOAL_START - 60 && b.x <= GOAL_END + 60) {
            headingTowards = true;
            dist = b.y;
          } else if (c.side === 'south' && b.vy > 0 && b.x >= GOAL_START - 60 && b.x <= GOAL_END + 60) {
            headingTowards = true;
            dist = ARENA_SIZE - b.y;
          } else if (c.side === 'west' && b.vx < 0 && b.y >= GOAL_START - 60 && b.y <= GOAL_END + 60) {
            headingTowards = true;
            dist = b.x;
          } else if (c.side === 'east' && b.vx > 0 && b.y >= GOAL_START - 60 && b.y <= GOAL_END + 60) {
            headingTowards = true;
            dist = ARENA_SIZE - b.x;
          }

          if (headingTowards && dist < minArrivalDist) {
            minArrivalDist = dist;
            targetBall = b;
          }
        });

        if (targetBall) {
          const tb = targetBall as Ball;
          let interceptPos = (c.side === 'north' || c.side === 'south') ? tb.x : tb.y;
          interceptPos += Math.sin(now / 180) * 12;

          const minPos = GOAL_START + c.paddleLength / 2 - 8;
          const maxPos = GOAL_END - c.paddleLength / 2 + 8;
          c.targetPos = Math.max(minPos, Math.min(maxPos, interceptPos));
          c.pos += (c.targetPos - c.pos) * 0.28;
        }
      });

      // 3. Physique des Balles
      nextBalls.forEach((ball) => {
        // Gain progressif de vitesse continu sur la durée du match (+7.5 px/s par seconde)
        const currentSpeed = Math.hypot(ball.vx, ball.vy);
        if (currentSpeed > 0) {
          const SPEED_GROWTH_PER_SEC = 7.5;
          const MAX_BALL_SPEED = 780;
          const newSpeed = Math.min(MAX_BALL_SPEED, currentSpeed + SPEED_GROWTH_PER_SEC * dt);
          const ratio = newSpeed / currentSpeed;
          ball.vx *= ratio;
          ball.vy *= ratio;
          ball.speed = newSpeed;
        }

        ball.trail.push({ x: ball.x, y: ball.y });
        const maxTrail = Math.min(18, Math.max(7, Math.round(7 + (ball.speed - 340) / 35)));
        if (ball.trail.length > maxTrail) {
          ball.trail.shift();
        }

        if (ball.element === 'vortex') {
          const toCenterX = ARENA_SIZE / 2 - ball.x;
          const toCenterY = ARENA_SIZE / 2 - ball.y;
          ball.vx += toCenterX * 0.45 * dt;
          ball.vy += toCenterY * 0.45 * dt;
        }

        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        // A. Rebonds sur les 4 grands angles biseautés (Chamfers)
        if (ball.x + ball.y < CORNER_CHAMFER) {
          const normal = { x: 0.707, y: 0.707 };
          const dot = ball.vx * normal.x + ball.vy * normal.y;
          if (dot < 0) {
            ball.vx -= 2 * dot * normal.x;
            ball.vy -= 2 * dot * normal.y;
            playSfx('bounce');
          }
        }
        if (ARENA_SIZE - ball.x + ball.y < CORNER_CHAMFER) {
          const normal = { x: -0.707, y: 0.707 };
          const dot = ball.vx * normal.x + ball.vy * normal.y;
          if (dot < 0) {
            ball.vx -= 2 * dot * normal.x;
            ball.vy -= 2 * dot * normal.y;
            playSfx('bounce');
          }
        }
        if (ball.x + (ARENA_SIZE - ball.y) < CORNER_CHAMFER) {
          const normal = { x: 0.707, y: -0.707 };
          const dot = ball.vx * normal.x + ball.vy * normal.y;
          if (dot < 0) {
            ball.vx -= 2 * dot * normal.x;
            ball.vy -= 2 * dot * normal.y;
            playSfx('bounce');
          }
        }
        if (ARENA_SIZE - ball.x + (ARENA_SIZE - ball.y) < CORNER_CHAMFER) {
          const normal = { x: -0.707, y: -0.707 };
          const dot = ball.vx * normal.x + ball.vy * normal.y;
          if (dot < 0) {
            ball.vx -= 2 * dot * normal.x;
            ball.vy -= 2 * dot * normal.y;
            playSfx('bounce');
          }
        }

        // B. Rebond sur les Murs Solides latéraux (Les buts NE sont PAS collés !)
        // Côté SUD : Murs solides à gauche et à droite du but
        const southPaddleY = ARENA_SIZE - GOAL_PADDING;
        if (ball.y + ball.radius >= southPaddleY && ball.vy > 0) {
          if (ball.x < GOAL_START || ball.x > GOAL_END) {
            ball.vy = -Math.abs(ball.vy);
            playSfx('bounce');
          }
        }
        // Côté NORD : Murs solides à gauche et à droite du but
        const northPaddleY = GOAL_PADDING;
        if (ball.y - ball.radius <= northPaddleY && ball.vy < 0) {
          if (ball.x < GOAL_START || ball.x > GOAL_END) {
            ball.vy = Math.abs(ball.vy);
            playSfx('bounce');
          }
        }
        // Côté OUEST : Murs solides en haut et en bas du but
        const westPaddleX = GOAL_PADDING;
        if (ball.x - ball.radius <= westPaddleX && ball.vx < 0) {
          if (ball.y < GOAL_START || ball.y > GOAL_END) {
            ball.vx = Math.abs(ball.vx);
            playSfx('bounce');
          }
        }
        // Côté EST : Murs solides en haut et en bas du but
        const eastPaddleX = ARENA_SIZE - GOAL_PADDING;
        if (ball.x + ball.radius >= eastPaddleX && ball.vx > 0) {
          if (ball.y < GOAL_START || ball.y > GOAL_END) {
            ball.vx = -Math.abs(ball.vx);
            playSfx('bounce');
          }
        }

        // C. Détection Bouclier / Gardien
        nextCombatants.forEach((c) => {
          if (!c.isAlive) {
            // Barrière étanche fermée pour les joueurs éliminés
            if (c.side === 'south' && ball.y + ball.radius >= southPaddleY && ball.vy > 0 && ball.x >= GOAL_START && ball.x <= GOAL_END) {
              ball.vy = -Math.abs(ball.vy);
              playSfx('bounce');
            } else if (c.side === 'north' && ball.y - ball.radius <= northPaddleY && ball.vy < 0 && ball.x >= GOAL_START && ball.x <= GOAL_END) {
              ball.vy = Math.abs(ball.vy);
              playSfx('bounce');
            } else if (c.side === 'west' && ball.x - ball.radius <= westPaddleX && ball.vx < 0 && ball.y >= GOAL_START && ball.y <= GOAL_END) {
              ball.vx = Math.abs(ball.vx);
              playSfx('bounce');
            } else if (c.side === 'east' && ball.x + ball.radius >= eastPaddleX && ball.vx > 0 && ball.y >= GOAL_START && ball.y <= GOAL_END) {
              ball.vx = -Math.abs(ball.vx);
              playSfx('bounce');
            }
            return;
          }

          const halfLen = c.paddleLength / 2;
          const hitMargin = 12;

          if (c.side === 'south') {
            if (
              ball.y + ball.radius >= southPaddleY - hitMargin &&
              ball.y - ball.radius <= southPaddleY + PADDLE_THICKNESS &&
              ball.x >= c.pos - halfLen - 6 &&
              ball.x <= c.pos + halfLen + 6 &&
              ball.vy > 0
            ) {
              const offset = (ball.x - c.pos) / halfLen;
              const curSpd = Math.hypot(ball.vx, ball.vy);
              ball.speed = Math.min(780, Math.max(ball.speed, curSpd) * 1.035);
              const angle = -Math.PI / 2 + offset * (Math.PI / 3.4);
              ball.vx = Math.cos(angle) * ball.speed;
              ball.vy = Math.sin(angle) * ball.speed;
              ball.lastHitSide = 'south';
              playSfx('bounce');
            }
          } else if (c.side === 'north') {
            if (
              ball.y - ball.radius <= northPaddleY + PADDLE_THICKNESS + hitMargin &&
              ball.y + ball.radius >= northPaddleY &&
              ball.x >= c.pos - halfLen - 6 &&
              ball.x <= c.pos + halfLen + 6 &&
              ball.vy < 0
            ) {
              const offset = (ball.x - c.pos) / halfLen;
              const curSpd = Math.hypot(ball.vx, ball.vy);
              ball.speed = Math.min(780, Math.max(ball.speed, curSpd) * 1.035);
              const angle = Math.PI / 2 + offset * (Math.PI / 3.4);
              ball.vx = Math.cos(angle) * ball.speed;
              ball.vy = Math.sin(angle) * ball.speed;
              ball.lastHitSide = 'north';
              playSfx('bounce');
            }
          } else if (c.side === 'west') {
            if (
              ball.x - ball.radius <= westPaddleX + PADDLE_THICKNESS + hitMargin &&
              ball.x + ball.radius >= westPaddleX &&
              ball.y >= c.pos - halfLen - 6 &&
              ball.y <= c.pos + halfLen + 6 &&
              ball.vx < 0
            ) {
              const offset = (ball.y - c.pos) / halfLen;
              const curSpd = Math.hypot(ball.vx, ball.vy);
              ball.speed = Math.min(780, Math.max(ball.speed, curSpd) * 1.035);
              const angle = offset * (Math.PI / 3.4);
              ball.vx = Math.cos(angle) * ball.speed;
              ball.vy = Math.sin(angle) * ball.speed;
              ball.lastHitSide = 'west';
              playSfx('bounce');
            }
          } else if (c.side === 'east') {
            if (
              ball.x + ball.radius >= eastPaddleX - hitMargin &&
              ball.x - ball.radius <= eastPaddleX + PADDLE_THICKNESS &&
              ball.y >= c.pos - halfLen - 6 &&
              ball.y <= c.pos + halfLen + 6 &&
              ball.vx > 0
            ) {
              const offset = (ball.y - c.pos) / halfLen;
              const curSpd = Math.hypot(ball.vx, ball.vy);
              ball.speed = Math.min(780, Math.max(ball.speed, curSpd) * 1.035);
              const angle = Math.PI - offset * (Math.PI / 3.4);
              ball.vx = Math.cos(angle) * ball.speed;
              ball.vy = Math.sin(angle) * ball.speed;
              ball.lastHitSide = 'east';
              playSfx('bounce');
            }
          }
        });

        // D. Détection du But (Uniquement si la balle passe entre les poteaux dans la cage !)
        let concededSide: Side | null = null;
        if (ball.y > ARENA_SIZE - 6 && ball.x >= GOAL_START && ball.x <= GOAL_END) concededSide = 'south';
        else if (ball.y < 6 && ball.x >= GOAL_START && ball.x <= GOAL_END) concededSide = 'north';
        else if (ball.x < 6 && ball.y >= GOAL_START && ball.y <= GOAL_END) concededSide = 'west';
        else if (ball.x > ARENA_SIZE - 6 && ball.y >= GOAL_START && ball.y <= GOAL_END) concededSide = 'east';

        if (concededSide) {
          const victim = nextCombatants.find((c) => c.side === concededSide && c.isAlive);
          if (victim) {
            victim.lives -= 1;
            playSfx('goal');

            // Onde de choc d'impact de but
            shockwavesRef.current.push({
              id: Date.now() + Math.random(),
              x: ball.x,
              y: ball.y,
              radius: 10,
              maxRadius: 240,
              color: ELEMENT_COLORS[ball.element].glow,
              alpha: 1,
            });

            for (let i = 0; i < 26; i++) {
              const angle = Math.random() * Math.PI * 2;
              particlesRef.current.push({
                id: Date.now() + Math.random(),
                x: ball.x,
                y: ball.y,
                vx: Math.cos(angle) * (Math.random() * 7 + 2),
                vy: Math.sin(angle) * (Math.random() * 7 + 2),
                color: ELEMENT_COLORS[ball.element].main,
                life: 1,
                maxLife: 22,
                size: Math.random() * 4 + 3,
              });
            }

            if (victim.lives <= 0) {
              victim.isAlive = false;
              playSfx('elimination');
              setEliminationOrder((prev) => [...prev, victim]);
              setLastEliminated({
                name: victim.name,
                avatar: victim.avatar,
                side: victim.side,
                time: Date.now(),
              });
            }
          }

          // Réapparition au centre avec vitesse indexée sur la durée écoulée du match
          ball.x = ARENA_SIZE / 2;
          ball.y = ARENA_SIZE / 2;
          const nextAngle = Math.random() * Math.PI * 2;
          const elapsedSec = (clock.now() - startTimeRef.current) / 1000;
          const baseRespawnSpeed = Math.min(650, 340 + elapsedSec * 6.0);
          ball.speed = baseRespawnSpeed;
          ball.vx = Math.cos(nextAngle) * ball.speed;
          ball.vy = Math.sin(nextAngle) * ball.speed;
          ball.trail = [];
        }
      });

      // 4. Fin de match
      const alivePlayers = nextCombatants.filter((c) => c.isAlive);
      if (alivePlayers.length <= 1 && !isGameOverRef.current) {
        setIsGameOver(true);
        isGameOverRef.current = true;
        const winner = alivePlayers[0];
        if (winner) {
          playSfx('win');
        }
      }

      setCombatants(nextCombatants);
      setBalls(nextBalls);

      animId = clock.requestAnimationFrame(gameTick);
    };

    animId = clock.requestAnimationFrame(gameTick);
    return () => clock.cancelAnimationFrame(animId);
  }, [isGameOver, playSfx, clock]);

  // --------------------------------------------------------------------------
  // 🎨 CANVAS RENDERER : Grand Stade Futuriste Cyber-Arena
  // --------------------------------------------------------------------------
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Helper pour rectangles arrondis compatible tout navigateur
    const drawRoundedRect = (
      c2d: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      c2d.beginPath();
      if (typeof c2d.roundRect === 'function') {
        c2d.roundRect(x, y, w, h, r);
      } else {
        const radius = Math.min(r, w / 2, h / 2);
        c2d.moveTo(x + radius, y);
        c2d.lineTo(x + w - radius, y);
        c2d.quadraticCurveTo(x + w, y, x + w, y + radius);
        c2d.lineTo(x + w, y + h - radius);
        c2d.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        c2d.lineTo(x + radius, y + h);
        c2d.quadraticCurveTo(x, y + h, x, y + h - radius);
        c2d.lineTo(x, y + radius);
        c2d.quadraticCurveTo(x, y, x + radius, y);
        c2d.closePath();
      }
    };

    // Helper pour dessiner un pare-choc doré à chevrons sur les angles biseautés
    const drawBumperChamfer = (
      c2d: CanvasRenderingContext2D,
      x1: number,
      y1: number,
      x2: number,
      y2: number
    ) => {
      c2d.save();
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);

      // 1. Plaque de base métallique
      c2d.strokeStyle = '#1E293B';
      c2d.lineWidth = 14;
      c2d.lineCap = 'round';
      c2d.beginPath();
      c2d.moveTo(x1, y1);
      c2d.lineTo(x2, y2);
      c2d.stroke();

      // 2. Bandes de danger alternées (Chevrons)
      c2d.strokeStyle = '#B45309';
      c2d.lineWidth = 10;
      c2d.lineCap = 'butt';
      c2d.setLineDash([9, 9]);
      c2d.beginPath();
      c2d.moveTo(x1 + (dx / len) * 8, y1 + (dy / len) * 8);
      c2d.lineTo(x2 - (dx / len) * 8, y2 - (dy / len) * 8);
      c2d.stroke();
      c2d.setLineDash([]);

      // 3. Rail de rebond ultra-lumineux doré
      c2d.strokeStyle = '#FDE047';
      c2d.lineWidth = 4;
      c2d.lineCap = 'round';
      c2d.shadowColor = '#F59E0B';
      c2d.shadowBlur = 14;
      c2d.beginPath();
      c2d.moveTo(x1, y1);
      c2d.lineTo(x2, y2);
      c2d.stroke();

      // 4. Rivets d'extrémité
      const drawBolt = (bx: number, by: number) => {
        c2d.beginPath();
        c2d.arc(bx, by, 4.5, 0, Math.PI * 2);
        c2d.fillStyle = '#FFFFFF';
        c2d.shadowColor = '#FDE047';
        c2d.shadowBlur = 8;
        c2d.fill();
      };
      drawBolt(x1, y1);
      drawBolt(x2, y2);
      c2d.restore();
    };

    // Helper pour dessiner les murs latéraux fixes en composite néon
    const drawLateralWall = (
      c2d: CanvasRenderingContext2D,
      x1: number,
      y1: number,
      x2: number,
      y2: number
    ) => {
      c2d.save();
      // Base blindée
      c2d.strokeStyle = '#1E293B';
      c2d.lineWidth = 9;
      c2d.lineCap = 'square';
      c2d.beginPath();
      c2d.moveTo(x1, y1);
      c2d.lineTo(x2, y2);
      c2d.stroke();

      // Rail néon cyan électrique
      c2d.strokeStyle = '#38BDF8';
      c2d.lineWidth = 3.5;
      c2d.shadowColor = '#38BDF8';
      c2d.shadowBlur = 10;
      c2d.beginPath();
      c2d.moveTo(x1, y1);
      c2d.lineTo(x2, y2);
      c2d.stroke();

      // LED de bordure
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.hypot(dx, dy);
      const steps = Math.floor(dist / 32);
      c2d.fillStyle = '#F0F9FF';
      c2d.shadowColor = '#38BDF8';
      c2d.shadowBlur = 6;
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 1);
        c2d.beginPath();
        c2d.arc(x1 + dx * t, y1 + dy * t, 2.2, 0, Math.PI * 2);
        c2d.fill();
      }
      c2d.restore();
    };

    // Helper pour dessiner un poteau 3D
    const draw3DPost = (
      c2d: CanvasRenderingContext2D,
      x: number,
      y: number,
      teamColor: string
    ) => {
      c2d.save();
      // Anneau de base lumineux
      c2d.beginPath();
      c2d.arc(x, y, 7.5, 0, Math.PI * 2);
      c2d.fillStyle = '#0F172A';
      c2d.strokeStyle = teamColor;
      c2d.lineWidth = 2.5;
      c2d.shadowColor = teamColor;
      c2d.shadowBlur = 10;
      c2d.fill();
      c2d.stroke();

      // Cœur de poteau blanc métallisé
      c2d.beginPath();
      c2d.arc(x, y, 4.5, 0, Math.PI * 2);
      c2d.fillStyle = '#FFFFFF';
      c2d.shadowColor = '#FFFFFF';
      c2d.shadowBlur = 6;
      c2d.fill();

      // Éclat de lumière spéculaire
      c2d.beginPath();
      c2d.arc(x - 1.2, y - 1.2, 1.5, 0, Math.PI * 2);
      c2d.fillStyle = '#FFFFFF';
      c2d.fill();
      c2d.restore();
    };

    // Helper pour projecteur de stade volumétrique
    const drawFloodlight = (
      c2d: CanvasRenderingContext2D,
      fx: number,
      fy: number,
      targetX: number,
      targetY: number
    ) => {
      c2d.save();
      const angle = Math.atan2(targetY - fy, targetX - fx);

      // Faisceau lumineux doux projeté vers le terrain
      const beamGrad = c2d.createRadialGradient(fx, fy, 15, fx, fy, 380);
      beamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.10)');
      beamGrad.addColorStop(0.35, 'rgba(56, 189, 248, 0.04)');
      beamGrad.addColorStop(0.8, 'rgba(56, 189, 248, 0.01)');
      beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      c2d.fillStyle = beamGrad;
      c2d.beginPath();
      c2d.moveTo(fx, fy);
      c2d.arc(fx, fy, 380, angle - 0.42, angle + 0.42);
      c2d.closePath();
      c2d.fill();

      // Structure mécanique du projecteur
      c2d.fillStyle = '#0F172A';
      c2d.strokeStyle = '#334155';
      c2d.lineWidth = 2;
      c2d.beginPath();
      c2d.arc(fx, fy, 13, 0, Math.PI * 2);
      c2d.fill();
      c2d.stroke();

      // 3 Ampoules LED intenses
      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);
      const offsets = [-6.5, 0, 6.5];
      offsets.forEach((off) => {
        const bx = fx + Math.cos(angle) * 4.5 + perpX * off;
        const by = fy + Math.sin(angle) * 4.5 + perpY * off;
        c2d.beginPath();
        c2d.arc(bx, by, 3, 0, Math.PI * 2);
        c2d.fillStyle = '#FFFFFF';
        c2d.shadowColor = '#38BDF8';
        c2d.shadowBlur = 10;
        c2d.fill();
      });
      c2d.restore();
    };

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const currentCombatants = combatantsRef.current;
      const currentBalls = ballsRef.current;
      const now = clock.now();

      ctx.save();

      // 1. Fond cosmique / Stade nocturne avec dégradé d'ambiance
      const bgGrad = ctx.createRadialGradient(400, 400, 120, 400, 400, 580);
      bgGrad.addColorStop(0, '#0E1729');
      bgGrad.addColorStop(0.55, '#070A14');
      bgGrad.addColorStop(1, '#020307');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Structure de tribunes / anneaux extérieurs subtils
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([12, 12]);
      ctx.strokeRect(20, 20, ARENA_SIZE - 40, ARENA_SIZE - 40);
      ctx.setLineDash([]);

      // 2. Quatre Projecteurs de Stade aux 4 coins extérieurs
      drawFloodlight(ctx, 42, 42, 400, 400);
      drawFloodlight(ctx, ARENA_SIZE - 42, 42, 400, 400);
      drawFloodlight(ctx, ARENA_SIZE - 42, ARENA_SIZE - 42, 400, 400);
      drawFloodlight(ctx, 42, ARENA_SIZE - 42, 400, 400);

      // 3. Pelouse Octogonale du Stade (Surface de Jeu Principale)
      const pitchGrad = ctx.createRadialGradient(400, 400, 50, 400, 400, 450);
      pitchGrad.addColorStop(0, '#101B2E');
      pitchGrad.addColorStop(0.7, '#0A111F');
      pitchGrad.addColorStop(1, '#060B14');
      ctx.fillStyle = pitchGrad;

      ctx.beginPath();
      ctx.moveTo(CORNER_CHAMFER, 0);
      ctx.lineTo(ARENA_SIZE - CORNER_CHAMFER, 0);
      ctx.lineTo(ARENA_SIZE, CORNER_CHAMFER);
      ctx.lineTo(ARENA_SIZE, ARENA_SIZE - CORNER_CHAMFER);
      ctx.lineTo(ARENA_SIZE - CORNER_CHAMFER, ARENA_SIZE);
      ctx.lineTo(CORNER_CHAMFER, ARENA_SIZE);
      ctx.lineTo(0, ARENA_SIZE - CORNER_CHAMFER);
      ctx.lineTo(0, CORNER_CHAMFER);
      ctx.closePath();
      ctx.fill();

      // Grille cybernétique subtile sur le terrain
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.022)';
      ctx.lineWidth = 1;
      for (let x = 60; x < ARENA_SIZE; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ARENA_SIZE);
        ctx.stroke();
      }
      for (let y = 60; y < ARENA_SIZE; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(ARENA_SIZE, y);
        ctx.stroke();
      }

      // 4. Lignes Tactiques de Football / Arcade
      // A. Lignes de séparation des quadrants
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(GOAL_PADDING, 400);
      ctx.lineTo(ARENA_SIZE - GOAL_PADDING, 400);
      ctx.moveTo(400, GOAL_PADDING);
      ctx.lineTo(400, ARENA_SIZE - GOAL_PADDING);
      ctx.stroke();
      ctx.setLineDash([]);

      // B. Zones de surface / Creases (D-Zones) devant chaque but
      const drawGoalCrease = (cx: number, cy: number, startA: number, endA: number) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 105, startA, endA);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.03)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
      };
      drawGoalCrease(400, ARENA_SIZE - GOAL_PADDING, Math.PI, 0);
      drawGoalCrease(400, GOAL_PADDING, 0, Math.PI);
      drawGoalCrease(GOAL_PADDING, 400, -Math.PI / 2, Math.PI / 2);
      drawGoalCrease(ARENA_SIZE - GOAL_PADDING, 400, Math.PI / 2, -Math.PI / 2);

      // C. Grand Cercle Central et Gyroscope d'Énergie
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(400, 400, 150, 0, Math.PI * 2);
      ctx.stroke();

      // Encoches radiales du cercle central
      for (let i = 0; i < 8; i++) {
        const rad = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(400 + Math.cos(rad) * 144, 400 + Math.sin(rad) * 144);
        ctx.lineTo(400 + Math.cos(rad) * 156, 400 + Math.sin(rad) * 156);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.stroke();
      }

      // Cercle intérieur et noyau glowing
      const coreGrad = ctx.createRadialGradient(400, 400, 0, 400, 400, 75);
      coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
      coreGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.05)');
      coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(400, 400, 75, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(400, 400, 75, 0, Math.PI * 2);
      ctx.stroke();

      // Point central du coup d'envoi
      ctx.beginPath();
      ctx.arc(400, 400, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;

      // 5. Pare-chocs Biseautés Rebondissants Dorés (Chamfers aux 4 coins)
      drawBumperChamfer(ctx, 34, 106, 106, 34); // Haut-Gauche
      drawBumperChamfer(ctx, 694, 34, 766, 106); // Haut-Droite
      drawBumperChamfer(ctx, 766, 694, 694, 766); // Bas-Droite
      drawBumperChamfer(ctx, 106, 766, 34, 694); // Bas-Gauche

      // 6. Murs Solides Latéraux (Entre les pare-chocs et les poteaux de but)
      // Nord
      drawLateralWall(ctx, 106, 34, GOAL_START, 34);
      drawLateralWall(ctx, GOAL_END, 34, 694, 34);
      // Sud
      drawLateralWall(ctx, 106, 766, GOAL_START, 766);
      drawLateralWall(ctx, GOAL_END, 766, 694, 766);
      // Ouest
      drawLateralWall(ctx, 34, 106, 34, GOAL_START);
      drawLateralWall(ctx, 34, GOAL_END, 34, 694);
      // Est
      drawLateralWall(ctx, 766, 106, 766, GOAL_START);
      drawLateralWall(ctx, 766, GOAL_END, 766, 694);

      // 7. Cages de But en Profondeur 3D et Poteaux Lumineux
      currentCombatants.forEach((c) => {
        const teamColor = c.color;

        ctx.save();
        // A. Fond de cage avec filet croisé
        let netX = 0, netY = 0, netW = 0, netH = 0;
        let post1 = { x: 0, y: 0 };
        let post2 = { x: 0, y: 0 };

        if (c.side === 'south') {
          netX = GOAL_START; netY = ARENA_SIZE - GOAL_PADDING; netW = GOAL_WIDTH; netH = GOAL_PADDING;
          post1 = { x: GOAL_START, y: ARENA_SIZE - GOAL_PADDING };
          post2 = { x: GOAL_END, y: ARENA_SIZE - GOAL_PADDING };
        } else if (c.side === 'north') {
          netX = GOAL_START; netY = 0; netW = GOAL_WIDTH; netH = GOAL_PADDING;
          post1 = { x: GOAL_START, y: GOAL_PADDING };
          post2 = { x: GOAL_END, y: GOAL_PADDING };
        } else if (c.side === 'west') {
          netX = 0; netY = GOAL_START; netW = GOAL_PADDING; netH = GOAL_WIDTH;
          post1 = { x: GOAL_PADDING, y: GOAL_START };
          post2 = { x: GOAL_PADDING, y: GOAL_END };
        } else if (c.side === 'east') {
          netX = ARENA_SIZE - GOAL_PADDING; netY = GOAL_START; netW = GOAL_PADDING; netH = GOAL_WIDTH;
          post1 = { x: ARENA_SIZE - GOAL_PADDING, y: GOAL_START };
          post2 = { x: ARENA_SIZE - GOAL_PADDING, y: GOAL_END };
        }

        // Dégradé de profondeur dans la cage
        const cageGrad = ctx.createLinearGradient(
          netX, netY,
          c.side === 'east' || c.side === 'west' ? netX + netW : netX,
          c.side === 'south' || c.side === 'north' ? netY + netH : netY
        );
        cageGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)');
        cageGrad.addColorStop(1, 'rgba(2, 6, 14, 0.98)');
        ctx.fillStyle = cageGrad;
        ctx.fillRect(netX, netY, netW, netH);

        // Filet croisé haute précision
        ctx.save();
        ctx.beginPath();
        ctx.rect(netX, netY, netW, netH);
        ctx.clip();
        ctx.strokeStyle = `${teamColor}33`;
        ctx.lineWidth = 1;
        const spacing = 14;
        for (let off = -netH; off < netW + netH; off += spacing) {
          ctx.beginPath();
          ctx.moveTo(netX + off, netY);
          ctx.lineTo(netX + off + netH, netY + netH);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(netX + off + netH, netY);
          ctx.lineTo(netX + off, netY + netH);
          ctx.stroke();
        }
        ctx.restore();

        // Ligne de but blanche lumineuse
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = teamColor;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(post1.x, post1.y);
        ctx.lineTo(post2.x, post2.y);
        ctx.stroke();

        // Poteaux 3D solides
        draw3DPost(ctx, post1.x, post1.y, teamColor);
        draw3DPost(ctx, post2.x, post2.y, teamColor);

        // B. Si joueur éliminé : Barrière laser infranchissable & Affichage clair
        if (!c.isAlive) {
          ctx.save();

          // 1. Fond semi-transparent rouge de la zone de but bloquée
          let gx = 0, gy = 0, gw = 0, gh = 0;
          if (c.side === 'south') {
            gx = GOAL_START; gy = ARENA_SIZE - GOAL_PADDING; gw = GOAL_WIDTH; gh = GOAL_PADDING;
          } else if (c.side === 'north') {
            gx = GOAL_START; gy = 0; gw = GOAL_WIDTH; gh = GOAL_PADDING;
          } else if (c.side === 'west') {
            gx = 0; gy = GOAL_START; gw = GOAL_PADDING; gh = GOAL_WIDTH;
          } else if (c.side === 'east') {
            gx = ARENA_SIZE - GOAL_PADDING; gy = GOAL_START; gw = GOAL_PADDING; gh = GOAL_WIDTH;
          }
          ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
          ctx.fillRect(gx, gy, gw, gh);

          // 2. Ligne laser infranchissable rouge vif
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 5;
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(post1.x, post1.y);
          ctx.lineTo(post2.x, post2.y);
          ctx.stroke();

          // 3. Grille laser hachurée rouge clignotante
          const pulse = 0.45 + Math.sin(now / 140) * 0.25;
          ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.moveTo(post1.x, post1.y);
          ctx.lineTo(post2.x, post2.y);
          ctx.stroke();
          ctx.setLineDash([]);

          // 4. Grand Badge d'Élimination parfaitement lisible sur le terrain
          const midX = (post1.x + post2.x) / 2;
          const midY = (post1.y + post2.y) / 2;
          const bannerText = c.isHuman ? '💀 ÉLIMINÉ ❌' : `💀 ${c.avatar} ${c.name} : ÉLIMINÉ ❌`;
          ctx.font = 'bold 16px system-ui';
          const bannerW = ctx.measureText(bannerText).width + 24;
          const bannerH = 28;

          let banX = midX - bannerW / 2;
          let banY = midY - bannerH / 2;
          if (c.side === 'south') banY = midY - 26;
          else if (c.side === 'north') banY = midY + 12;
          else if (c.side === 'west') banX = midX + 14;
          else if (c.side === 'east') banX = midX - bannerW - 14;

          ctx.fillStyle = 'rgba(20, 4, 4, 0.94)';
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 2.5;
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 10;
          drawRoundedRect(ctx, banX, banY, bannerW, bannerH, 8);
          ctx.fill();
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.fillStyle = '#FCA5A5';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(bannerText, banX + bannerW / 2, banY + bannerH / 2 + 0.5);

          ctx.restore();
          return;
        }

        // C. Gardien / Shield Drone (Rétréci, Aérodynamique & Haute Définition)
        const halfLen = c.paddleLength / 2;
        const isMe = c.isHuman;

        let px = 0, py = 0, pw = 0, ph = 0;
        let frontFace: 'top' | 'bottom' | 'left' | 'right' = 'top';

        if (c.side === 'south') {
          px = c.pos - halfLen;
          py = ARENA_SIZE - GOAL_PADDING;
          pw = c.paddleLength;
          ph = PADDLE_THICKNESS;
          frontFace = 'top';
        } else if (c.side === 'north') {
          px = c.pos - halfLen;
          py = GOAL_PADDING - PADDLE_THICKNESS;
          pw = c.paddleLength;
          ph = PADDLE_THICKNESS;
          frontFace = 'bottom';
        } else if (c.side === 'west') {
          px = GOAL_PADDING - PADDLE_THICKNESS;
          py = c.pos - halfLen;
          pw = PADDLE_THICKNESS;
          ph = c.paddleLength;
          frontFace = 'right';
        } else if (c.side === 'east') {
          px = ARENA_SIZE - GOAL_PADDING;
          py = c.pos - halfLen;
          pw = PADDLE_THICKNESS;
          ph = c.paddleLength;
          frontFace = 'left';
        }

        // Lueur néon intense autour du gardien
        ctx.shadowColor = teamColor;
        ctx.shadowBlur = 16;

        // Corps du gardien en dégradé bicolore moderne
        let paddleGrad: CanvasGradient;
        if (frontFace === 'top') {
          paddleGrad = ctx.createLinearGradient(px, py + ph, px, py);
        } else if (frontFace === 'bottom') {
          paddleGrad = ctx.createLinearGradient(px, py, px, py + ph);
        } else if (frontFace === 'right') {
          paddleGrad = ctx.createLinearGradient(px, py, px + pw, py);
        } else {
          paddleGrad = ctx.createLinearGradient(px + pw, py, px, py);
        }
        paddleGrad.addColorStop(0, '#0F172A');
        paddleGrad.addColorStop(0.45, teamColor);
        paddleGrad.addColorStop(1, '#FFFFFFE8');

        ctx.fillStyle = paddleGrad;
        drawRoundedRect(ctx, px, py, pw, ph, 7);
        ctx.fill();

        // Lame déflectrice d'énergie sur la face avant du gardien
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = teamColor;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        if (frontFace === 'top') {
          ctx.moveTo(px + 4, py);
          ctx.lineTo(px + pw - 4, py);
        } else if (frontFace === 'bottom') {
          ctx.moveTo(px + 4, py + ph);
          ctx.lineTo(px + pw - 4, py + ph);
        } else if (frontFace === 'right') {
          ctx.moveTo(px + pw, py + 4);
          ctx.lineTo(px + pw, py + ph - 4);
        } else {
          ctx.moveTo(px, py + 4);
          ctx.lineTo(px, py + ph - 4);
        }
        ctx.stroke();

        // Cœur central / LED du gardien
        const centerX = px + pw / 2;
        const centerY = py + ph / 2;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3, 0, Math.PI * 2);
        ctx.fillStyle = teamColor;
        ctx.shadowColor = teamColor;
        ctx.shadowBlur = 8;
        ctx.fill();

        // Badge flottant du Joueur & Cœurs de Vies (Haute Lisibilité)
        ctx.shadowBlur = 0;
        ctx.font = 'bold 16px system-ui';
        const heartIcons = c.lives === 2 ? '❤️❤️' : '⚠️ 💔 1 VIE';
        const badgeText = isMe ? heartIcons : `${c.avatar} ${c.name} ${heartIcons}`;
        const textWidth = ctx.measureText(badgeText).width;
        const badgeW = textWidth + (isMe ? 18 : 24);
        const badgeH = 28;

        let badgeX = centerX - badgeW / 2;
        let badgeY = centerY;
        if (c.side === 'south') {
          badgeY = py - 30;
        } else if (c.side === 'north') {
          badgeY = py + ph + 10;
        } else if (c.side === 'west') {
          badgeX = px + pw + 12;
          badgeY = centerY - badgeH / 2;
        } else if (c.side === 'east') {
          badgeX = px - badgeW - 12;
          badgeY = centerY - badgeH / 2;
        }

        // Fond du badge en verre sombre à fort contraste
        ctx.fillStyle = 'rgba(4, 7, 14, 0.95)';
        ctx.strokeStyle = isMe ? '#F59E0B' : c.lives === 1 ? '#EF4444' : teamColor;
        ctx.lineWidth = isMe || c.lives === 1 ? 3 : 2;
        ctx.shadowColor = c.lives === 1 ? '#EF4444' : teamColor;
        ctx.shadowBlur = c.lives === 1 ? 14 : 8;
        drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 8);
        ctx.fill();
        ctx.stroke();

        // Texte du badge net et lumineux
        ctx.shadowBlur = 0;
        ctx.fillStyle = isMe ? '#FDE047' : c.lives === 1 ? '#FCA5A5' : '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 0.5);

        ctx.restore();
      });

      // 8. Ondes de Choc Sphériques (Impulse Blast & Buts)
      shockwavesRef.current.forEach((sw, idx) => {
        sw.radius += 360 * (1 / 60);
        sw.alpha -= 1.8 * (1 / 60);
        if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
          shockwavesRef.current.splice(idx, 1);
          return;
        }

        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = 3.5;
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // 9. Balles Élémentaires et Traînées de Comète
      currentBalls.forEach((ball) => {
        const elem = ELEMENT_COLORS[ball.element];

        // Traînée lumineuse
        for (let i = 0; i < ball.trail.length; i++) {
          const pt = ball.trail[i];
          const alpha = (i + 1) / ball.trail.length;
          const radius = ball.radius * (0.35 + alpha * 0.65);
          ctx.save();
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = elem.main;
          ctx.globalAlpha = alpha * 0.45;
          ctx.fill();
          ctx.restore();
        }

        // Cœur de la balle avec double halo dynamique selon la vitesse
        ctx.save();
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = elem.glow;
        const isFast = ball.speed > 520;
        ctx.shadowBlur = isFast ? 30 : 20;
        ctx.fill();

        ctx.strokeStyle = elem.main;
        ctx.lineWidth = isFast ? 3.5 : 2.5;
        ctx.stroke();
        ctx.restore();
      });

      // 10. Particules d'Impact et d'Étincelles
      particlesRef.current.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 1 / p.maxLife;
        if (p.life <= 0) {
          particlesRef.current.splice(idx, 1);
          return;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
      animId = clock.requestAnimationFrame(render);
    };

    animId = clock.requestAnimationFrame(render);
    return () => clock.cancelAnimationFrame(animId);
  }, [clock]);

  const myCombatant = combatants.find((c) => c.isHuman);
  const aliveCombatants = combatants.filter((c) => c.isAlive);
  const isMeAlive = myCombatant ? myCombatant.isAlive : false;

  const finalRankings = [
    ...aliveCombatants.sort((a, b) => b.lives - a.lives),
    ...[...eliminationOrder].reverse(),
  ];

  const myRank = finalRankings.findIndex((c) => c.isHuman) + 1;

  const handleFinishMatch = () => {
    const rankPoints = [100, 70, 45, 20];
    const finalScore = rankPoints[myRank - 1] || 20;
    onFinish(finalScore);
  };

  return (
    <div className={`w-full flex flex-col items-center select-none text-white ${isTvMode ? 'h-full justify-between' : 'h-full flex-1 min-h-0 justify-between'}`}>
      {/* Top Status & Scoreboard Bar : Tableau des scores en direct & Vies des 4 Gardiens */}
      <div className={`w-full ${isTvMode ? 'max-w-none' : 'max-w-4xl'} px-2.5 sm:px-4 py-2 rounded-2xl bg-[#080C14]/95 border border-white/20 shadow-2xl mb-1.5 shrink-0`}>
        {/* Ligne 1 : Chrono, Vitesse, Compteur de survivants & Statut du joueur */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded-xl bg-blue-950/80 border border-blue-500/50 text-blue-300 font-mono font-black text-xs sm:text-sm">
              ⏱️ {matchTime}s
            </span>
            {matchTime >= 5 && (
              <span
                className={`px-2 py-0.5 rounded-lg border text-[10px] sm:text-xs font-mono font-black flex items-center gap-1 transition-all ${
                  matchTime >= 25
                    ? 'bg-red-950/80 border-red-500 text-red-300 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                    : matchTime >= 15
                    ? 'bg-amber-950/80 border-amber-500 text-amber-300'
                    : 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                }`}
                title="Vitesse des balles en accélération continue"
              >
                ⚡ x{Math.min(2.3, (340 + matchTime * 7.5) / 340).toFixed(1)}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-xl bg-purple-950/80 border border-purple-500/50 text-purple-200 font-black text-xs sm:text-sm flex items-center gap-1">
              👥 <b className="text-white">{aliveCombatants.length}</b> / 4 EN VIE
            </span>
          </div>

          {/* Vies du joueur local (Gros indicateur) */}
          {!isTvMode && myCombatant && (
            <div
              className={`px-3 py-1 rounded-xl border-2 font-black text-xs sm:text-sm shrink-0 flex items-center gap-1.5 transition-all ${
                myCombatant.lives === 2
                  ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                  : myCombatant.lives === 1
                  ? 'bg-amber-950/90 border-amber-400 text-amber-300 animate-pulse shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                  : 'bg-red-950/90 border-red-500 text-red-300'
              }`}
            >
              <span className="text-[11px] sm:text-xs uppercase tracking-wider text-gray-300 font-bold hidden sm:inline">
                Moi :
              </span>
              <span className="text-sm sm:text-base font-extrabold">
                {myCombatant.lives === 2 ? '❤️❤️ (2 VIES)' : myCombatant.lives === 1 ? '⚠️ 💔 (1 VIE !)' : '💀 ÉLIMINÉ'}
              </span>
            </div>
          )}
        </div>

        {/* Ligne 2 : Grille des 4 Joueurs avec indication claire EN VIE / 1 VIE / ÉLIMINÉ */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 w-full pt-1.5">
          {combatants.map((c) => {
            const isMe = c.isHuman;
            const isAlive = c.isAlive;
            const lives = c.lives;
            return (
              <div
                key={c.id}
                className={`relative flex flex-col items-center justify-center py-1.5 px-1 sm:px-2 rounded-xl border text-center transition-all ${
                  !isAlive
                    ? 'bg-neutral-900/90 border-red-500/40 text-gray-400 shadow-inner'
                    : lives === 1
                    ? 'bg-amber-950/80 border-2 border-amber-400 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.35)] animate-pulse'
                    : isMe
                    ? 'bg-emerald-950/80 border-2 border-emerald-400 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                    : 'bg-black/60 border border-white/20 text-gray-200'
                }`}
              >
                {/* En-tête joueur avec avatar et nom */}
                <div className="flex items-center gap-1 max-w-full truncate">
                  <span className="text-sm sm:text-base shrink-0">{c.avatar}</span>
                  <span
                    className={`text-xs sm:text-sm font-black truncate ${!isAlive ? 'line-through text-gray-500' : ''}`}
                    style={{ color: isAlive ? (isMe ? '#FDE047' : c.color) : undefined }}
                  >
                    {c.name}
                  </span>
                  {isMe && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-400 text-black font-black uppercase shrink-0">
                      Moi
                    </span>
                  )}
                </div>

                {/* Badge Statut Univoque */}
                <div className="mt-0.5">
                  {isAlive ? (
                    lives === 2 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-emerald-400">
                        ❤️❤️ <span className="hidden sm:inline text-emerald-300 font-bold">EN VIE</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[11px] sm:text-xs font-black text-amber-400">
                        💔 <span className="text-amber-300 font-extrabold">1 VIE !</span>
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-black text-red-500 uppercase tracking-tight">
                      💀 ÉLIMINÉ
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Canvas Viewport (Grande Arène Spacieuse, 100% visible) */}
      <div
        className={`relative w-full ${
          isTvMode
            ? 'flex-1 min-h-[460px] sm:min-h-[580px] rounded-3xl'
            : 'flex-1 min-h-0 rounded-2xl max-w-4xl'
        } overflow-hidden border border-white/15 shadow-2xl bg-[#080A0E] flex items-center justify-center p-1 sm:p-2`}
      >
        {/* Toast / Annonce d'élimination flash pour que tout le monde voie qui vient de mourir */}
        {lastEliminated && Date.now() - lastEliminated.time < 3500 && (
          <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none z-30 animate-bounce">
            <div className="px-4 sm:px-6 py-2 rounded-2xl bg-red-950/95 border-2 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.8)] backdrop-blur-md flex items-center gap-3 text-white">
              <span className="text-2xl sm:text-3xl animate-pulse">💀</span>
              <div className="text-left">
                <div className="text-[10px] sm:text-xs font-black text-red-400 uppercase tracking-wider">
                  JOUEUR ÉLIMINÉ !
                </div>
                <div className="text-sm sm:text-base font-black text-white">
                  {lastEliminated.avatar} {lastEliminated.name} est hors-jeu !
                </div>
              </div>
              <span className="text-xs font-mono font-black px-2 py-1 rounded-lg bg-black/70 border border-white/20 text-gray-300 shrink-0">
                {aliveCombatants.length} / 4 en vie
              </span>
            </div>
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={ARENA_SIZE}
          height={ARENA_SIZE}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="w-full h-full max-h-full max-w-full object-contain block cursor-ew-resize touch-none select-none mx-auto"
        />

        {/* Spectator notice if player died */}
        {!isTvMode && !isMeAlive && !isGameOver && (
          <div className="absolute top-3 right-3 px-3.5 py-2 rounded-xl bg-black/90 border border-red-500 shadow-2xl flex items-center gap-2.5 backdrop-blur-md z-10">
            <div className="text-left">
              <div className="text-xs font-black text-red-400">💀 2 Buts encaissés !</div>
              <div className="text-[11px] font-extrabold text-amber-300">
                Vous terminez {myRank}e place (+{[100, 70, 45, 20][myRank - 1] || 20} pts)
              </div>
            </div>
            <button
              type="button"
              onClick={handleFinishMatch}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase active:scale-95 cursor-pointer shadow-lg"
            >
              Valider le score
            </button>
          </div>
        )}

        {/* Game Over Screen (Phone only) */}
        {!isTvMode && isGameOver && (
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-fade-in z-20 overflow-y-auto">
            <div className="text-5xl mb-1">{isMeAlive ? '👑' : '🏁'}</div>
            <h3 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-wider mb-0.5">
              {myRank === 1 ? '🥇 Victoire Royale !' : `${myRank}e Place`}
            </h3>
            <p className="text-xs sm:text-sm text-gray-300 mb-3">
              {isMeAlive
                ? 'Dernier gardien survivant avec les cages protégées !'
                : 'Vous avez concédé 2 buts. Le match est terminé !'}
            </p>

            {/* Score Récapitulatif Complet & Lisible */}
            <div className="w-full max-w-sm rounded-2xl bg-white/5 border border-white/20 p-3 mb-4 space-y-2">
              <div className="text-xs font-black uppercase text-amber-400 tracking-wider flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Classement Final</span>
                <span>Points Gagnés</span>
              </div>

              {finalRankings.map((c, idx) => {
                const pts = [100, 70, 45, 20][idx] || 20;
                const isMe = c.isHuman;
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '4️⃣';
                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-black transition-all ${
                      isMe
                        ? 'bg-amber-500/20 border-2 border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.25)]'
                        : 'bg-black/40 border border-white/10 text-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="text-base sm:text-lg">{medal}</span>
                      <span className="truncate">{c.avatar} {c.name} {isMe ? '(Vous)' : ''}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono shrink-0">
                      <span className="text-[10px] sm:text-xs text-gray-400">
                        {c.isAlive ? '👑 Survivant' : '💀 Éliminé'}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-emerald-400">
                        +{pts} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleFinishMatch}
              className="w-full max-w-sm py-3.5 rounded-2xl bg-linear-to-r from-[#4E875F] to-[#B85D19] border border-white/30 text-white font-black uppercase text-sm tracking-wider shadow-2xl active:scale-95 cursor-pointer"
            >
              Enregistrer mon score (+{[100, 70, 45, 20][myRank - 1] || 20} pts)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
