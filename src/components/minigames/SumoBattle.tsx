import { MiniGameCountdown } from './MiniGameStage';
import React, { useEffect, useRef, useState } from 'react';
import { Player } from '../../types/game';

interface SumoBattleProps {
  players: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

interface Sumo {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  lives: number;
  alive: boolean;
  invuln: number;
  respawn: number;
  kills: number;
  lastHitBy: string | null;
  chargeTime: number;
  onFire: boolean;
  isMe: boolean;
  isBot: boolean;
  aiTimer: number;
  aiDrive: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const ARENA = 1200;
const CX = ARENA / 2;
const CY = ARENA / 2;
const RING_MIN = 260;
const RING_MAX = 520;
const WARN_TIME = 3.5;
const SHRINK_SPEED = 100;
const SUMO_R = 44;
const TURN_SPEED = 2.8;
const ACCEL = 1600;
const MAX_SPEED = 540;
const DAMP = 2.4;
const RESTITUTION = 0.8;
const PUSH_BONUS = 1.4;
const FIRE_TIME = 0.8;
const FIRE_PUSH = 2.5;
const FIRE_SPEED = 1.3;
const LIVES = 3;
const RESPAWN_DELAY = 1.2;
const INVULN_TIME = 1.6;
const PLACE_PTS = [100, 60, 35, 15, 5, 0, 0, 0];
const KILL_PTS = 25;

const PALETTE = [
  '#4ade80', '#ef4444', '#3b82f6', '#f59e0b',
  '#a855f7', '#ec4899', '#14b8a6', '#f97316',
];

export const SumoBattleGame: React.FC<SumoBattleProps> = ({
  players,
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [countdown, setCountdown] = useState<number>(3);
  const [toast, setToast] = useState<{ text: string; color: string } | null>(null);
  const [isPressing, setIsPressing] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hudSumos, setHudSumos] = useState<{ id: string; name: string; color: string; lives: number; isMe: boolean; onFire: boolean }[]>([]);

  const gameRef = useRef<{
    state: 'countdown' | 'playing' | 'ended';
    countdownTimer: number;
    ring: { r: number; target: number; warn: number; danger: number };
    sumos: Map<string, Sumo>;
    particles: Particle[];
    eliminationOrder: string[];
    pressing: boolean;
    hasReported: boolean;
  }>({
    state: 'countdown',
    countdownTimer: 3,
    ring: { r: RING_MAX, target: RING_MAX, warn: 0, danger: 0 },
    sumos: new Map(),
    particles: [],
    eliminationOrder: [],
    pressing: false,
    hasReported: false,
  });

  const showToast = (text: string, color = '#ffd166') => {
    setToast({ text, color });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 1200);
  };

