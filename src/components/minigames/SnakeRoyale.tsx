import { useMiniGameClock } from './useMiniGameClock';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Player } from '../../types/game';

interface SnakeRoyaleProps {
  players?: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

interface Point {
  x: number;
  y: number;
}

interface Apple {
  id: number;
  x: number;
  y: number;
  type: 'normal' | 'golden';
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

interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  alpha: number;
}

interface Snake {
  id: string;
  name: string;
  avatar: string;
  color: string;
  headColor: string;
  isHuman: boolean;
  isAlive: boolean;
  body: Point[];
  prevBody: Point[]; // For fluid 60 FPS sub-tick linear interpolation
  dir: Point;
  nextDir: Point;
  apples: number;
  growthPending: number;
  deathReason?: string;
}

interface HudStats {
  aliveCount: number;
  totalCount: number;
  myApples: number;
  topScore: number;
  myAlive: boolean;
  myDeathReason?: string;
  myLength: number;
  myRank: number;
  rankedSnakes: {
    id: string;
    name: string;
    avatar: string;
    isHuman: boolean;
    isAlive: boolean;
    apples: number;
    length: number;
  }[];
}

const CELL_SIZE = 22;
const TICK_MS = 100; // 10 updates per second for simulation, rendered at 60+ FPS via interpolation

// Bot snakes pool
const BOT_TEMPLATES = [
  { id: 'bot_cobra', name: 'Cobra Royal', avatar: '🐍', color: '#10B981', headColor: '#059669' },
  { id: 'bot_viper', name: 'Vipère Dorée', avatar: '🦎', color: '#EAB308', headColor: '#CA8A04' },
  { id: 'bot_python', name: 'Python Aztec', avatar: '🐉', color: '#8B5CF6', headColor: '#7C3AED' },
  { id: 'bot_mamba', name: 'Mamba Écarlate', avatar: '🦖', color: '#EF4444', headColor: '#DC2626' },
  { id: 'bot_anaconda', name: 'Anaconda Solaire', avatar: '🐊', color: '#F97316', headColor: '#EA580C' },
  { id: 'bot_hydra', name: 'Hydre Sombre', avatar: '🐲', color: '#06B6D4', headColor: '#0891B2' },
];

// Helper to sort snakes:
// 1. Le dernier survivant prend automatiquement la 1re place 👑
// 2. Ensuite, le classement est calculé selon les pommes ramassées (b.apples - a.apples)
const getSortedSnakes = (snakes: Snake[]) => {
  const aliveSnakes = snakes.filter((s) => s.isAlive);
  const deadSnakes = snakes.filter((s) => !s.isAlive);

  // Cas 1 : Exactement 1 survivant (victoire royale)
  if (aliveSnakes.length === 1) {
    const survivor = aliveSnakes[0];
    const sortedDead = [...deadSnakes].sort((a, b) => {
      if (b.apples !== a.apples) return b.apples - a.apples;
      return b.body.length - a.body.length;
    });
    return [survivor, ...sortedDead];
  }

  // Cas 2 : Plusieurs serpents encore vivants pendant la partie
  // Les vivants en tête (triés par pommes), puis les morts (triés par pommes)
  const sortedAlive = [...aliveSnakes].sort((a, b) => {
    if (b.apples !== a.apples) return b.apples - a.apples;
    return b.body.length - a.body.length;
  });
  const sortedDead = [...deadSnakes].sort((a, b) => {
    if (b.apples !== a.apples) return b.apples - a.apples;
    return b.body.length - a.body.length;
  });

  return [...sortedAlive, ...sortedDead];
};

export const SnakeRoyaleGame: React.FC<SnakeRoyaleProps> = ({
  players = [],
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  onFinish,
}) => {
  const clock = useMiniGameClock();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // View mode is strictly locked: TV sees full panoramic arena, player follow-tracks their snake
  const viewMode = isTvMode ? 'full_map' : 'follow';

  // Audio synthesizer using Web Audio API
  const playSfx = useCallback((type: 'eat' | 'golden' | 'death' | 'win') => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'eat') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.07);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now);
        osc.stop(now + 0.07);
      } else if (type === 'golden') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(1160, now + 0.15);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'death') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.28);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);
      } else if (type === 'win') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523, now);
        osc.frequency.setValueAtTime(659, now + 0.1);
        osc.frequency.setValueAtTime(784, now + 0.2);
        osc.frequency.setValueAtTime(1046, now + 0.3);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now);
        osc.stop(now + 0.45);
      }
    } catch {
      // Audio blocked before user gesture
    }
  }, []);

  // Arena Grid Dimensions
  const gridDimsRef = useRef<{ cols: number; rows: number }>({ cols: 50, rows: 36 });

  // Game Entities Refs for 60+ FPS zero-overhead simulation
  const snakesRef = useRef<Snake[]>([]);
  const applesRef = useRef<Apple[]>([]);
  const isGameOverRef = useRef(false);
  const lastTickTimeRef = useRef<number>(clock.now());

  // Visual effects
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const cameraRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // React UI States (No timer!)
  const [isGameOver, setIsGameOver] = useState(false);
  const [spectating, setSpectating] = useState(false);
  const [killFeed, setKillFeed] = useState<{ id: number; text: string }[]>([]);
  const [hudStats, setHudStats] = useState<HudStats>({
    aliveCount: 0,
    totalCount: 0,
    myApples: 0,
    topScore: 0,
    myAlive: true,
    myLength: 4,
    myRank: 1,
    rankedSnakes: [],
  });

  // Target apple count helper (very high density)
  const getTargetAppleCount = useCallback((cols: number, rows: number) => {
    return Math.max(90, Math.floor(cols * rows * 0.065));
  }, []);

  // Apple Spawner across full fixed arena
  const spawnApples = useCallback(
    (
      count: number,
      cols: number,
      rows: number,
      existingApples: Apple[],
      snakes: Snake[]
    ): Apple[] => {
      const occupied = new Set<string>();
      existingApples.forEach((a) => occupied.add(`${a.x},${a.y}`));
      snakes.forEach((s) => {
        if (s.isAlive) {
          s.body.forEach((seg) => occupied.add(`${seg.x},${seg.y}`));
        }
      });

      const spawned: Apple[] = [];
      let attempts = 0;
      const maxAttempts = count * 25;

      while (spawned.length < count && attempts < maxAttempts) {
        attempts++;
        const x = Math.floor(Math.random() * (cols - 2)) + 1;
        const y = Math.floor(Math.random() * (rows - 2)) + 1;
        const key = `${x},${y}`;

        if (!occupied.has(key)) {
          occupied.add(key);
          const isGolden = Math.random() < 0.20; // 20% golden apples (+2 segments and score)
          spawned.push({
            id: Date.now() + Math.random() + spawned.length,
            x,
            y,
            type: isGolden ? 'golden' : 'normal',
          });
        }
      }
      return spawned;
    },
    []
  );

  // Push kill announcement
  const addKillFeed = useCallback((text: string) => {
    setKillFeed((prev) => [{ id: Date.now() + Math.random(), text }, ...prev.slice(0, 4)]);
  }, []);

  // Add explosion particles
  const createExplosion = (x: number, y: number, color: string) => {
    const px = x * CELL_SIZE + CELL_SIZE / 2;
    const py = y * CELL_SIZE + CELL_SIZE / 2;
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + Math.random() * 0.4;
      const speed = Math.random() * 4.5 + 2;
      particlesRef.current.push({
        id: Date.now() + Math.random(),
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 1,
        maxLife: Math.random() * 22 + 18,
        size: Math.random() * 4 + 3,
      });
    }
  };

  // Add floating text
  const addFloatingText = (text: string, x: number, y: number, color = '#FFD700') => {
    floatingTextsRef.current.push({
      id: Date.now() + Math.random(),
      text,
      x: x * CELL_SIZE + CELL_SIZE / 2,
      y: y * CELL_SIZE,
      color,
      alpha: 1,
    });
  };

  // Prepare participants and initial setup
  useEffect(() => {
    const list: Snake[] = [];
    const usedIds = new Set<string>();

    // 1. Add human/room players
    players.forEach((p) => {
      usedIds.add(p.id);
      list.push({
        id: p.id,
        name: p.name,
        avatar: p.avatar || '🐍',
        color: p.color || '#3B82F6',
        headColor: p.color || '#1D4ED8',
        isHuman: !isTvMode && p.id === myPlayerId,
        isAlive: true,
        body: [],
        prevBody: [],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        apples: 0,
        growthPending: 0,
      });
    });

    // If local player is not in list (training mode or solo) and not TV
    if (!isTvMode && !list.some((s) => s.id === myPlayerId)) {
      list.unshift({
        id: myPlayerId || 'local_me',
        name: 'Moi',
        avatar: '🐍',
        color: '#10B981',
        headColor: '#059669',
        isHuman: true,
        isAlive: true,
        body: [],
        prevBody: [],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        apples: 0,
        growthPending: 0,
      });
    }

    // 2. Add AI bots to have at least 5 snakes
    let botIdx = 0;
    while (list.length < 5 && botIdx < BOT_TEMPLATES.length) {
      const template = BOT_TEMPLATES[botIdx % BOT_TEMPLATES.length];
      const botId = `bot_${template.id}_${botIdx}`;
      if (!usedIds.has(botId)) {
        list.push({
          id: botId,
          name: template.name,
          avatar: template.avatar,
          color: template.color,
          headColor: template.headColor,
          isHuman: false,
          isAlive: true,
          body: [],
          prevBody: [],
          dir: { x: 1, y: 0 },
          nextDir: { x: 1, y: 0 },
          apples: 0,
          growthPending: 0,
        });
      }
      botIdx++;
    }

    // Fixed arena dimensions
    const totalCount = list.length;
    const cols = Math.max(46, 30 + totalCount * 4);
    const rows = Math.max(34, 22 + totalCount * 3);
    gridDimsRef.current = { cols, rows };

    // Initial snake placement in a wide circle facing inward
    const centerX = Math.floor(cols / 2);
    const centerY = Math.floor(rows / 2);
    const radiusX = Math.floor(cols * 0.35);
    const radiusY = Math.floor(rows * 0.35);

    list.forEach((snake, idx) => {
      const angle = (idx / totalCount) * 2 * Math.PI;
      const headX = Math.round(centerX + Math.cos(angle) * radiusX);
      const headY = Math.round(centerY + Math.sin(angle) * radiusY);

      const toCenterX = centerX - headX;
      const toCenterY = centerY - headY;
      let dir: Point = { x: 1, y: 0 };
      if (Math.abs(toCenterX) > Math.abs(toCenterY)) {
        dir = { x: toCenterX > 0 ? 1 : -1, y: 0 };
      } else {
        dir = { x: 0, y: toCenterY > 0 ? 1 : -1 };
      }

      // Initial 4 body segments
      const body: Point[] = [];
      for (let s = 0; s < 4; s++) {
        body.push({
          x: headX - dir.x * s,
          y: headY - dir.y * s,
        });
      }

      snake.body = body;
      snake.prevBody = body.map((p) => ({ ...p }));
      snake.dir = dir;
      snake.nextDir = dir;
      snake.growthPending = 0;
    });

    snakesRef.current = list;

    // Initial high-density apple spawning
    const targetAppleCount = getTargetAppleCount(cols, rows);
    const initialApples = spawnApples(targetAppleCount, cols, rows, [], list);
    applesRef.current = initialApples;

    // Initialize HUD stats
    const sorted = getSortedSnakes(list);
    const mySnake = list.find((s) => s.isHuman);
    setHudStats({
      aliveCount: list.filter((s) => s.isAlive).length,
      totalCount: list.length,
      myApples: mySnake?.apples || 0,
      topScore: sorted[0]?.apples || 0,
      myAlive: true,
      myLength: mySnake?.body.length || 4,
      myRank: 1,
      rankedSnakes: sorted.map((s) => ({
        id: s.id,
        name: s.name,
        avatar: s.avatar,
        isHuman: s.isHuman,
        isAlive: s.isAlive,
        apples: s.apples,
        length: s.body.length,
      })),
    });

    lastTickTimeRef.current = clock.now();
  }, [players, myPlayerId, isTvMode, getTargetAppleCount, spawnApples, clock]);

  // Handle player direction change with zero latency
  const handleSetDirection = useCallback((dx: number, dy: number) => {
    const list = snakesRef.current;
    const mySnake = list.find((s) => s.isHuman && s.isAlive);
    if (!mySnake) return;
    // Prevent 180-degree reversal into own neck
    if (mySnake.dir.x === -dx && mySnake.dir.y === -dy) return;
    if (mySnake.dir.x === dx && mySnake.dir.y === dy) return;
    mySnake.nextDir = { x: dx, y: dy };
  }, []);

  // Keyboard controls
  useEffect(() => {
    if (isTvMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW', 'KeyZ'].includes(e.code)) {
        e.preventDefault();
        handleSetDirection(0, -1);
      } else if (['ArrowDown', 'KeyS'].includes(e.code)) {
        e.preventDefault();
        handleSetDirection(0, 1);
      } else if (['ArrowLeft', 'KeyA', 'KeyQ'].includes(e.code)) {
        e.preventDefault();
        handleSetDirection(-1, 0);
      } else if (['ArrowRight', 'KeyD'].includes(e.code)) {
        e.preventDefault();
        handleSetDirection(1, 0);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSetDirection, isTvMode, clock]);

  // Touch Swipe controls
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isTvMode) return;
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isTvMode || !touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;

    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    const threshold = 16;

    if (Math.abs(deltaX) > threshold || Math.abs(deltaY) > threshold) {
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        handleSetDirection(deltaX > 0 ? 1 : -1, 0);
      } else {
        handleSetDirection(0, deltaY > 0 ? 1 : -1);
      }
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  // MAIN SIMULATION LOOP (Runs every TICK_MS = 100ms, until victory or player dies)
  useEffect(() => {
    if (isGameOver) return;

    let hudCounter = 0;

    const gameInterval = clock.setInterval(() => {
      const currentSnakes = snakesRef.current;
      const currentApples = applesRef.current;
      const cols = gridDimsRef.current.cols;
      const rows = gridDimsRef.current.rows;

      if (currentSnakes.length === 0) return;

      lastTickTimeRef.current = clock.now();

      // Deep clone snake state for the step
      const nextSnakes: Snake[] = currentSnakes.map((s) => ({
        ...s,
        body: [...s.body],
        prevBody: s.body.map((p) => ({ ...p })), // Record positions before moving for interpolation
      }));

      const newlyDeadSnakes: Snake[] = [];
      const eatenAppleIds = new Set<number>();
      const droppedApples: Apple[] = [];

      // 1. Process AI decisions for bot snakes
      nextSnakes.forEach((snake) => {
        if (!snake.isAlive || snake.isHuman || snake.body.length === 0) return;

        const head = snake.body[0];
        const curDir = snake.dir;
        const candidates: Point[] = [
          { x: 0, y: -1 }, // UP
          { x: 0, y: 1 },  // DOWN
          { x: -1, y: 0 }, // LEFT
          { x: 1, y: 0 },  // RIGHT
        ];

        // Disallow immediate 180° neck reversal
        const validCandidates = candidates.filter(
          (c) => !(c.x === -curDir.x && c.y === -curDir.y)
        );

        let bestDir = curDir;
        let bestScore = -999999;

        // Search nearest apple across entire fixed arena
        let targetApple: Apple | null = null;
        let minAppleDist = 99999;
        currentApples.forEach((ap) => {
          const dist = Math.abs(ap.x - head.x) + Math.abs(ap.y - head.y);
          if (dist < minAppleDist) {
            minAppleDist = dist;
            targetApple = ap;
          }
        });

        validCandidates.forEach((c) => {
          const nx = head.x + c.x;
          const ny = head.y + c.y;

          // Wall collision check
          if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) return;

          // Body collision check
          const hitsBody = currentSnakes.some((other) => {
            if (!other.isAlive) return false;
            return other.body.some((seg) => seg.x === nx && seg.y === ny);
          });
          if (hitsBody) return;

          let score = 2000;
          if (targetApple) {
            const dist = Math.abs(targetApple.x - nx) + Math.abs(targetApple.y - ny);
            score -= dist * 25;
            if (targetApple.type === 'golden') score += 180;
          }

          // Wall proximity avoidance
          if (nx === 0 || nx === cols - 1 || ny === 0 || ny === rows - 1) {
            score -= 220;
          }

          // Lookahead open neighbors
          let openNeighbors = 0;
          candidates.forEach((n) => {
            const nnx = nx + n.x;
            const nny = ny + n.y;
            if (nnx >= 0 && nnx < cols && nny >= 0 && nny < rows) {
              const blocked = currentSnakes.some(
                (o) => o.isAlive && o.body.some((s) => s.x === nnx && s.y === nny)
              );
              if (!blocked) openNeighbors++;
            }
          });
          score += openNeighbors * 35;

          if (score > bestScore) {
            bestScore = score;
            bestDir = c;
          }
        });

        snake.nextDir = bestDir;
      });

      // 2. Prepare next head positions
      const newHeads = new Map<string, Point>();
      nextSnakes.forEach((snake) => {
        if (!snake.isAlive || snake.body.length === 0) return;
        snake.dir = snake.nextDir;
        const head = snake.body[0];
        newHeads.set(snake.id, { x: head.x + snake.dir.x, y: head.y + snake.dir.y });
      });

      // 3. Collision checks: Fixed Arena Walls, Self & Other Snakes
      nextSnakes.forEach((snake) => {
        if (!snake.isAlive) return;
        const newHead = newHeads.get(snake.id);
        if (!newHead) return;

        // Wall collision
        if (newHead.x < 0 || newHead.x >= cols || newHead.y < 0 || newHead.y >= rows) {
          snake.isAlive = false;
          snake.deathReason = 'Mur heurté !';
          newlyDeadSnakes.push(snake);
          return;
        }

        // Self-collision
        if (snake.body.slice(0, -1).some((seg) => seg.x === newHead.x && seg.y === newHead.y)) {
          snake.isAlive = false;
          snake.deathReason = 'Collision contre son propre corps !';
          newlyDeadSnakes.push(snake);
          return;
        }

        // Other snake collision
        for (const other of nextSnakes) {
          if (!other.isAlive || other.id === snake.id) continue;
          if (other.body.some((seg) => seg.x === newHead.x && seg.y === newHead.y)) {
            snake.isAlive = false;
            snake.deathReason = `Heurt contre ${other.name} !`;
            newlyDeadSnakes.push(snake);
            return;
          }
        }

        // Head-on clash
        for (const other of nextSnakes) {
          if (!other.isAlive || other.id === snake.id) continue;
          const otherHead = newHeads.get(other.id);
          if (otherHead && otherHead.x === newHead.x && otherHead.y === newHead.y) {
            snake.isAlive = false;
            snake.deathReason = `Choc frontal avec ${other.name} !`;
            newlyDeadSnakes.push(snake);
            return;
          }
        }
      });

      // 4. Move alive snakes & handle apple eating and growth
      nextSnakes.forEach((snake) => {
        if (!snake.isAlive) return;
        const newHead = newHeads.get(snake.id);
        if (!newHead) return;

        const eatenApple = currentApples.find(
          (ap) => !eatenAppleIds.has(ap.id) && ap.x === newHead.x && ap.y === newHead.y
        );

        if (eatenApple) {
          eatenAppleIds.add(eatenApple.id);
          const gained = eatenApple.type === 'golden' ? 2 : 1;
          snake.apples += gained;
          snake.growthPending += gained;

          if (snake.isHuman) {
            playSfx(eatenApple.type === 'golden' ? 'golden' : 'eat');
          }
          addFloatingText(
            gained > 1 ? `+${gained} ⭐ Grandit !` : `+1 🍎 Grandit !`,
            newHead.x,
            newHead.y,
            eatenApple.type === 'golden' ? '#FBBF24' : '#4ADE80'
          );
        }

        // Unshift new head
        snake.body.unshift(newHead);

        // Growth logic: If growth pending, tail remains (snake grows longer!)
        if (snake.growthPending > 0) {
          snake.growthPending -= 1;
          // Ensure prevBody matches body length for smooth interpolation
          if (snake.prevBody.length < snake.body.length) {
            const lastPrev = snake.prevBody[snake.prevBody.length - 1] || newHead;
            snake.prevBody.push({ ...lastPrev });
          }
        } else {
          // Normal step: tail advances
          snake.body.pop();
        }
      });

      // 5. Newly dead snakes processing: Drop generous trail of apples
      if (newlyDeadSnakes.length > 0) {
        newlyDeadSnakes.forEach((d) => {
          if (d.body.length > 0) {
            createExplosion(d.body[0].x, d.body[0].y, d.color);

            // Drop 75% of dead snake's body as apples
            const dropCount = Math.floor(d.body.length * 0.75);
            for (let i = 0; i < dropCount; i++) {
              const segIdx = Math.floor((i / dropCount) * d.body.length);
              const seg = d.body[segIdx];
              if (seg && seg.x > 0 && seg.x < cols - 1 && seg.y > 0 && seg.y < rows - 1) {
                droppedApples.push({
                  id: Date.now() + Math.random() + i,
                  x: seg.x,
                  y: seg.y,
                  type: Math.random() < 0.25 ? 'golden' : 'normal',
                });
              }
            }
          }

          addKillFeed(`💥 ${d.avatar} ${d.name} (${d.deathReason || 'éliminé'})`);

          if (d.isHuman) {
            playSfx('death');
            setSpectating(true);
            setIsGameOver(true);
            isGameOverRef.current = true;
          }
        });
      }

      // 6. Respawn apples to maintain very high apple density
      let updatedApples = currentApples.filter((ap) => !eatenAppleIds.has(ap.id));
      if (droppedApples.length > 0) {
        updatedApples = [...updatedApples, ...droppedApples];
      }
      const targetAppleCount = getTargetAppleCount(cols, rows);
      if (updatedApples.length < targetAppleCount) {
        const toSpawn = targetAppleCount - updatedApples.length;
        const newSpawned = spawnApples(toSpawn, cols, rows, updatedApples, nextSnakes);
        updatedApples = [...updatedApples, ...newSpawned];
      }

      // 7. Victory / Elimination check (Last survivor wins!)
      const aliveCount = nextSnakes.filter((s) => s.isAlive).length;
      if (aliveCount <= 1) {
        setIsGameOver(true);
        isGameOverRef.current = true;
        const winner = nextSnakes.find((s) => s.isAlive);
        if (winner && winner.isHuman) {
          playSfx('win');
          addKillFeed(`👑 VICTOIRE ROYALE pour ${winner.name} !`);
        }
      }

      // Update refs synchronously
      snakesRef.current = nextSnakes;
      applesRef.current = updatedApples;

      // Throttle React DOM state updates (every ~300ms) to ensure 60+ FPS without re-render thrashing
      hudCounter++;
      if (hudCounter >= 3 || newlyDeadSnakes.length > 0 || isGameOverRef.current) {
        hudCounter = 0;
        const sorted = getSortedSnakes(nextSnakes);
        const mySnake = nextSnakes.find((s) => s.isHuman);
        const myRank = mySnake ? sorted.findIndex((s) => s.id === mySnake.id) + 1 : 1;

        setHudStats({
          aliveCount,
          totalCount: nextSnakes.length,
          myApples: mySnake ? mySnake.apples : 0,
          topScore: sorted[0]?.apples || 0,
          myAlive: mySnake ? mySnake.isAlive : false,
          myDeathReason: mySnake?.deathReason,
          myLength: mySnake ? mySnake.body.length : 0,
          myRank,
          rankedSnakes: sorted.map((s) => ({
            id: s.id,
            name: s.name,
            avatar: s.avatar,
            isHuman: s.isHuman,
            isAlive: s.isAlive,
            apples: s.apples,
            length: s.body.length,
          })),
        });
      }
    }, TICK_MS);

    return () => clock.clearInterval(gameInterval);
  }, [isGameOver, playSfx, spawnApples, getTargetAppleCount, addKillFeed, clock]);

  // CANVAS 60+ FPS RENDER LOOP WITH SUB-TICK INTERPOLATION
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const cols = gridDimsRef.current.cols;
      const rows = gridDimsRef.current.rows;
      const currentSnakes = snakesRef.current;
      const currentApples = applesRef.current;

      const isFullMap = viewMode === 'full_map';

      // High-precision sub-tick linear interpolation progress [0..1]
      const now = clock.now();
      const elapsed = now - lastTickTimeRef.current;
      const progress = Math.min(1, Math.max(0, elapsed / TICK_MS));

      // Clear full frame
      ctx.fillStyle = '#0B0F14';
      ctx.fillRect(0, 0, width, height);

      ctx.save();

      if (isFullMap) {
        // TV Grand Écran : Vue panoramique 100% de la carte
        const arenaW = cols * CELL_SIZE;
        const arenaH = rows * CELL_SIZE;
        const pad = isTvMode ? 28 : 12;
        const scale = Math.min((width - pad * 2) / arenaW, (height - pad * 2) / arenaH);
        const offsetX = (width - arenaW * scale) / 2;
        const offsetY = (height - arenaH * scale) / 2;

        ctx.translate(offsetX, offsetY);
        ctx.scale(scale, scale);
      } else {
        // Mode Joueur Téléphone : Suivi fluide continu de la tête du serpent
        const mySnake = currentSnakes.find((s) => s.isHuman);
        let targetX = (cols * CELL_SIZE) / 2;
        let targetY = (rows * CELL_SIZE) / 2;

        if (mySnake && mySnake.isAlive && mySnake.body.length > 0) {
          const curHead = mySnake.body[0];
          const prevHead = mySnake.prevBody[0] || curHead;
          targetX = (prevHead.x + (curHead.x - prevHead.x) * progress) * CELL_SIZE + CELL_SIZE / 2;
          targetY = (prevHead.y + (curHead.y - prevHead.y) * progress) * CELL_SIZE + CELL_SIZE / 2;
        } else {
          // If player died, follow leading alive snake smoothly
          const aliveLeader = currentSnakes.find((s) => s.isAlive && s.body.length > 0);
          if (aliveLeader) {
            const curHead = aliveLeader.body[0];
            const prevHead = aliveLeader.prevBody[0] || curHead;
            targetX = (prevHead.x + (curHead.x - prevHead.x) * progress) * CELL_SIZE + CELL_SIZE / 2;
            targetY = (prevHead.y + (curHead.y - prevHead.y) * progress) * CELL_SIZE + CELL_SIZE / 2;
          }
        }

        const targetCamX = targetX - width / 2;
        const targetCamY = targetY - height / 2;
        // Smooth camera lerp without discrete jumping
        cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.2;
        cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.2;

        ctx.translate(-cameraRef.current.x, -cameraRef.current.y);
      }

      // 1. Arena Floor & Subtle Grid
      ctx.fillStyle = '#111822';
      ctx.fillRect(0, 0, cols * CELL_SIZE, rows * CELL_SIZE);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= cols; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL_SIZE, 0);
        ctx.lineTo(x * CELL_SIZE, rows * CELL_SIZE);
        ctx.stroke();
      }
      for (let y = 0; y <= rows; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL_SIZE);
        ctx.lineTo(cols * CELL_SIZE, y * CELL_SIZE);
        ctx.stroke();
      }

      // Fixed Outer Boundary Wall (Clean, glowing cyan line)
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#0284C7';
      ctx.shadowBlur = 8;
      ctx.strokeRect(0, 0, cols * CELL_SIZE, rows * CELL_SIZE);
      ctx.shadowBlur = 0;

      // 2. Apples Rendering (With gentle breathing pulse)
      const applePulse = 1 + Math.sin(now / 160) * 0.08;

      currentApples.forEach((ap) => {
        const ax = ap.x * CELL_SIZE + CELL_SIZE / 2;
        const ay = ap.y * CELL_SIZE + CELL_SIZE / 2;
        const r = CELL_SIZE * 0.42 * (ap.type === 'golden' ? applePulse * 1.08 : applePulse);

        if (ap.type === 'golden') {
          ctx.save();
          ctx.beginPath();
          ctx.arc(ax, ay, r, 0, Math.PI * 2);
          ctx.fillStyle = '#F59E0B';
          ctx.shadowColor = '#FBBF24';
          ctx.shadowBlur = 10;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(ax - r * 0.3, ay - r * 0.3, r * 0.32, 0, Math.PI * 2);
          ctx.fillStyle = '#FEF3C7';
          ctx.fill();

          ctx.fillStyle = '#10B981';
          ctx.fillRect(ax - 2, ay - r * 1.25, 4, 4);
          ctx.restore();
        } else {
          ctx.save();
          ctx.beginPath();
          ctx.arc(ax, ay, r, 0, Math.PI * 2);
          ctx.fillStyle = '#EF4444';
          ctx.shadowColor = '#DC2626';
          ctx.shadowBlur = 6;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(ax - r * 0.28, ay - r * 0.28, r * 0.24, 0, Math.PI * 2);
          ctx.fillStyle = '#FCA5A5';
          ctx.fill();

          ctx.fillStyle = '#84CC16';
          ctx.fillRect(ax - 1.5, ay - r * 1.2, 3, 3);
          ctx.restore();
        }
      });

      // 3. Smooth Snake Bodies & Heads Rendering
      currentSnakes.forEach((snake) => {
        if (!snake.isAlive || snake.body.length === 0) return;

        const isMe = snake.isHuman;
        const body = snake.body;
        const prevBody = snake.prevBody;

        // Calculate all interpolated points for this frame
        const interpPoints: Point[] = [];
        for (let i = 0; i < body.length; i++) {
          const cur = body[i];
          const prev = prevBody[i] || cur;
          interpPoints.push({
            x: (prev.x + (cur.x - prev.x) * progress) * CELL_SIZE + CELL_SIZE / 2,
            y: (prev.y + (cur.y - prev.y) * progress) * CELL_SIZE + CELL_SIZE / 2,
          });
        }

        // Draw connected snake body spine for continuous fluid look
        if (interpPoints.length > 1) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(interpPoints[0].x, interpPoints[0].y);
          for (let i = 1; i < interpPoints.length; i++) {
            ctx.lineTo(interpPoints[i].x, interpPoints[i].y);
          }
          ctx.strokeStyle = snake.color;
          ctx.lineWidth = CELL_SIZE * 0.82;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
          ctx.restore();
        }

        // Draw overlapping rounded discs along body segments
        for (let i = interpPoints.length - 1; i >= 1; i--) {
          const pt = interpPoints[i];
          const t = i / interpPoints.length;
          const segmentRadius = (CELL_SIZE * 0.44) * (0.85 + (1 - t) * 0.15);

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, segmentRadius, 0, Math.PI * 2);
          ctx.fillStyle = snake.color;
          ctx.fill();
          ctx.strokeStyle = isMe ? 'rgba(253, 224, 71, 0.7)' : 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Draw Head
        const headPt = interpPoints[0];
        const headRadius = CELL_SIZE * 0.52;

        ctx.save();
        ctx.beginPath();
        ctx.arc(headPt.x, headPt.y, headRadius, 0, Math.PI * 2);
        ctx.fillStyle = isMe ? '#22C55E' : snake.headColor;
        if (isMe) {
          ctx.shadowColor = '#FBBF24';
          ctx.shadowBlur = 12;
        }
        ctx.fill();
        ctx.strokeStyle = isMe ? '#FFD700' : '#FFFFFF';
        ctx.lineWidth = isMe ? 2.6 : 1.6;
        ctx.stroke();

        // Directional Eyes & Pupils
        const eyeOffsetDist = headRadius * 0.44;
        const eyeAngle = Math.atan2(snake.dir.y, snake.dir.x);
        const eye1Angle = eyeAngle + Math.PI / 4;
        const eye2Angle = eyeAngle - Math.PI / 4;

        const e1x = headPt.x + Math.cos(eye1Angle) * eyeOffsetDist;
        const e1y = headPt.y + Math.sin(eye1Angle) * eyeOffsetDist;
        const e2x = headPt.x + Math.cos(eye2Angle) * eyeOffsetDist;
        const e2y = headPt.y + Math.sin(eye2Angle) * eyeOffsetDist;

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(e1x, e1y, 3, 0, Math.PI * 2);
        ctx.arc(e2x, e2y, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(e1x + snake.dir.x * 1, e1y + snake.dir.y * 1, 1.5, 0, Math.PI * 2);
        ctx.arc(e2x + snake.dir.x * 1, e2y + snake.dir.y * 1, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Name tag badge
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;
        const label = isMe ? `👑 MOI (${snake.apples} 🍎)` : `${snake.avatar} ${snake.name} (${snake.apples} 🍎)`;
        ctx.fillText(label, headPt.x, headPt.y - headRadius - 6);
        ctx.restore();
      });

      // 4. Particles (Explosions)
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

      // 5. Floating Score Texts
      floatingTextsRef.current.forEach((ft, idx) => {
        ft.y -= 0.8;
        ft.alpha -= 0.025;
        if (ft.alpha <= 0) {
          floatingTextsRef.current.splice(idx, 1);
          return;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 5;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });

      ctx.restore();

      // 6. Radar Minimap (Player mode only)
      if (!isFullMap) {
        const mapW = 104;
        const mapH = 74;
        const mapX = width - mapW - 12;
        const mapY = 12;

        ctx.save();
        ctx.fillStyle = 'rgba(10, 15, 22, 0.88)';
        ctx.fillRect(mapX, mapY, mapW, mapH);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mapX, mapY, mapW, mapH);

        const rScaleX = mapW / cols;
        const rScaleY = mapH / rows;

        // Minimap apples
        ctx.fillStyle = '#EF4444';
        currentApples.forEach((ap) => {
          ctx.fillRect(mapX + ap.x * rScaleX, mapY + ap.y * rScaleY, 1.5, 1.5);
        });

        // Minimap snakes
        currentSnakes.forEach((s) => {
          if (!s.isAlive || s.body.length === 0) return;
          const h = s.body[0];
          const sx = mapX + h.x * rScaleX;
          const sy = mapY + h.y * rScaleY;

          if (s.isHuman) {
            ctx.beginPath();
            ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
            ctx.fillStyle = '#22C55E';
            ctx.shadowColor = '#FBBF24';
            ctx.shadowBlur = 6;
            ctx.fill();
          } else {
            ctx.fillStyle = s.color;
            ctx.fillRect(sx - 1.5, sy - 1.5, 3, 3);
          }
        });

        ctx.font = 'bold 9px system-ui';
        ctx.fillStyle = '#94A3B8';
        ctx.textAlign = 'left';
        ctx.fillText('RADAR', mapX + 4, mapY + mapH - 4);
        ctx.restore();
      }

      animId = clock.requestAnimationFrame(render);
    };

    animId = clock.requestAnimationFrame(render);
    return () => clock.cancelAnimationFrame(animId);
  }, [isTvMode, viewMode, clock]);

  const handleFinishMatch = () => {
    // 1er survivant = 10000 + pommes, sinon score = pommes récoltées
    const rank = hudStats.myRank;
    const apples = hudStats.myApples;
    let finalScore = apples;
    if (rank === 1) {
      finalScore = 10000 + apples;
    } else {
      finalScore = apples;
    }

    onFinish(finalScore);
  };

  return (
    <div className={`w-full flex flex-col items-center select-none text-white ${isTvMode ? 'h-full justify-between' : 'h-full flex-1 min-h-0 justify-between'}`}>
      {/* Top Status Bar: Alive Count & Apple Score (NO timer!) */}
      <div className={`w-full ${isTvMode ? 'max-w-none' : 'max-w-4xl'} px-3 py-1.5 rounded-2xl bg-black/80 border border-white/15 flex items-center justify-between gap-2 mb-2 text-xs font-black shadow-lg shrink-0`}>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-900/60 border border-emerald-500 text-emerald-300">
            🐍 {hudStats.aliveCount}/{hudStats.totalCount} Vivants
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-purple-950/60 border border-purple-500/60 text-purple-300 font-bold">
            👑 Dernier Survivant Gagne
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center gap-1.5 text-sm">
            <span>🍎</span>
            <span className="font-mono font-black">{isTvMode ? hudStats.topScore : hudStats.myApples}</span>
            <span className="text-[10px] text-gray-300 font-normal">
              {isTvMode ? 'meilleur score' : 'pommes'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Canvas Viewport */}
      <div
        className={`relative w-full ${
          isTvMode
            ? 'flex-1 min-h-[460px] sm:min-h-[580px] rounded-3xl'
            : 'flex-1 min-h-0 rounded-2xl'
        } overflow-hidden border border-white/15 shadow-2xl bg-black`}
      >
        <canvas
          ref={canvasRef}
          width={isTvMode ? 1120 : 760}
          height={isTvMode ? 640 : 480}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-full h-full object-cover block cursor-crosshair touch-none"
        />

        {/* Live Mini Leaderboard Overlay (Top Left) */}
        <div className="absolute top-2.5 left-2.5 p-2 rounded-xl bg-black/80 border border-white/15 text-[10px] space-y-1 pointer-events-none max-w-[190px] backdrop-blur-xs">
          <div className="text-[9px] font-black uppercase text-amber-300 tracking-wider border-b border-white/10 pb-0.5 mb-1 flex items-center justify-between">
            <span>Classement 🍎</span>
            <span className="text-[8px] text-gray-400">Pommes</span>
          </div>
          {hudStats.rankedSnakes.slice(0, 5).map((s, idx) => (
            <div
              key={s.id}
              className={`flex items-center justify-between gap-1.5 font-bold ${
                s.isHuman ? 'text-amber-300' : 'text-gray-300'
              }`}
            >
              <div className="flex items-center gap-1 truncate">
                <span>{idx === 0 ? (s.isAlive && hudStats.aliveCount === 1 ? '👑' : '🥇') : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`}</span>
                <span className="truncate">{s.name}</span>
                {!s.isAlive && <span className="text-red-400">💀</span>}
              </div>
              <div className="flex items-center gap-1 shrink-0 font-mono font-black">
                <span>{s.apples} 🍎</span>
              </div>
            </div>
          ))}
        </div>

        {/* Kill Feed (Bottom Left) */}
        {killFeed.length > 0 && (
          <div className="absolute bottom-3 left-3 flex flex-col gap-1 pointer-events-none">
            {killFeed.map((kf) => (
              <div
                key={kf.id}
                className="px-2 py-0.5 rounded-lg bg-black/80 border border-white/10 text-[10px] font-bold text-gray-200 animate-fade-in"
              >
                {kf.text}
              </div>
            ))}
          </div>
        )}

        {/* Spectating overlay if player died but battle continues (Phone only) */}
        {!isTvMode && spectating && !isGameOver && (
          <div className="absolute top-3 right-3 px-3 py-1 rounded-xl bg-black/80 border border-red-500/60 text-xs font-black text-red-400 flex items-center gap-1.5 backdrop-blur-xs">
            <span>💀 Éliminé ! Mode Spectateur</span>
            <button
              type="button"
              onClick={handleFinishMatch}
              className="ml-2 px-2 py-0.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-black uppercase active:scale-95 cursor-pointer"
            >
              Terminer ({hudStats.myApples} 🍎)
            </button>
          </div>
        )}

        {/* Game Over Screen (Phone only) */}
        {!isTvMode && isGameOver && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fade-in z-20">
            <div className="text-4xl mb-2">
              {hudStats.myRank === 1 ? '👑' : hudStats.myRank === 2 ? '🥈' : hudStats.myRank === 3 ? '🥉' : '💀'}
            </div>
            <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-1">
              {hudStats.myRank === 1 ? 'Victoire Royale !' : 'Match Terminé !'}
            </h3>
            <p className="text-sm text-gray-300 mb-4">
              {hudStats.myRank === 1
                ? 'Vous êtes le dernier survivant dans l\'arène !'
                : `Vous avez été éliminé avec ${hudStats.myApples} pommes récoltées.`}
            </p>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/20 mb-5 w-full max-w-xs">
              <div className="text-xs uppercase font-extrabold text-gray-400 mb-1">
                Classement Final
              </div>
              <div className="text-3xl font-black text-amber-400 flex items-center justify-center gap-2 mb-1">
                <span>
                  {hudStats.myRank === 1
                    ? '🥇 1er'
                    : hudStats.myRank === 2
                    ? '🥈 2e'
                    : hudStats.myRank === 3
                    ? '🥉 3e'
                    : `${hudStats.myRank}e`}
                </span>
                <span className="text-sm font-bold text-gray-400">/ {hudStats.totalCount}</span>
              </div>
              <div className="text-xs text-emerald-400 font-bold mt-1">
                🍎 {hudStats.myApples} pommes récoltées
              </div>
              <div className="text-[11px] text-gray-400 font-medium mt-0.5">
                {hudStats.myRank === 1
                  ? '👑 1re place pour le dernier survivant'
                  : 'Classement selon les pommes ramassées'}
              </div>
            </div>

            <button
              type="button"
              onClick={handleFinishMatch}
              className="w-full max-w-xs py-3.5 rounded-2xl bg-linear-to-r from-[#4E875F] to-[#B85D19] border border-white/20 text-white font-black uppercase text-sm tracking-wider shadow-xl active:scale-95 cursor-pointer"
            >
              {hudStats.myRank === 1
                ? 'Valider ma Victoire (1er 👑)'
                : `Valider mon score (${hudStats.myApples} 🍎 • ${hudStats.myRank}e)`}
            </button>
          </div>
        )}
      </div>

      {/* Tactile / Mobile On-Screen Directional D-Pad (Phone only) */}
      {!isTvMode && (
        <div className="w-full max-w-4xl mt-2 flex items-center justify-between px-2 shrink-0">
          <div className="text-[11px] font-bold text-gray-400 hidden sm:block">
            🎮 Clavier : <span className="text-white font-black">Flèches</span> ou{' '}
            <span className="text-white font-black">ZQSD / WASD</span>
          </div>

          <div className="w-full sm:w-auto flex flex-col items-center gap-1 mx-auto sm:mx-0">
            <button
              type="button"
              onClick={() => handleSetDirection(0, -1)}
              className="w-14 h-11 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/25 flex items-center justify-center text-xl font-black text-white active:scale-90 shadow-md transition-transform cursor-pointer"
            >
              ▲
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSetDirection(-1, 0)}
                className="w-14 h-11 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/25 flex items-center justify-center text-xl font-black text-white active:scale-90 shadow-md transition-transform cursor-pointer"
              >
                ◄
              </button>
              <button
                type="button"
                onClick={() => handleSetDirection(0, 1)}
                className="w-14 h-11 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/25 flex items-center justify-center text-xl font-black text-white active:scale-90 shadow-md transition-transform cursor-pointer"
              >
                ▼
              </button>
              <button
                type="button"
                onClick={() => handleSetDirection(1, 0)}
                className="w-14 h-11 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/25 flex items-center justify-center text-xl font-black text-white active:scale-90 shadow-md transition-transform cursor-pointer"
              >
                ►
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
