import { MiniGameCountdown } from './MiniGameStage';
import React, { useEffect, useRef, useState } from 'react';
import { Player } from '../../types/game';

interface TankBattleProps {
  players: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

interface Tank {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  spin: number;
  lives: number;
  alive: boolean;
  invuln: number;
  respawn: number;
  kills: number;
  fireCd: number;
  isMe: boolean;
  isBot: boolean;
  aiTimer: number;
  aiDrive: boolean;
  aiFireTimer: number;
  outOfZoneTimer: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  ownerId: string;
  color: string;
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

const ARENA_W = 2200;
const ARENA_H = 1400;
const TANK_R = 24;
const TURN_SPEED = 2.4;
const MOVE_SPEED = 280;
const BULLET_SPEED = 660;
const BULLET_R = 6;
const BULLET_LIFE = 1.8;
const FIRE_COOLDOWN = 0.2;
const TAP_MAX = 0.18;
const LIVES = 3;
const RESPAWN_DELAY = 1.4;
const INVULN_TIME = 1.8;
const PLACE_PTS = [100, 60, 35, 15, 5, 0, 0, 0];
const KILL_PTS = 25;

const WALLS = [
  { x: 900, y: 240, w: 400, h: 70 },
  { x: 900, y: 1090, w: 400, h: 70 },
  { x: 240, y: 600, w: 70, h: 200 },
  { x: 1890, y: 600, w: 70, h: 200 },
  { x: 1030, y: 630, w: 140, h: 140 },
  { x: 520, y: 300, w: 80, h: 80 },
  { x: 1600, y: 1020, w: 80, h: 80 },
  { x: 520, y: 1020, w: 80, h: 80 },
  { x: 1600, y: 300, w: 80, h: 80 },
];

const SPAWNS = [
  { x: 180, y: 180 }, { x: 2020, y: 1220 }, { x: 2020, y: 180 }, { x: 180, y: 1220 },
  { x: 1100, y: 160 }, { x: 1100, y: 1240 }, { x: 180, y: 700 }, { x: 2020, y: 700 },
];

const PALETTE = [
  '#f59e0b', '#ef4444', '#3b82f6', '#4ade80',
  '#a855f7', '#ec4899', '#14b8a6', '#f97316',
];

export const TankBattleGame: React.FC<TankBattleProps> = ({
  players,
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [countdown, setCountdown] = useState<number>(3);
  const [toast, setToast] = useState<{ text: string; color: string } | null>(null);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hudTanks, setHudTanks] = useState<{ id: string; name: string; color: string; lives: number; isMe: boolean }[]>([]);
  const [zoneWarningSec, setZoneWarningSec] = useState<number>(0);
  const [myOutOfZoneTimer, setMyOutOfZoneTimer] = useState<number | null>(null);

  const gameRef = useRef<{
    state: 'countdown' | 'playing' | 'ended';
    countdownTimer: number;
    tanks: Map<string, Tank>;
    bullets: Bullet[];
    particles: Particle[];
    safeZone: { x: number; y: number; w: number; h: number };
    safeTarget: { x: number; y: number; w: number; h: number };
    zoneWarn: number;
    matchTime: number;
    eliminationOrder: string[];
    pressStartTime: number;
    isPressing: boolean;
    hasReported: boolean;
  }>({
    state: 'countdown',
    countdownTimer: 3,
    tanks: new Map(),
    bullets: [],
    particles: [],
    safeZone: { x: 60, y: 60, w: ARENA_W - 120, h: ARENA_H - 120 },
    safeTarget: { x: 60, y: 60, w: ARENA_W - 120, h: ARENA_H - 120 },
    zoneWarn: 0,
    matchTime: 0,
    eliminationOrder: [],
    pressStartTime: 0,
    isPressing: false,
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
      { id: myPlayerId || 'p1', name: 'Toi', color: '#f59e0b', isBot: false },
      { id: 'bot_1', name: 'Panzer', color: '#ef4444', isBot: true },
      { id: 'bot_2', name: 'Tiger', color: '#3b82f6', isBot: true },
      { id: 'bot_3', name: 'Sherman', color: '#4ade80', isBot: true },
    ];

    const g = gameRef.current;
    g.tanks.clear();
    g.bullets = [];
    g.particles = [];
    g.eliminationOrder = [];
    g.hasReported = false;
    g.state = 'countdown';
    g.countdownTimer = 3;
    g.matchTime = 0;
    g.zoneWarn = 0;
    g.safeZone = { x: 60, y: 60, w: ARENA_W - 120, h: ARENA_H - 120 };
    g.safeTarget = { x: 60, y: 60, w: ARENA_W - 120, h: ARENA_H - 120 };

    participantPlayers.forEach((p, idx) => {
      const sp = SPAWNS[idx % SPAWNS.length];
      const isMe = p.id === myPlayerId;
      const tank: Tank = {
        id: p.id,
        name: p.name,
        color: p.color || PALETTE[idx % PALETTE.length],
        x: sp.x,
        y: sp.y,
        angle: Math.random() * Math.PI * 2,
        spin: idx % 2 === 0 ? 1 : -1,
        lives: LIVES,
        alive: true,
        invuln: INVULN_TIME,
        respawn: 0,
        kills: 0,
        fireCd: 0,
        isMe,
        isBot: Boolean(p.isBot || (!isMe && !isTvMode)),
        aiTimer: Math.random() * 0.5,
        aiDrive: false,
        aiFireTimer: 0.5 + Math.random() * 0.8,
        outOfZoneTimer: 3.5,
      };
      g.tanks.set(p.id, tank);
    });

    const updateHud = () => {
      setHudTanks(
        Array.from(g.tanks.values()).map((t) => ({
          id: t.id,
          name: t.name,
          color: t.color,
          lives: t.lives,
          isMe: t.isMe,
        }))
      );
    };
    updateHud();

    let animId: number;
    let lastTime = performance.now();

    const spawnExplosion = (x: number, y: number, color: string, count = 20) => {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 280;
        g.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.4 + Math.random() * 0.4,
          maxLife: 0.8,
          color,
          size: 3 + Math.random() * 6,
        });
      }
    };