  useEffect(() => {
    const participantPlayers = players.length > 0 ? players : [
      { id: myPlayerId || 'p1', name: 'Toi', color: '#4ade80', isBot: false },
      { id: 'bot_1', name: 'Kuma', color: '#ef4444', isBot: true },
      { id: 'bot_2', name: 'Ryu', color: '#3b82f6', isBot: true },
      { id: 'bot_3', name: 'Tora', color: '#f59e0b', isBot: true },
    ];

    const targetSumoCount = Math.max(2, Math.min(8, participantPlayers.length));
    const startR = Math.round(RING_MIN + ((targetSumoCount - 2) / 6) * (RING_MAX - RING_MIN));

    const g = gameRef.current;
    g.ring.r = startR;
    g.ring.target = startR;
    g.ring.warn = 0;
    g.ring.danger = 0;
    g.sumos.clear();
    g.particles = [];
    g.eliminationOrder = [];
    g.hasReported = false;
    g.state = 'countdown';
    g.countdownTimer = 3;

    participantPlayers.forEach((p, idx) => {
      const a = (idx / targetSumoCount) * Math.PI * 2 - Math.PI / 2;
      const spawnDist = startR * 0.55;
      const sx = CX + Math.cos(a) * spawnDist;
      const sy = CY + Math.sin(a) * spawnDist;
      const toC = Math.atan2(CY - sy, CX - sx);
      const isMe = p.id === myPlayerId;

      const sumo: Sumo = {
        id: p.id,
        name: p.name,
        color: p.color || PALETTE[idx % PALETTE.length],
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        angle: toC,
        spin: idx % 2 === 0 ? 1 : -1,
        lives: LIVES,
        alive: true,
        invuln: INVULN_TIME,
        respawn: 0,
        kills: 0,
        lastHitBy: null,
        chargeTime: 0,
        onFire: false,
        isMe,
        isBot: Boolean(p.isBot || (!isMe && !isTvMode)),
        aiTimer: Math.random() * 0.5,
        aiDrive: false,
      };

      g.sumos.set(p.id, sumo);
    });

    const updateHud = () => {
      setHudSumos(
        Array.from(g.sumos.values()).map((s) => ({
          id: s.id,
          name: s.name,
          color: s.color,
          lives: s.lives,
          isMe: s.isMe,
          onFire: s.onFire,
        }))
      );
    };
    updateHud();

    // Canvas animation loop
    let animId: number;
    let lastTime = performance.now();

    const spawnImpact = (x: number, y: number, color: string, count = 16) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 260;
        g.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
          size: 3 + Math.random() * 5,
        });
      }
    };

    const respawnSumo = (s: Sumo) => {
      const idx = Array.from(g.sumos.keys()).indexOf(s.id);
      const a = (idx / g.sumos.size) * Math.PI * 2 - Math.PI / 2;
      const rr = Math.min(g.ring.r, g.ring.target) * 0.5;
      s.x = CX + Math.cos(a) * rr;
      s.y = CY + Math.sin(a) * rr;
      s.vx = 0;
      s.vy = 0;
      s.angle = Math.atan2(CY - s.y, CX - s.x);
      s.alive = true;
      s.invuln = INVULN_TIME;
      s.chargeTime = 0;
      s.onFire = false;
      spawnImpact(s.x, s.y, s.color, 24);
    };

    const fallOut = (s: Sumo) => {
      s.lives -= 1;
      s.alive = false;
      s.respawn = RESPAWN_DELAY;
      s.onFire = false;
      s.chargeTime = 0;
      spawnImpact(s.x, s.y, '#f87171', 32);

      if (s.lastHitBy && s.lastHitBy !== s.id) {
        const killer = g.sumos.get(s.lastHitBy);
        if (killer) {
          killer.kills += 1;
          if (killer.isMe) showToast(`💥 ÉLIMINATION ! (+${KILL_PTS} pts)`, '#4ade80');
        }
      }

      if (s.lives <= 0) {
        g.eliminationOrder.push(s.id);
        if (s.isMe) showToast('💀 ÉLIMINÉ !', '#ef4444');
      } else {
        if (s.isMe) showToast(`⚠️ CHUTE ! Reste ${s.lives} ❤️`, '#f59e0b');
      }

      updateHud();
    };

    const countRemaining = () => {
      let count = 0;
      g.sumos.forEach((s) => {
        if (s.lives > 0) count++;
      });
      return count;
    };

    const updateRing = (dt: number) => {
      const remaining = countRemaining();
      const desired = Math.round(RING_MIN + ((Math.max(2, Math.min(8, remaining)) - 2) / 6) * (RING_MAX - RING_MIN));

      if (desired < g.ring.target - 1) {
        g.ring.target = desired;
        g.ring.danger = g.ring.r;
        g.ring.warn = WARN_TIME;
      }

      if (g.ring.warn > 0) {
        g.ring.warn -= dt;
      } else if (g.ring.r > g.ring.target) {
        g.ring.r = Math.max(g.ring.target, g.ring.r - SHRINK_SPEED * dt);
        if (g.ring.r <= g.ring.target + 1) g.ring.danger = 0;
      }
    };

    const updateBot = (bot: Sumo, dt: number) => {
      bot.aiTimer -= dt;
      if (bot.aiTimer <= 0) {
        bot.aiTimer = 0.25 + Math.random() * 0.35;
        let nearest: Sumo | null = null;
        let nd = Infinity;
        g.sumos.forEach((other) => {
          if (other.id !== bot.id && other.alive) {
            const d = Math.hypot(other.x - bot.x, other.y - bot.y);
            if (d < nd) {
              nd = d;
              nearest = other;
            }
          }
        });

        const distFromCenter = Math.hypot(bot.x - CX, bot.y - CY);
        if (distFromCenter > g.ring.r * 0.75) {
          const toCenter = Math.atan2(CY - bot.y, CX - bot.x);
          const diff = Math.atan2(Math.sin(toCenter - bot.angle), Math.cos(toCenter - bot.angle));
          bot.aiDrive = Math.abs(diff) < 0.8;
          bot.spin = diff > 0 ? 1 : -1;
        } else if (nearest) {
          const target = nearest as Sumo;
          const toTarget = Math.atan2(target.y - bot.y, target.x - bot.x);
          const diff = Math.atan2(Math.sin(toTarget - bot.angle), Math.cos(toTarget - bot.angle));
          bot.aiDrive = Math.abs(diff) < 0.55;
          bot.spin = diff > 0 ? 1 : -1;
        } else {
          bot.aiDrive = Math.random() < 0.6;
        }
      }

      driveSumo(bot, bot.aiDrive, dt);
    };

    const driveSumo = (s: Sumo, accelerating: boolean, dt: number) => {
      if (accelerating) {
        s.vx += Math.cos(s.angle) * ACCEL * dt;
        s.vy += Math.sin(s.angle) * ACCEL * dt;
        const cap = MAX_SPEED * (s.onFire ? FIRE_SPEED : 1);
        const sp = Math.hypot(s.vx, s.vy);
        if (sp > cap) {
          s.vx = (s.vx / sp) * cap;
          s.vy = (s.vy / sp) * cap;
        }
        s.chargeTime += dt;

        // Étincelles qui s'intensifient pendant la charge
        if (!s.onFire && s.chargeTime > 0.25 && Math.random() < 0.45) {
          spawnImpact(s.x, s.y, '#f97316', 2);
        }

        const wasFire = s.onFire;
        if (s.chargeTime >= FIRE_TIME) {
          s.onFire = true;
          // Particules de feu derrière le sumo embrasé
          if (Math.random() < 0.5) {
            spawnImpact(s.x, s.y, '#f97316', 3);
          }
          if (!wasFire && s.isMe) {
            showToast('🔥 EN FEU ! SUPER POUSSÉE !', '#f97316');
            spawnImpact(s.x, s.y, '#f97316', 24);
            if (navigator.vibrate) navigator.vibrate([40, 50, 60]);
          }
        }
      } else {
        s.angle += s.spin * TURN_SPEED * dt;
        s.chargeTime = 0;
        s.onFire = false;
      }

      const friction = Math.exp(-DAMP * dt);
      s.vx *= friction;
      s.vy *= friction;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    };

    const resolveCollisions = () => {
      const activeList = Array.from(g.sumos.values()).filter((s) => s.alive);
      for (let i = 0; i < activeList.length; i++) {
        for (let j = i + 1; j < activeList.length; j++) {
          const a = activeList[i];
          const b = activeList[j];
          let dx = a.x - b.x;
          let dy = a.y - b.y;
          let d = Math.hypot(dx, dy);
          const minD = SUMO_R * 2;
          if (d >= minD || d === 0) continue;

          const nx = dx / d;
          const ny = dy / d;
          const pen = minD - d;

          // Séparation
          a.x += nx * pen * 0.5;
          a.y += ny * pen * 0.5;
          b.x -= nx * pen * 0.5;
          b.y -= ny * pen * 0.5;

          const rvn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (rvn < 0) {
            const boostA = a.onFire ? FIRE_PUSH : (a.chargeTime > 0.4 ? PUSH_BONUS : 1);
            const boostB = b.onFire ? FIRE_PUSH : (b.chargeTime > 0.4 ? PUSH_BONUS : 1);
            const impulse = -(1 + RESTITUTION) * rvn * 0.5;

            a.vx += nx * impulse * boostB;
            a.vy += ny * impulse * boostB;
            b.vx -= nx * impulse * boostA;
            b.vy -= ny * impulse * boostA;

            a.lastHitBy = b.id;
            b.lastHitBy = a.id;

            spawnImpact((a.x + b.x) / 2, (a.y + b.y) / 2, a.onFire || b.onFire ? '#f97316' : '#ffd166', 10);
          }
        }
      }
    };

    const checkEnd = () => {
      const aliveList = Array.from(g.sumos.values()).filter((s) => s.lives > 0);
      if (aliveList.length <= 1 && g.state === 'playing') {
        g.state = 'ended';
        setIsGameOver(true);
        if (aliveList.length === 1 && !g.eliminationOrder.includes(aliveList[0].id)) {
          g.eliminationOrder.push(aliveList[0].id);
        }

        if (!g.hasReported) {
          g.hasReported = true;
          // Ordre d'élimination inversé : dernier éliminé = 1er
          const finalRanking = [...g.eliminationOrder].reverse();
          const myRank = finalRanking.indexOf(myPlayerId);
          const placementPts = PLACE_PTS[Math.max(0, myRank)] ?? 0;
          const me = g.sumos.get(myPlayerId);
          const killPts = (me?.kills ?? 0) * KILL_PTS;
          const totalScore = placementPts + killPts;

          setTimeout(() => {
            onFinish(Math.max(10, totalScore));
          }, 2400);
        }
      }
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      // Fond de l'arène
      ctx.fillStyle = '#0e0a14';
      ctx.fillRect(0, 0, w, h);

      // Calcul échelle et centrage
      const fitDim = g.ring.r * 2 + 180;
      const scale = Math.min(w / fitDim, h / fitDim);
      const ox = w / 2 - CX * scale;
      const oy = h / 2 - CY * scale;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      // Zone de danger (si ring rétrécit)
      if (g.ring.warn > 0 && g.ring.danger > g.ring.target) {
        const pulse = Math.abs(Math.sin(performance.now() * 0.008));
        ctx.beginPath();
        ctx.arc(CX, CY, g.ring.danger, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + pulse * 0.25})`;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + pulse * 0.5})`;
        ctx.stroke();
      }

      // Ring principal (Dohyo circulaire de Sumo)
      ctx.beginPath();
      ctx.arc(CX, CY, g.ring.r, 0, Math.PI * 2);
      ctx.fillStyle = '#1e1428';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#f472b6';
      ctx.shadowColor = '#db2777';
      ctx.shadowBlur = 18;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Cercles concentriques décoratifs du ring
      ctx.beginPath();
      ctx.arc(CX, CY, g.ring.r * 0.65, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.2)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(CX, CY, 40, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
      ctx.fill();

      // Particules
      g.particles.forEach((p) => {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1.0;

      // Sumos
      g.sumos.forEach((s) => {
        if (!s.alive) return;

        ctx.save();
        ctx.translate(s.x, s.y);

        // Halo de feu si onFire
        if (s.onFire) {
          const flameSize = SUMO_R + 14 + Math.sin(performance.now() * 0.02) * 5;
          ctx.beginPath();
          ctx.arc(0, 0, flameSize, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(249, 115, 22, 0.4)';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 24;
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Bouclier d'invulnérabilité
        if (s.invuln > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, SUMO_R + 8, 0, Math.PI * 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.8)';
          ctx.shadowColor = '#60a5fa';
          ctx.shadowBlur = 10;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        // Corps du Sumo
        ctx.rotate(s.angle);
        ctx.beginPath();
        ctx.arc(0, 0, SUMO_R, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = s.isMe ? '#ffffff' : '#000000';
        ctx.stroke();

        // Mains / épaules de poussée orientées vers l'avant
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(SUMO_R * 0.65, -SUMO_R * 0.55, 12, 0, Math.PI * 2);
        ctx.arc(SUMO_R * 0.65, SUMO_R * 0.55, 12, 0, Math.PI * 2);
        ctx.fill();

        // Ceinture Mawashi
        ctx.fillStyle = '#111827';
        ctx.fillRect(-SUMO_R * 0.35, -SUMO_R * 0.85, SUMO_R * 0.7, SUMO_R * 1.7);

        // Flèche de direction
        ctx.beginPath();
        ctx.moveTo(SUMO_R * 0.4, 0);
        ctx.lineTo(SUMO_R * 0.9, 0);
        ctx.lineTo(SUMO_R * 0.75, -8);
        ctx.moveTo(SUMO_R * 0.9, 0);
        ctx.lineTo(SUMO_R * 0.75, 8);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        ctx.restore();

        // Nom au-dessus du sumo
        ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = s.isMe ? '#ffd166' : '#ffffff';
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;
        ctx.fillText(s.name, s.x, s.y - SUMO_R - 12);
        ctx.shadowBlur = 0;

        // Vies ❤️
        const hearts = '❤️'.repeat(Math.max(0, s.lives));
        ctx.font = '12px sans-serif';
        ctx.fillText(hearts, s.x, s.y - SUMO_R - 30);
      });

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;

      if (g.state === 'countdown') {
        g.countdownTimer -= dt;
        const countInt = Math.ceil(g.countdownTimer);
        setCountdown(countInt);
        if (g.countdownTimer <= 0) {
          g.state = 'playing';
          showToast('COMBATTEZ ! 🤼', '#f472b6');
        }
      }

      if (g.state === 'playing') {
        updateRing(dt);

        g.sumos.forEach((s) => {
          if (!s.alive) {
            if (s.lives > 0) {
              s.respawn -= dt;
              if (s.respawn <= 0) respawnSumo(s);
            }
            return;
          }

          if (s.invuln > 0) s.invuln -= dt;

          if (s.isMe) {
            driveSumo(s, g.pressing, dt);
          } else {
            updateBot(s, dt);
          }

          // Vérifier chute hors ring
          const dist = Math.hypot(s.x - CX, s.y - CY);
          if (dist > g.ring.r && s.invuln <= 0) {
            fallOut(s);
          }
        });

        resolveCollisions();

        // Particules
        for (let i = g.particles.length - 1; i >= 0; i--) {
          const p = g.particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.92;
          p.vy *= 0.92;
          p.life -= dt;
          if (p.life <= 0) g.particles.splice(i, 1);
        }

        checkEnd();
      }

      render();
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        gameRef.current.pressing = true;
        setIsPressing(true);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        gameRef.current.pressing = false;
        setIsPressing(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [players, myPlayerId, isTvMode]);

  const handlePointerDown = () => {
    gameRef.current.pressing = true;
    setIsPressing(true);
  };

  const handlePointerUp = () => {
    gameRef.current.pressing = false;
    setIsPressing(false);
  };

  return (
    <div
      className="relative w-full h-full select-none overflow-hidden touch-none bg-[#0e0a14]"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* HUD des sumos */}
      <div className="absolute top-3 left-0 right-0 flex justify-center gap-2 flex-wrap px-4 pointer-events-none z-10">
        {hudSumos.map((s) => (
          <div
            key={s.id}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border ${
              s.lives <= 0
                ? 'opacity-30 bg-black/40 border-gray-600'
                : s.isMe
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-black/50 border-white/20 text-white'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="truncate max-w-[80px]">{s.name}</span>
            <span className="text-red-400 font-normal">
              {'❤️'.repeat(Math.max(0, s.lives))}
            </span>
            {s.onFire && <span className="animate-bounce">🔥</span>}
          </div>
        ))}
      </div>

      {/* Compte à rebours initial */}
      {countdown > 0 && (
        <MiniGameCountdown value={countdown} hint="Repérez votre sumo. Maintenez pour avancer, relâchez pour tourner." />
      )}

      {/* Toast message */}
      {toast && (
        <div
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 px-6 py-3 rounded-2xl bg-black/85 border border-white/20 text-2xl md:text-4xl font-black z-30 pointer-events-none animate-bounce"
          style={{ color: toast.color }}
        >
          {toast.text}
        </div>
      )}

      {/* Bouton de contrôle tactile (sans texte, avec jauge de charge circulaire vers l'embrasement) */}
      {!isTvMode && (
        <div
          className={`absolute bottom-6 left-1/2 transform -translate-x-1/2 w-20 h-20 rounded-full border-2 transition-all duration-150 pointer-events-none z-10 flex items-center justify-center backdrop-blur-md ${
            isPressing
              ? 'scale-95 border-orange-500/80 bg-orange-950/40 shadow-[0_0_28px_rgba(249,115,22,0.7)]'
              : 'scale-100 border-white/20 bg-black/75 shadow-[0_8px_24px_rgba(0,0,0,0.8)]'
          }`}
        >
          {/* Cercle SVG de progression de charge vers l'embrasement 🔥 */}
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={isPressing ? 'rgba(249, 115, 22, 0.25)' : 'rgba(255, 255, 255, 0.08)'}
              strokeWidth="4"
            />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="#f97316"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="214"
              strokeDashoffset={isPressing ? '0' : '214'}
              style={{
                transition: isPressing
                  ? `stroke-dashoffset ${FIRE_TIME}s linear`
                  : 'stroke-dashoffset 0.15s ease-out',
              }}
            />
          </svg>

          {/* Cœur tactile intérieur du bouton */}
          <div
            className={`w-11 h-11 rounded-full border-2 transition-all duration-150 ${
              isPressing
                ? 'border-orange-400 bg-linear-to-tr from-amber-600 to-orange-500 shadow-[0_0_16px_#f97316]'
                : 'border-white/25 bg-white/10'
            }`}
          />
        </div>
      )}

      {/* Écran fin de combat */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-40 text-white p-6 animate-fade-in">
          <div className="text-5xl md:text-6xl mb-3">🤼</div>
          <h2 className="text-3xl md:text-4xl font-black text-amber-400 mb-2">
            FIN DU COMBAT !
          </h2>
          <p className="text-gray-300 text-sm max-w-sm text-center mb-4">
            Le ring a désigné son champion. Calcul du score en cours...
          </p>
        </div>
      )}
    </div>
  );
};