    const fireBullet = (t: Tank) => {
      if (!t.alive || t.fireCd > 0) return;
      t.fireCd = FIRE_COOLDOWN;
      t.spin = -t.spin;

      const bx = t.x + Math.cos(t.angle) * (TANK_R + 8);
      const by = t.y + Math.sin(t.angle) * (TANK_R + 8);
      g.bullets.push({
        x: bx,
        y: by,
        vx: Math.cos(t.angle) * BULLET_SPEED,
        vy: Math.sin(t.angle) * BULLET_SPEED,
        life: BULLET_LIFE,
        ownerId: t.id,
        color: t.color,
      });

      spawnExplosion(bx, by, '#fde047', 8);
    };

    const respawnTank = (t: Tank) => {
      const idx = Array.from(g.tanks.keys()).indexOf(t.id);
      const sp = SPAWNS[idx % SPAWNS.length];
      const pad = TANK_R + 30;
      t.x = Math.max(g.safeZone.x + pad, Math.min(g.safeZone.x + g.safeZone.w - pad, sp.x));
      t.y = Math.max(g.safeZone.y + pad, Math.min(g.safeZone.y + g.safeZone.h - pad, sp.y));
      t.alive = true;
      t.invuln = INVULN_TIME + 0.8;
      t.outOfZoneTimer = 3.5;
      spawnExplosion(t.x, t.y, t.color, 24);
    };

    const killTank = (victim: Tank, shooterId: string) => {
      victim.lives -= 1;
      victim.alive = false;
      victim.respawn = RESPAWN_DELAY;
      spawnExplosion(victim.x, victim.y, '#ef4444', 30);

      const shooter = g.tanks.get(shooterId);
      if (shooter && shooter.id !== victim.id) {
        shooter.kills += 1;
        if (shooter.isMe) showToast(`💥 CHAR DÉTRUIT ! (+${KILL_PTS} pts)`, '#4ade80');
      }

      if (victim.lives <= 0) {
        g.eliminationOrder.push(victim.id);
        if (victim.isMe) {
          showToast(shooterId === 'zone' ? '💀 ÉLIMINÉ PAR LA ZONE !' : '💀 TANK DÉTRUIT !', '#ef4444');
        }
      } else {
        if (victim.isMe) {
          showToast(shooterId === 'zone' ? `⚠️ DÉGÂT DE ZONE ! Reste ${victim.lives} ❤️` : `⚠️ TOUCHÉ ! Reste ${victim.lives} ❤️`, '#f59e0b');
        }
      }

      // Rétrécir la zone de sécurité si 2 joueurs restants
      const aliveRemaining = Array.from(g.tanks.values()).filter((tk) => tk.lives > 0).length;
      if (aliveRemaining <= 2 && g.safeTarget.w > 1200) {
        g.safeTarget = { x: 450, y: 300, w: ARENA_W - 900, h: ARENA_H - 600 };
        g.zoneWarn = 5.0; // 5 secondes complètes d'avertissement clignotant
      }

      updateHud();
    };

    const updateBot = (bot: Tank, dt: number) => {
      bot.aiTimer -= dt;
      bot.aiFireTimer -= dt;

      const isOutside =
        bot.x < g.safeZone.x ||
        bot.x > g.safeZone.x + g.safeZone.w ||
        bot.y < g.safeZone.y ||
        bot.y > g.safeZone.y + g.safeZone.h;

      if (isOutside) {
        // Repli d'urgence vers le centre de la zone de sécurité
        const centerX = g.safeZone.x + g.safeZone.w / 2;
        const centerY = g.safeZone.y + g.safeZone.h / 2;
        const toCenter = Math.atan2(centerY - bot.y, centerX - bot.x);
        const diff = Math.atan2(Math.sin(toCenter - bot.angle), Math.cos(toCenter - bot.angle));
        bot.aiDrive = Math.abs(diff) < 0.75;
        if (Math.abs(diff) > 0.08) {
          bot.spin = diff > 0 ? 1 : -1;
        }
      } else if (bot.aiTimer <= 0) {
        bot.aiTimer = 0.3 + Math.random() * 0.4;
        let nearest: Tank | null = null;
        let nd = Infinity;
        g.tanks.forEach((other) => {
          if (other.id !== bot.id && other.alive) {
            const d = Math.hypot(other.x - bot.x, other.y - bot.y);
            if (d < nd) {
              nd = d;
              nearest = other;
            }
          }
        });

        if (nearest) {
          const target = nearest as Tank;
          const toTarget = Math.atan2(target.y - bot.y, target.x - bot.x);
          const diff = Math.atan2(Math.sin(toTarget - bot.angle), Math.cos(toTarget - bot.angle));

          bot.aiDrive = Math.abs(diff) < 0.65;
          if (Math.abs(diff) > 0.1) {
            bot.spin = diff > 0 ? 1 : -1;
          }

          if (bot.aiFireTimer <= 0 && Math.abs(diff) < 0.4) {
            fireBullet(bot);
            bot.aiFireTimer = 0.6 + Math.random() * 0.8;
          }
        }
      }

      // Conduite bot
      if (bot.aiDrive) {
        driveTank(bot, dt);
      } else {
        bot.angle += bot.spin * TURN_SPEED * dt;
      }
    };

    const driveTank = (t: Tank, dt: number) => {
      const nx = t.x + Math.cos(t.angle) * MOVE_SPEED * dt;
      const ny = t.y + Math.sin(t.angle) * MOVE_SPEED * dt;

      // Collision avec les bords de l'arène
      if (nx > TANK_R && nx < ARENA_W - TANK_R) {
        t.x = nx;
      }
      if (ny > TANK_R && ny < ARENA_H - TANK_R) {
        t.y = ny;
      }

      // Collision avec les obstacles / murs
      WALLS.forEach((w) => {
        if (
          t.x + TANK_R > w.x &&
          t.x - TANK_R < w.x + w.w &&
          t.y + TANK_R > w.y &&
          t.y - TANK_R < w.y + w.h
        ) {
          // Repousser hors du mur
          const overlapLeft = t.x + TANK_R - w.x;
          const overlapRight = w.x + w.w - (t.x - TANK_R);
          const overlapTop = t.y + TANK_R - w.y;
          const overlapBottom = w.y + w.h - (t.y - TANK_R);

          const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
          if (minOverlap === overlapLeft) t.x = w.x - TANK_R;
          else if (minOverlap === overlapRight) t.x = w.x + w.w + TANK_R;
          else if (minOverlap === overlapTop) t.y = w.y - TANK_R;
          else t.y = w.y + w.h + TANK_R;
        }
      });
    };

    const checkEnd = () => {
      const aliveList = Array.from(g.tanks.values()).filter((t) => t.lives > 0);
      if (aliveList.length <= 1 && g.state === 'playing') {
        g.state = 'ended';
        setIsGameOver(true);
        if (aliveList.length === 1 && !g.eliminationOrder.includes(aliveList[0].id)) {
          g.eliminationOrder.push(aliveList[0].id);
        }

        if (!g.hasReported) {
          g.hasReported = true;
          const finalRanking = [...g.eliminationOrder].reverse();
          const myRank = finalRanking.indexOf(myPlayerId);
          const placementPts = PLACE_PTS[Math.max(0, myRank)] ?? 0;
          const me = g.tanks.get(myPlayerId);
          const killPts = (me?.kills ?? 0) * KILL_PTS;
          const totalScore = placementPts + killPts;

          setTimeout(() => {
            onFinish(Math.max(10, totalScore));
          }, 2400);
        }
      }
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
          showToast('FEU ! BATAILLE DE CHARS 💥', '#f59e0b');
        }
      }

      if (g.state === 'playing') {
        g.matchTime += dt;

        // Réduction automatique échelonnée de la zone
        if (g.matchTime >= 24 && g.safeTarget.w === ARENA_W - 120) {
          g.safeTarget = { x: 300, y: 200, w: ARENA_W - 600, h: ARENA_H - 400 };
          g.zoneWarn = 5.0; // 5 secondes complètes d'avertissement clignotant
          showToast('⚠️ LA ZONE VA SE REFERMER DANS 5s !', '#f59e0b');
        } else if (g.matchTime >= 52 && g.safeTarget.w > 1100 && g.zoneWarn <= 0) {
          g.safeTarget = { x: 500, y: 350, w: ARENA_W - 1000, h: ARENA_H - 700 };
          g.zoneWarn = 5.0;
          showToast('⚠️ DERNIÈRE ZONE DANS 5s !', '#ef4444');
        }

        // Safe zone shrinking : la zone ne bouge PAS tant que l'avertissement clignote
        if (g.zoneWarn > 0) {
          g.zoneWarn -= dt;
        } else {
          // Fermeture très douce et progressive de la zone
          g.safeZone.x += (g.safeTarget.x - g.safeZone.x) * 0.025;
          g.safeZone.y += (g.safeTarget.y - g.safeZone.y) * 0.025;
          g.safeZone.w += (g.safeTarget.w - g.safeZone.w) * 0.025;
          g.safeZone.h += (g.safeTarget.h - g.safeZone.h) * 0.025;
        }

        // Update tanks
        g.tanks.forEach((t) => {
          if (!t.alive) {
            if (t.lives > 0) {
              t.respawn -= dt;
              if (t.respawn <= 0) respawnTank(t);
            }
            return;
          }

          if (t.invuln > 0) t.invuln -= dt;
          if (t.fireCd > 0) t.fireCd -= dt;

          if (t.isMe) {
            if (g.isPressing) {
              driveTank(t, dt);
            } else {
              t.angle += t.spin * TURN_SPEED * dt;
            }
          } else {
            updateBot(t, dt);
          }

          // Dégâts hors de la zone de sécurité (pas de mort instantanée : délai de survie de 3.5s !)
          const isOutside =
            t.x < g.safeZone.x ||
            t.x > g.safeZone.x + g.safeZone.w ||
            t.y < g.safeZone.y ||
            t.y > g.safeZone.y + g.safeZone.h;

          if (isOutside) {
            if (t.invuln <= 0) {
              t.outOfZoneTimer -= dt;

              // Particules d'alerte rouge
              if (Math.random() < 0.25) {
                spawnExplosion(t.x, t.y, '#ef4444', 3);
              }

              // Si le décompte de survie expire
              if (t.outOfZoneTimer <= 0) {
                killTank(t, 'zone');
                t.outOfZoneTimer = 3.0; // Prochain coup de dégât dans 3.0s si le joueur reste dehors
                if (t.isMe) {
                  showToast('💀 DÉTRUIT PAR LA ZONE !', '#ef4444');
                }
              }
            }
          } else {
            // Dans la zone sécurisée : recharge progressive du délai de grâce
            t.outOfZoneTimer = Math.min(3.5, t.outOfZoneTimer + dt * 2.5);
          }
        });

        // Update bullets with bouncing physics
        for (let i = g.bullets.length - 1; i >= 0; i--) {
          const b = g.bullets[i];
          b.life -= dt;
          if (b.life <= 0) {
            g.bullets.splice(i, 1);
            continue;
          }

          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Rebond sur les bordures de l'arène
          if (b.x < BULLET_R || b.x > ARENA_W - BULLET_R) {
            b.vx = -b.vx;
            b.x = Math.max(BULLET_R, Math.min(ARENA_W - BULLET_R, b.x));
            spawnExplosion(b.x, b.y, b.color, 4);
          }
          if (b.y < BULLET_R || b.y > ARENA_H - BULLET_R) {
            b.vy = -b.vy;
            b.y = Math.max(BULLET_R, Math.min(ARENA_H - BULLET_R, b.y));
            spawnExplosion(b.x, b.y, b.color, 4);
          }

          // Rebond sur les murs
          WALLS.forEach((w) => {
            if (
              b.x + BULLET_R > w.x &&
              b.x - BULLET_R < w.x + w.w &&
              b.y + BULLET_R > w.y &&
              b.y - BULLET_R < w.y + w.h
            ) {
              const overlapLeft = b.x + BULLET_R - w.x;
              const overlapRight = w.x + w.w - (b.x - BULLET_R);
              const overlapTop = b.y + BULLET_R - w.y;
              const overlapBottom = w.y + w.h - (b.y - BULLET_R);
              const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

              if (minOverlap === overlapLeft || minOverlap === overlapRight) {
                b.vx = -b.vx;
              } else {
                b.vy = -b.vy;
              }
              spawnExplosion(b.x, b.y, '#f59e0b', 5);
            }
          });

          // Impact sur les chars (immunité totale contre ses propres tirs / ricochets)
          g.tanks.forEach((target) => {
            if (target.alive && target.invuln <= 0 && target.id !== b.ownerId) {
              const d = Math.hypot(target.x - b.x, target.y - b.y);
              if (d < TANK_R + BULLET_R) {
                killTank(target, b.ownerId);
                b.life = 0;
              }
            }
          });
        }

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

        // Synchronisation réactive des alertes de zone pour le HUD
        const curWarn = g.zoneWarn > 0 ? Math.ceil(g.zoneWarn) : 0;
        setZoneWarningSec((prev) => (prev !== curWarn ? curWarn : prev));

        const myTank = g.tanks.get(myPlayerId);
        const isOut = Boolean(myTank && myTank.alive && myTank.outOfZoneTimer < 3.5);
        const outSec = isOut ? Math.max(0, Number(myTank!.outOfZoneTimer.toFixed(1))) : null;
        setMyOutOfZoneTimer((prev) => (prev !== outSec ? outSec : prev));
      }

      render();
      animId = requestAnimationFrame(loop);
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const now = performance.now();
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      // Fond de l'arène
      ctx.fillStyle = '#15110c';
      ctx.fillRect(0, 0, w, h);

      const scale = Math.min(w / ARENA_W, h / ARENA_H) * 0.96;
      const ox = (w - ARENA_W * scale) / 2;
      const oy = (h - ARENA_H * scale) / 2;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      // Fond arène jouable
      ctx.fillStyle = '#1f1912';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Grille métallique au sol
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x < ARENA_W; x += 100) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, ARENA_H);
        ctx.stroke();
      }
      for (let y = 0; y < ARENA_H; y += 100) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(ARENA_W, y);
        ctx.stroke();
      }

      // 1. Zone de sécurité active et zone hors-limites (Battle Royale)
      const sz = g.safeZone;
      if (sz.w < ARENA_W - 140) {
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 16;
        ctx.strokeRect(sz.x, sz.y, sz.w, sz.h);
        ctx.restore();

        // Zone hors limites rouge
        ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
        ctx.fillRect(0, 0, ARENA_W, sz.y);
        ctx.fillRect(0, sz.y + sz.h, ARENA_W, ARENA_H - (sz.y + sz.h));
        ctx.fillRect(0, sz.y, sz.x, sz.h);
        ctx.fillRect(sz.x + sz.w, sz.y, ARENA_W - (sz.x + sz.w), sz.h);
      }

      // 2. Zone future en clignotement préventif (Avertissement de fermeture pendant 5 secondes)
      if (g.zoneWarn > 0) {
        ctx.save();
        const pulse = Math.sin(now / 70) > 0;
        ctx.strokeStyle = pulse ? '#ef4444' : '#f59e0b';
        ctx.lineWidth = 8;
        ctx.shadowColor = pulse ? '#ef4444' : '#f59e0b';
        ctx.shadowBlur = 24;
        ctx.setLineDash([28, 16]);
        ctx.lineDashOffset = -now / 15;
        ctx.strokeRect(g.safeTarget.x, g.safeTarget.y, g.safeTarget.w, g.safeTarget.h);
        ctx.setLineDash([]);

        // Zone intermédiaire en pré-danger clignotant
        ctx.fillStyle = pulse ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.08)';
        ctx.fillRect(sz.x, sz.y, sz.w, Math.max(0, g.safeTarget.y - sz.y));
        ctx.fillRect(
          sz.x,
          g.safeTarget.y + g.safeTarget.h,
          sz.w,
          Math.max(0, sz.y + sz.h - (g.safeTarget.y + g.safeTarget.h))
        );
        ctx.fillRect(
          sz.x,
          g.safeTarget.y,
          Math.max(0, g.safeTarget.x - sz.x),
          g.safeTarget.h
        );
        ctx.fillRect(
          g.safeTarget.x + g.safeTarget.w,
          g.safeTarget.y,
          Math.max(0, sz.x + sz.w - (g.safeTarget.x + g.safeTarget.w)),
          g.safeTarget.h
        );

        // Texte d'alerte clignotant sur l'arène
        ctx.shadowBlur = 0;
        ctx.font = 'bold 34px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = pulse ? '#fee2e2' : '#fef08a';
        ctx.fillText(
          `⚠️ LA ZONE SE REFERME DANS ${Math.ceil(g.zoneWarn)}s ! ⚠️`,
          ARENA_W / 2,
          g.safeTarget.y + 45
        );
        ctx.restore();
      }

      // Bordure extérieure de l'arène
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#f59e0b';
      ctx.strokeRect(0, 0, ARENA_W, ARENA_H);

      // Murs / Obstacles
      WALLS.forEach((wl) => {
        ctx.fillStyle = '#372d1f';
        ctx.fillRect(wl.x, wl.y, wl.w, wl.h);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#6b5839';
        ctx.strokeRect(wl.x, wl.y, wl.w, wl.h);

        // Diagonales décoratives du bloc
        ctx.beginPath();
        ctx.moveTo(wl.x, wl.y);
        ctx.lineTo(wl.x + wl.w, wl.y + wl.h);
        ctx.moveTo(wl.x + wl.w, wl.y);
        ctx.lineTo(wl.x, wl.y + wl.h);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.stroke();
      });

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

      // Balles
      g.bullets.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, BULLET_R, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Chars
      g.tanks.forEach((t) => {
        if (!t.alive) return;

        ctx.save();
        ctx.translate(t.x, t.y);

        // Bouclier d'invulnérabilité
        if (t.invuln > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, TANK_R + 10, 0, Math.PI * 2);
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(96, 165, 250, 0.8)';
          ctx.shadowColor = '#60a5fa';
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.shadowBlur = 0;
        }

        ctx.rotate(t.angle);

        // Chenilles
        ctx.fillStyle = '#111827';
        ctx.fillRect(-TANK_R * 0.9, -TANK_R * 0.85, TANK_R * 1.8, TANK_R * 0.35);
        ctx.fillRect(-TANK_R * 0.9, TANK_R * 0.5, TANK_R * 1.8, TANK_R * 0.35);

        // Châssis du char
        ctx.beginPath();
        ctx.roundRect(-TANK_R * 0.7, -TANK_R * 0.6, TANK_R * 1.4, TANK_R * 1.2, 4);
        ctx.fillStyle = t.color;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = t.isMe ? '#ffffff' : '#000000';
        ctx.stroke();

        // Tourelle rotative
        ctx.beginPath();
        ctx.arc(0, 0, TANK_R * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#222';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.stroke();

        // Canon
        ctx.fillStyle = '#111';
        ctx.fillRect(0, -4, TANK_R + 8, 8);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0, -4, TANK_R + 8, 8);

        ctx.restore();

        // Pseudo
        ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = t.isMe ? '#ffd166' : '#ffffff';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(t.name, t.x, t.y - TANK_R - 12);
        ctx.shadowBlur = 0;

        // Vies ❤️
        ctx.font = '12px sans-serif';
        ctx.fillText('❤️'.repeat(Math.max(0, t.lives)), t.x, t.y - TANK_R - 30);

        // Compte à rebours de survie hors zone
        if (t.alive && t.outOfZoneTimer < 3.5) {
          ctx.save();
          ctx.font = 'bold 16px system-ui';
          ctx.fillStyle = '#ef4444';
          ctx.textAlign = 'center';
          ctx.shadowColor = '#000000';
          ctx.shadowBlur = 6;
          ctx.fillText(`⚠️ HORS ZONE : ${Math.max(0, t.outOfZoneTimer).toFixed(1)}s`, t.x, t.y - TANK_R - 46);
          ctx.restore();
        }
      });

      ctx.restore();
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
        gameRef.current.isPressing = true;
        gameRef.current.pressStartTime = performance.now();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        const held = (performance.now() - gameRef.current.pressStartTime) / 1000;
        gameRef.current.isPressing = false;
        if (held < TAP_MAX) {
          const me = gameRef.current.tanks.get(myPlayerId);
          if (me) fireBullet(me);
        }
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
    gameRef.current.isPressing = true;
    gameRef.current.pressStartTime = performance.now();
  };

  const handlePointerUp = () => {
    const held = (performance.now() - gameRef.current.pressStartTime) / 1000;
    gameRef.current.isPressing = false;
    if (held < TAP_MAX) {
      const me = gameRef.current.tanks.get(myPlayerId);
      if (me) {
        const fire = (t: Tank) => {
          if (!t.alive || t.fireCd > 0) return;
          t.fireCd = FIRE_COOLDOWN;
          t.spin = -t.spin;
          const bx = t.x + Math.cos(t.angle) * (TANK_R + 8);
          const by = t.y + Math.sin(t.angle) * (TANK_R + 8);
          gameRef.current.bullets.push({
            x: bx,
            y: by,
            vx: Math.cos(t.angle) * BULLET_SPEED,
            vy: Math.sin(t.angle) * BULLET_SPEED,
            life: BULLET_LIFE,
            ownerId: t.id,
            color: t.color,
          });
        };
        fire(me);
      }
    }
  };

  return (
    <div
      className="relative w-full h-full select-none overflow-hidden touch-none bg-[#15110c]"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* HUD des tanks */}
      <div className="absolute top-3 left-0 right-0 flex justify-center gap-2 flex-wrap px-4 pointer-events-none z-10">
        {hudTanks.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border ${
              t.lives <= 0
                ? 'opacity-30 bg-black/40 border-gray-600'
                : t.isMe
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-black/50 border-white/20 text-white'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: t.color }}
            />
            <span className="truncate max-w-[80px]">{t.name}</span>
            <span className="text-red-400 font-normal">
              {'❤️'.repeat(Math.max(0, t.lives))}
            </span>
          </div>
        ))}
      </div>

      {/* Alerte Clignotante : La zone va se refermer ! */}
      {zoneWarningSec > 0 && (
        <div className="absolute top-14 inset-x-0 flex justify-center pointer-events-none z-30 animate-pulse">
          <div className="px-5 py-2.5 rounded-2xl bg-amber-950/95 border-2 border-amber-400 text-amber-200 shadow-[0_0_30px_rgba(245,158,11,0.8)] flex items-center gap-2.5 text-xs sm:text-sm font-black uppercase tracking-wider backdrop-blur-md">
            <span className="text-xl animate-bounce">⚠️</span>
            <span>
              La zone se referme dans{' '}
              <b className="text-white text-base sm:text-lg font-mono underline decoration-amber-400 decoration-2">
                {zoneWarningSec}s
              </b>{' '}
              ! Rejoignez le centre !
            </span>
          </div>
        </div>
      )}

      {/* Alerte Hors Zone avec compte à rebours de survie (pas de mort instantanée !) */}
      {!isTvMode && myOutOfZoneTimer !== null && (
        <div className="absolute inset-0 border-8 border-red-500/80 bg-red-950/25 pointer-events-none z-20 animate-pulse flex items-center justify-center">
          <div className="px-6 py-3 rounded-2xl bg-red-950/95 border-2 border-red-500 shadow-[0_0_35px_rgba(239,68,68,0.85)] text-center backdrop-blur-md">
            <div className="text-lg sm:text-xl font-black text-red-400 uppercase tracking-widest animate-bounce">
              ⚠️ DANGER HORS ZONE ! ⚠️
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-white mt-1">
              Revenez vite dans la zone de sécurité :{' '}
              <b className="text-amber-300 font-mono text-lg sm:text-xl">{myOutOfZoneTimer.toFixed(1)}s</b>
            </div>
          </div>
        </div>
      )}

      {/* Compte à rebours */}
      {countdown > 0 && (
        <MiniGameCountdown value={countdown} hint="Repérez votre char. Appui court : tirer. Appui maintenu : avancer." />
      )}

      {/* Toast */}
      {toast && (
        <div
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 px-6 py-3 rounded-2xl bg-black/85 border border-white/20 text-2xl md:text-4xl font-black z-30 pointer-events-none animate-bounce"
          style={{ color: toast.color }}
        >
          {toast.text}
        </div>
      )}

      {/* Barre d'aide / Contrôle tactile */}
      {!isTvMode && (
        <div className="absolute bottom-5 left-1/2 transform -translate-x-1/2 px-5 py-2.5 rounded-full bg-black/70 border border-white/20 text-xs md:text-sm text-gray-200 pointer-events-none z-10 flex items-center gap-2">
          <span className="text-amber-300 font-bold">Tape pour TIRER 💥</span>
          <span className="opacity-60">|</span>
          <span>Maintiens pour AVANCER 🚜</span>
        </div>
      )}

      {/* Écran fin */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-40 text-white p-6 animate-fade-in">
          <div className="text-5xl md:text-6xl mb-3">💥</div>
          <h2 className="text-3xl md:text-4xl font-black text-amber-400 mb-2">
            FIN DE LA BATAILLE !
          </h2>
          <p className="text-gray-300 text-sm max-w-sm text-center mb-4">
            Le dernier char en vie remporte la gloire. Calcul du score en cours...
          </p>
        </div>
      )}
    </div>
  );
};
