import React, { useEffect, useRef, useState } from 'react';
import { Player } from '../../types/game';

interface SprintGameProps {
  players: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

interface Runner {
  id: string;
  name: string;
  avatar: string;
  color: string;
  pos: number; // in meters (0 to 300)
  speed: number; // m/s
  step: number; // animation frame
  finished: boolean;
  finishTime: number;
  isMe: boolean;
  isBot: boolean;
  botNextTap: number;
  lastFoot: 'left' | 'right';
  stumbleTimer: number;
}

interface SprintParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  isConfetti?: boolean;
}

const TRACK_LEN = 300; // Course de 300 mètres
const TAP_IMPULSE = 3.9;
const DRAG = 2.25;
const PIXELS_PER_METER = 22;

const PALETTE = [
  '#f87171', '#60a5fa', '#4ade80', '#fbbf24',
  '#c084fc', '#fb923c', '#34d399', '#f472b6',
];

export const SprintGame: React.FC<SprintGameProps> = ({
  players,
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // ⏱️ Décompte olympique officiel de 5 secondes (5, 4, 3, 2, 1, GO !) sans flou
  const [countdownVal, setCountdownVal] = useState<number | 'GO' | null>(5);
  const [earlyTapNotice, setEarlyTapNotice] = useState<boolean>(false);
  const earlyTapTimeoutRef = useRef<number | null>(null);
  const goTimeoutRef = useRef<number | null>(null);
  const lastAnnouncedSec = useRef<number>(5);

  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [myMeters, setMyMeters] = useState<number>(0);
  const [mySpeedKmh, setMySpeedKmh] = useState<number>(0);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [myRank, setMyRank] = useState<number>(1);
  const [podiumRunners, setPodiumRunners] = useState<
    Array<{ id: string; name: string; avatar: string; color: string; time: number; rank: number; score: number; isMe: boolean }>
  >([]);

  // 👟 Gestion stricte de l'alternance des pieds (GAUCHE -> DROITE -> GAUCHE...)
  const [expectedFoot, setExpectedFoot] = useState<'left' | 'right'>('left');
  const expectedFootRef = useRef<'left' | 'right'>('left');
  const [stumbleNotice, setStumbleNotice] = useState<{ active: boolean; message: string }>({
    active: false,
    message: '',
  });
  const stumbleTimeoutRef = useRef<number | null>(null);

  const gameRef = useRef<{
    state: 'countdown' | 'playing' | 'ended';
    countdownTimer: number;
    raceTime: number;
    cameraX: number;
    runners: Runner[];
    finishOrder: string[];
    particles: SprintParticle[];
    ribbonBroken: boolean;
    hasReported: boolean;
  }>({
    state: 'countdown',
    countdownTimer: 5.0, // Exactement 5 secondes
    raceTime: 0,
    cameraX: 0,
    runners: [],
    finishOrder: [],
    particles: [],
    ribbonBroken: false,
    hasReported: false,
  });

  // Déclencheur tactile / clavier d'impulsion de sprint avec ALTERNANCE OBLIGATOIRE
  const handleTap = (foot: 'left' | 'right') => {
    const g = gameRef.current;

    // Si le joueur appuie pendant le décompte des 5 secondes
    if (g.state === 'countdown') {
      setEarlyTapNotice(true);
      if (earlyTapTimeoutRef.current) window.clearTimeout(earlyTapTimeoutRef.current);
      earlyTapTimeoutRef.current = window.setTimeout(() => setEarlyTapNotice(false), 550);
      if (navigator.vibrate) navigator.vibrate(30);
      return;
    }

    if (g.state !== 'playing') return;

    const me = g.runners.find((r) => r.isMe);
    if (!me || me.finished) return;

    const currentExpected = expectedFootRef.current;

    // ❌ ERREUR : Le joueur a cliqué deux fois de suite sur le même pied !
    if (foot !== currentExpected) {
      me.speed = Math.max(0, me.speed * 0.65 - 1.2);
      me.stumbleTimer = 0.45;

      if (navigator.vibrate) {
        navigator.vibrate([50, 40, 50]);
      }

      setStumbleNotice({
        active: true,
        message: currentExpected === 'left' ? 'PIED GAUCHE REQUIS !' : 'PIED DROIT REQUIS !',
      });

      if (stumbleTimeoutRef.current) {
        window.clearTimeout(stumbleTimeoutRef.current);
      }
      stumbleTimeoutRef.current = window.setTimeout(() => {
        setStumbleNotice({ active: false, message: '' });
      }, 550);

      return; // Ne fait PAS avancer !
    }

    // ✅ SUCCÈS : Alternance respectée !
    const nextFoot: 'left' | 'right' = foot === 'left' ? 'right' : 'left';
    expectedFootRef.current = nextFoot;
    setExpectedFoot(nextFoot);

    // Accélération franche
    me.speed = Math.min(18.5, me.speed + TAP_IMPULSE);

    if (navigator.vibrate) {
      navigator.vibrate(18);
    }

    // Poussière de foulée
    const canvas = canvasRef.current;
    if (canvas) {
      const h = canvas.height;
      const trackTop = h * 0.24;
      const trackHeight = h * 0.54;
      const laneH = trackHeight / g.runners.length;
      const laneIdx = g.runners.findIndex((runner) => runner.id === me.id);
      const laneY = trackTop + laneIdx * laneH + laneH / 2;
      const spawnX = isTvMode
        ? Math.max(70, canvas.width * 0.06) + (me.pos / TRACK_LEN) * (canvas.width - 2 * Math.max(70, canvas.width * 0.06))
        : 40 + me.pos * PIXELS_PER_METER;

      for (let i = 0; i < 3; i++) {
        g.particles.push({
          x: spawnX - 10 + Math.random() * 6,
          y: laneY + 12 + (Math.random() * 6 - 3),
          vx: -(Math.random() * 45 + 15),
          vy: Math.random() * 20 - 10,
          size: Math.random() * 4 + 3,
          color: 'rgba(255, 235, 205, 0.65)',
          alpha: 0.8,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
        });
      }
    }
  };

  useEffect(() => {
    const participantPlayers = players.length > 0 ? players : [
      { id: myPlayerId || 'p1', name: 'Vous', color: '#4ade80', avatar: '🏃', isBot: false } as Player,
      { id: 'bot_1', name: 'Bolt', color: '#f87171', avatar: '⚡', isBot: true } as Player,
      { id: 'bot_2', name: 'Gatlin', color: '#60a5fa', avatar: '🐆', isBot: true } as Player,
      { id: 'bot_3', name: 'Blake', color: '#fbbf24', avatar: '🔥', isBot: true } as Player,
    ];

    const g = gameRef.current;
    g.state = 'countdown';
    g.countdownTimer = 5.0; // Décompte de 5 secondes
    g.raceTime = 0;
    g.cameraX = 0;
    g.finishOrder = [];
    g.particles = [];
    g.ribbonBroken = false;
    g.hasReported = false;

    expectedFootRef.current = 'left';
    setExpectedFoot('left');
    lastAnnouncedSec.current = 5;
    setCountdownVal(5);

    g.runners = participantPlayers.map((p, idx) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar || '🏃',
      color: p.color || PALETTE[idx % PALETTE.length],
      pos: 0,
      speed: 0,
      step: 0,
      finished: false,
      finishTime: 0,
      isMe: p.id === myPlayerId && !isTvMode,
      isBot: Boolean(p.isBot || isTvMode || (p.id !== myPlayerId)),
      botNextTap: 0.12 + Math.random() * 0.14,
      lastFoot: 'left',
      stumbleTimer: 0,
    }));

    let animId: number;
    let lastTime = performance.now();

    const spawnPuff = (worldX: number, laneY: number) => {
      for (let i = 0; i < 3; i++) {
        g.particles.push({
          x: worldX - 10 + Math.random() * 6,
          y: laneY + 12 + (Math.random() * 6 - 3),
          vx: -(Math.random() * 45 + 15),
          vy: Math.random() * 20 - 10,
          size: Math.random() * 4 + 3,
          color: 'rgba(255, 235, 205, 0.65)',
          alpha: 0.8,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.2,
        });
      }
    };

    const spawnConfetti = (finishX: number, trackTop: number, trackH: number) => {
      const colors = ['#FFD700', '#FF4500', '#00E676', '#00B0FF', '#E040FB', '#FFFFFF'];
      for (let i = 0; i < 110; i++) {
        g.particles.push({
          x: finishX + (Math.random() * 50 - 25),
          y: trackTop + Math.random() * trackH,
          vx: (Math.random() * 160 - 80),
          vy: -(Math.random() * 180 + 70),
          size: Math.random() * 6 + 4,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.0,
          isConfetti: true,
        });
      }
    };

    const loop = (now: number) => {
      animId = requestAnimationFrame(loop);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      // Définition géométrique de la piste
      const trackTop = h * 0.24;
      const trackBottom = h * 0.78;
      const trackHeight = trackBottom - trackTop;
      const numRunners = g.runners.length;
      const laneH = trackHeight / numRunners;

      // Coordonnées horizontales TV
      const tvMarginLeft = Math.max(70, w * 0.06);
      const tvMarginRight = Math.max(70, w * 0.06);
      const tvTrackWidth = w - tvMarginLeft - tvMarginRight;

      // 1. DÉCOMPTE OFFICIEL DE 5 SECONDES (5 -> 4 -> 3 -> 2 -> 1 -> PARTEZ !)
      if (g.state === 'countdown') {
        g.countdownTimer -= dt;
        const currentSec = Math.max(1, Math.ceil(g.countdownTimer));

        if (currentSec !== lastAnnouncedSec.current) {
          lastAnnouncedSec.current = currentSec;
          setCountdownVal(currentSec);
          if (navigator.vibrate) navigator.vibrate(30);
        }

        if (g.countdownTimer <= 0) {
          g.state = 'playing';
          setCountdownVal('GO');
          if (navigator.vibrate) navigator.vibrate([120, 60, 120]);

          if (goTimeoutRef.current) window.clearTimeout(goTimeoutRef.current);
          goTimeoutRef.current = window.setTimeout(() => {
            setCountdownVal(null);
          }, 900);
        }
      }

      // 2. PHYSIQUE DE COURSE
      if (g.state === 'playing') {
        g.raceTime += dt;
        setElapsedTime(g.raceTime);

        g.runners.forEach((r, idx) => {
          if (r.stumbleTimer > 0) {
            r.stumbleTimer -= dt;
          }

          if (r.finished) {
            r.speed = Math.max(0, r.speed - DRAG * 1.8 * r.speed * dt);
            r.pos += r.speed * dt;
            r.step += r.speed * dt * 1.1;
            return;
          }

          // Résistance de l'air
          r.speed = Math.max(0, r.speed - DRAG * r.speed * dt);

          // Bots : cadence de tapotement compétitive sur 300m
          if (r.isBot) {
            r.botNextTap -= dt;
            if (r.botNextTap <= 0) {
              const botSpeedFactor = idx === 0 ? 1.05 : idx === 1 ? 0.98 : 0.92;
              r.speed += TAP_IMPULSE * (0.80 + Math.random() * 0.22) * botSpeedFactor;
              r.botNextTap = 0.12 + Math.random() * 0.12;

              const laneY = trackTop + idx * laneH + laneH / 2;
              const puffX = isTvMode
                ? tvMarginLeft + (r.pos / TRACK_LEN) * tvTrackWidth
                : 40 + r.pos * PIXELS_PER_METER;
              spawnPuff(puffX, laneY);
            }
          }

          // Avancement
          r.pos += r.speed * dt;
          r.step += r.speed * dt * 1.6;

          if (r.isMe) {
            setMyMeters(Math.min(TRACK_LEN, Math.floor(r.pos)));
            setMySpeedKmh(Math.round(r.speed * 3.6));
          }

          // Franchissement de la ligne d'arrivée des 300 mètres
          if (r.pos >= TRACK_LEN) {
            r.pos = TRACK_LEN;
            r.finished = true;
            r.finishTime = g.raceTime;
            g.finishOrder.push(r.id);

            // Déchirement du ruban et confettis pour le 1er
            if (!g.ribbonBroken) {
              g.ribbonBroken = true;
              const finishX = isTvMode
                ? tvMarginLeft + tvTrackWidth
                : 40 + TRACK_LEN * PIXELS_PER_METER;
              spawnConfetti(finishX, trackTop, trackHeight);
              if (navigator.vibrate) navigator.vibrate([100, 60, 100]);
            }
          }
        });

        // Classement instantané
        const sorted = [...g.runners].sort((a, b) => b.pos - a.pos);
        const currentPos = sorted.findIndex((r) => r.isMe) + 1;
        setMyRank(currentPos || 1);

        // Fin de la course
        const me = g.runners.find((r) => r.isMe);
        const shouldEnd = isTvMode
          ? g.finishOrder.length >= g.runners.length || (g.finishOrder.length > 0 && g.raceTime > (g.runners[0]?.finishTime || 20) + 5)
          : (me?.finished || g.finishOrder.length >= g.runners.length);

        if (shouldEnd && !g.hasReported) {
          g.state = 'ended';
          setIsGameOver(true);
          g.hasReported = true;

          const place = g.finishOrder.indexOf(myPlayerId);
          const myTime = me?.finishTime || g.raceTime;
          const timeScore = Math.max(100, Math.round(1000 - Math.max(0, myTime - 20) * 35));
          const placeBonus = Math.max(0, (4 - place)) * 75;
          const finalScore = timeScore + placeBonus;

          const podium = sorted.map((r, i) => ({
            id: r.id,
            name: r.name,
            avatar: r.avatar,
            color: r.color,
            time: r.finishTime || g.raceTime,
            rank: i + 1,
            score: Math.max(50, Math.round(1000 - Math.max(0, (r.finishTime || g.raceTime) - 20) * 35) + (4 - i) * 75),
            isMe: r.isMe,
          }));
          setPodiumRunners(podium);

          if (!isTvMode) {
            setTimeout(() => {
              onFinish(finalScore);
            }, 3800);
          }
        }
      }

      // 3. CAMÉRA : VUE DYNAMIQUE (MOBILE) OU FIXE PANORAMIQUE (TÉLÉVISION)
      if (!isTvMode) {
        const focusRunner = g.runners.find((r) => r.isMe) || g.runners[0];
        if (focusRunner) {
          const targetCamX = (40 + focusRunner.pos * PIXELS_PER_METER) - w * 0.35;
          const maxCamX = 40 + TRACK_LEN * PIXELS_PER_METER - w + 180;
          const clampedTarget = Math.max(0, Math.min(maxCamX, targetCamX));
          g.cameraX += (clampedTarget - g.cameraX) * Math.min(1, 14 * dt);
        }
      } else {
        g.cameraX = 0;
      }

      // 4. PARTICULES
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const p = g.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life += dt;
        if (p.isConfetti) {
          p.vy += 120 * dt;
        }
        if (p.life >= p.maxLife) {
          g.particles.splice(i, 1);
        }
      }

      // ======================================================================
      // 5. RENDU DU STADE OLYMPIQUE & DE LA PISTE
      // ======================================================================
      ctx.clearRect(0, 0, w, h);

      // Ciel nocturne
      const skyGrad = ctx.createLinearGradient(0, 0, 0, trackTop);
      skyGrad.addColorStop(0, '#060B14');
      skyGrad.addColorStop(1, '#0F1A2E');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Tribunes du public
      const crowdH = h * 0.17;
      ctx.fillStyle = '#141F36';
      ctx.fillRect(0, 0, w, crowdH);

      for (let row = 0; row < 3; row++) {
        const yRow = 12 + row * 16;
        ctx.fillStyle = row % 2 === 0 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.04)';
        ctx.fillRect(0, yRow, w, 10);
        for (let x = 8; x < w; x += 16) {
          ctx.beginPath();
          ctx.arc(x + (row % 2) * 8, yRow + 5, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fill();
        }
      }

      // Flashs photos
      if (Math.random() < 0.18) {
        const flashX = Math.random() * w;
        const flashY = Math.random() * crowdH;
        ctx.beginPath();
        ctx.arc(flashX, flashY, Math.random() * 8 + 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.fill();
      }

      // Pelouse supérieure
      ctx.fillStyle = '#154122';
      ctx.fillRect(0, crowdH, w, trackTop - crowdH);

      // Bordure dorée
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(0, trackTop - 3, w, 3);
      ctx.fillRect(0, trackBottom, w, 3);

      // Pelouse inférieure
      ctx.fillStyle = '#12381D';
      ctx.fillRect(0, trackBottom + 3, w, h - trackBottom);

      // Projecteurs de stade en mode TV
      if (isTvMode) {
        const gradL = ctx.createRadialGradient(w * 0.15, 0, 10, w * 0.35, trackTop + trackHeight / 2, w * 0.45);
        gradL.addColorStop(0, 'rgba(255, 255, 220, 0.14)');
        gradL.addColorStop(1, 'transparent');
        ctx.fillStyle = gradL;
        ctx.fillRect(0, 0, w, h);

        const gradR = ctx.createRadialGradient(w * 0.85, 0, 10, w * 0.65, trackTop + trackHeight / 2, w * 0.45);
        gradR.addColorStop(0, 'rgba(255, 255, 220, 0.14)');
        gradR.addColorStop(1, 'transparent');
        ctx.fillStyle = gradR;
        ctx.fillRect(0, 0, w, h);
      }

      // Piste d'athlétisme en Tartan
      ctx.save();
      if (!isTvMode) {
        ctx.translate(-g.cameraX, 0);
      }

      const trackStartWorld = 0;
      const trackEndWorld = isTvMode ? w : (40 + TRACK_LEN * PIXELS_PER_METER + 360);

      const trackGrad = ctx.createLinearGradient(0, trackTop, 0, trackBottom);
      trackGrad.addColorStop(0, '#B3261E');
      trackGrad.addColorStop(0.5, '#C62828');
      trackGrad.addColorStop(1, '#9E1E17');
      ctx.fillStyle = trackGrad;
      ctx.fillRect(trackStartWorld, trackTop, trackEndWorld - trackStartWorld, trackHeight);

      // Texture tartan
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      for (let y = trackTop; y < trackBottom; y += 8) {
        ctx.fillRect(trackStartWorld, y, trackEndWorld - trackStartWorld, 2);
      }

      // Lignes de séparation blanches
      for (let i = 0; i <= numRunners; i++) {
        const y = trackTop + i * laneH;
        ctx.beginPath();
        ctx.moveTo(trackStartWorld, y);
        ctx.lineTo(trackEndWorld, y);
        ctx.lineWidth = isTvMode ? 2 : 2.5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }

      // Blocs de départ au sol à 0m
      const startX = isTvMode ? tvMarginLeft : 40;
      for (let i = 0; i < numRunners; i++) {
        const laneY = trackTop + i * laneH + laneH / 2;
        ctx.fillStyle = '#374151';
        ctx.fillRect(startX - 18, laneY - 8, 12, 16);
        ctx.fillStyle = '#9CA3AF';
        ctx.fillRect(startX - 16, laneY - 6, 8, 12);

        // Numéro de couloir
        ctx.font = '900 24px "Trebuchet MS", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), startX - 32, laneY + 8);
      }

      // Repères de distance au sol tous les 50 mètres
      for (let m = 0; m <= TRACK_LEN; m += 50) {
        const markX = isTvMode
          ? tvMarginLeft + (m / TRACK_LEN) * tvTrackWidth
          : 40 + m * PIXELS_PER_METER;

        ctx.beginPath();
        ctx.moveTo(markX, trackTop);
        ctx.lineTo(markX, trackBottom);
        ctx.lineWidth = m === 0 ? 5 : m === TRACK_LEN ? 8 : (m === 150 ? 4 : 2);
        ctx.strokeStyle = m === TRACK_LEN ? '#FFFFFF' : m === 150 ? 'rgba(255, 215, 0, 0.7)' : 'rgba(255, 255, 255, 0.35)';

        if (m > 0 && m < TRACK_LEN && m !== 150) {
          ctx.setLineDash([6, 6]);
        } else {
          ctx.setLineDash([]);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = isTvMode ? '900 16px "Trebuchet MS", sans-serif' : '900 20px "Trebuchet MS", sans-serif';
        ctx.fillStyle = m === 150 ? '#FFD700' : 'rgba(255, 255, 255, 0.65)';
        ctx.textAlign = 'center';
        const label = m === 0 ? 'DÉPART' : m === TRACK_LEN ? '300m' : (m === 150 ? '150m' : `${m}m`);
        ctx.fillText(label, markX, trackBottom + (isTvMode ? 20 : 25));
      }

      // Ligne d'arrivée en damier à 300m
      const finishX = isTvMode
        ? tvMarginLeft + tvTrackWidth
        : 40 + TRACK_LEN * PIXELS_PER_METER;

      const checkerSize = isTvMode ? Math.max(10, Math.floor(laneH / 4)) : 14;
      for (let y = trackTop; y < trackBottom; y += checkerSize) {
        for (let col = 0; col < 2; col++) {
          const isWhite = (Math.floor(y / checkerSize) + col) % 2 === 0;
          ctx.fillStyle = isWhite ? '#FFFFFF' : '#111111';
          ctx.fillRect(finishX - checkerSize * 2 + col * checkerSize, y, checkerSize, checkerSize);
        }
      }

      // Poteaux d'arrivée dorés
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(finishX - 4, trackTop - 18, 8, 18);
      ctx.fillRect(finishX - 4, trackBottom, 8, 18);

      // Ruban d'arrivée rouge
      if (!g.ribbonBroken) {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(finishX, trackTop);
        ctx.lineTo(finishX, trackBottom);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(finishX, trackTop);
        ctx.quadraticCurveTo(finishX + 35, trackTop + trackHeight * 0.3, finishX + 18, trackTop + trackHeight * 0.45);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(finishX, trackBottom);
        ctx.quadraticCurveTo(finishX + 35, trackBottom - trackHeight * 0.3, finishX + 18, trackBottom - trackHeight * 0.45);
        ctx.stroke();
      }

      // ======================================================================
      // 6. DESSIN DES COUREURS ATHLÉTIQUES (Sprints animés)
      // ======================================================================
      const sortedByPos = [...g.runners].sort((a, b) => b.pos - a.pos);
      const leader = sortedByPos[0];
      const runnerScale = isTvMode ? Math.min(1.2, Math.max(0.8, laneH / 46)) : 1.0;
      const isCountdownState = g.state === 'countdown';

      g.runners.forEach((r, idx) => {
        const laneIdx = idx;
        const laneY = trackTop + laneIdx * laneH + laneH / 2;
        const screenX = isTvMode
          ? tvMarginLeft + (Math.max(0, Math.min(TRACK_LEN, r.pos)) / TRACK_LEN) * tvTrackWidth
          : 40 + r.pos * PIXELS_PER_METER;

        const isRunning = r.speed > 0.4;
        const runCycle = r.step;
        // Posture penchée dans les starting blocks en phase de décompte
        const forwardTilt = isCountdownState
          ? 0.45
          : (r.stumbleTimer > 0 ? -0.25 : Math.min(0.3, r.speed * 0.022));

        // Ombre portée au sol
        const shadowWidth = (28 + Math.abs(Math.sin(runCycle)) * 6) * runnerScale;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(screenX, laneY + 16 * runnerScale, shadowWidth / 2, 5 * runnerScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // Lueur dorée pour le leader
        if (r.id === leader.id && leader.pos > 10 && !isCountdownState) {
          ctx.fillStyle = 'rgba(255, 215, 0, 0.15)';
          ctx.beginPath();
          ctx.arc(screenX, laneY - 14 * runnerScale, 36 * runnerScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // Flèche indicatrice au-dessus du joueur humain (mode mobile)
        if (r.isMe && !isTvMode) {
          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.moveTo(screenX, laneY - 48);
          ctx.lineTo(screenX - 7, laneY - 60);
          ctx.lineTo(screenX + 7, laneY - 60);
          ctx.closePath();
          ctx.fill();

          ctx.font = '900 10px "Trebuchet MS", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('VOUS', screenX, laneY - 64);
        }

        // Trébuchement : indicateur visuel
        if (r.stumbleTimer > 0) {
          ctx.font = '900 12px "Trebuchet MS", sans-serif';
          ctx.fillStyle = '#EF4444';
          ctx.textAlign = 'center';
          ctx.fillText('⚠️ TRÉBUCHÉ !', screenX, laneY - 45 * runnerScale);
        }

        // Couronne au-dessus du leader
        if (r.id === leader.id && leader.pos > 10 && !isCountdownState) {
          ctx.font = `${Math.round(16 * runnerScale)}px serif`;
          ctx.textAlign = 'center';
          ctx.fillText('👑', screenX, laneY - (r.isMe ? 78 : 50) * runnerScale);
        }

        ctx.save();
        ctx.translate(screenX, laneY + 4 * runnerScale);
        ctx.scale(runnerScale, runnerScale);
        ctx.rotate(forwardTilt);

        const legSwing = isCountdownState ? 0 : (isRunning ? Math.sin(runCycle) * 16 : 0);
        const armSwing = isCountdownState ? 0 : (isRunning ? -Math.sin(runCycle) * 14 : 0);
        const bob = isCountdownState ? -2 : (isRunning ? Math.abs(Math.sin(runCycle)) * 4 : 0);

        // Traînées de vitesse
        if (r.speed > 13) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1.5;
          for (let wLine = 0; wLine < 3; wLine++) {
            ctx.beginPath();
            ctx.moveTo(-18 - wLine * 12, -18 - wLine * 6 - bob);
            ctx.lineTo(-32 - wLine * 16, -18 - wLine * 6 - bob);
            ctx.stroke();
          }
        }

        // Jambe arrière
        ctx.strokeStyle = '#2B2B2B';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -6 - bob);
        ctx.lineTo(-legSwing * 0.8, 6);
        ctx.lineTo(-legSwing, 12);
        ctx.stroke();

        // Chaussure arrière
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-legSwing - 2, 10, 6, 3.5);

        // Bras arrière
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, -22 - bob);
        ctx.lineTo(-armSwing * 0.8, -14 - bob);
        ctx.lineTo(-armSwing, -8 - bob);
        ctx.stroke();

        // Torse / Débardeur
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.roundRect(-6, -26 - bob, 12, 18, 4);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Numéro de dossard
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(laneIdx + 1), 0, -14 - bob);

        // Tête
        ctx.beginPath();
        ctx.arc(0, -34 - bob, 9, 0, Math.PI * 2);
        ctx.fillStyle = '#FFE0B2';
        ctx.fill();
        ctx.strokeStyle = '#1F2937';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Bandeau
        ctx.fillStyle = r.color;
        ctx.fillRect(-8, -38 - bob, 16, 4);

        // Jambe avant
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(0, -6 - bob);
        ctx.lineTo(legSwing * 0.8, 6);
        ctx.lineTo(legSwing, 12);
        ctx.stroke();

        // Chaussure avant
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(legSwing - 2, 10, 6, 3.5);

        // Bras avant
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -22 - bob);
        ctx.lineTo(armSwing * 0.8, -14 - bob);
        ctx.lineTo(armSwing, -8 - bob);
        ctx.stroke();

        ctx.restore();

        // Nom du coureur sous ses pieds
        ctx.font = isTvMode ? '900 12px "Trebuchet MS", sans-serif' : '900 11px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = r.isMe ? '#FFD700' : 'rgba(255, 255, 255, 0.85)';
        ctx.fillText(r.name, screenX, laneY + 28 * runnerScale);
      });

      // Particules
      for (const p of g.particles) {
        const alpha = Math.max(0, p.alpha * (1 - p.life / p.maxLife));
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        if (p.isConfetti) {
          ctx.rect(p.x, p.y, p.size, p.size * 0.6);
        } else {
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // ======================================================================
      // 7. BANDEAU TV DIRECT OLYMPIQUE (Si mode TV)
      // ======================================================================
      if (isTvMode) {
        ctx.fillStyle = 'rgba(6, 11, 20, 0.85)';
        ctx.fillRect(0, 0, w, 44);

        ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 44);
        ctx.lineTo(w, 44);
        ctx.stroke();

        ctx.font = '900 14px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#FFD700';
        ctx.textAlign = 'left';
        ctx.fillText('🔴 DIRECT TV • SPRINT OLYMPIQUE 300M', 20, 27);

        ctx.font = '900 16px monospace';
        ctx.fillStyle = '#10B981';
        ctx.textAlign = 'right';
        ctx.fillText(`⏱️ ${g.raceTime.toFixed(2)}s`, w - 24, 28);

        const centerRunners = sortedByPos.slice(0, 4).map((r, i) => {
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '4e';
          return `${medal} ${r.avatar} ${r.name} (${Math.min(TRACK_LEN, Math.floor(r.pos))}m)`;
        }).join('   |   ');

        ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.textAlign = 'center';
        ctx.fillText(centerRunners, w / 2, 27);
      }
    };

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    animId = requestAnimationFrame(loop);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyQ' || e.code === 'KeyA') {
        handleTap('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        handleTap('right');
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      if (stumbleTimeoutRef.current) {
        window.clearTimeout(stumbleTimeoutRef.current);
      }
      if (earlyTapTimeoutRef.current) {
        window.clearTimeout(earlyTapTimeoutRef.current);
      }
      if (goTimeoutRef.current) {
        window.clearTimeout(goTimeoutRef.current);
      }
    };
  }, [players, myPlayerId, isTvMode]);

  // Détection du clic sur l'écran tactile (Moitié gauche = Pied Gauche, Moitié droite = Pied Droit)
  const handlePointerDownScreen = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isTvMode) return;
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const isLeftHalf = clickX < rect.width / 2;
    handleTap(isLeftHalf ? 'left' : 'right');
  };

  return (
    <div
      className="relative w-full h-full select-none overflow-hidden touch-none bg-[#060B14]"
      onPointerDown={handlePointerDownScreen}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* ==================================================================== */}
      {/* 🏅 HUD SUPÉRIEUR : MINIMAP 300m + STATS DIRECT (MODE MOBILE)        */}
      {/* ==================================================================== */}
      {!isTvMode && (
        <div className="absolute top-2 inset-x-2 sm:inset-x-4 flex flex-col gap-1.5 pointer-events-none z-10">
          <div className="flex items-center justify-between gap-1.5 sm:gap-3 w-full">
            {/* Badge Distance & Vitesse */}
            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-black/85 border border-[#D4AF37]/60 shadow-lg min-w-0">
              <span className="text-base sm:text-xl">🏃</span>
              <div className="leading-tight min-w-0">
                <div className="text-xs sm:text-base font-black text-white truncate">
                  {myMeters}
                  <span className="text-[9px] sm:text-xs text-gray-400 font-bold">/300m</span>
                </div>
                <div className="text-[9px] sm:text-[10px] font-black text-amber-400 truncate">
                  {mySpeedKmh} <span className="text-[8px] sm:text-[9px] text-gray-300">km/h</span>
                </div>
              </div>
            </div>

            {/* Badge Rang Actuel */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-black/85 border border-[#D4AF37]/60 shadow-lg shrink-0">
              <span className="text-base sm:text-lg">
                {myRank === 1 ? '🥇' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : '🏃'}
              </span>
              <div className="text-center leading-tight">
                <div className="text-[8px] sm:text-[9px] text-gray-400 font-black uppercase tracking-wider">
                  Rang
                </div>
                <div className={`text-xs sm:text-base font-black ${
                  myRank === 1 ? 'text-[#FFD700]' : myRank === 2 ? 'text-gray-200' : 'text-amber-500'
                }`}>
                  {myRank === 1 ? '1er' : `${myRank}e`}
                </div>
              </div>
            </div>

            {/* Badge Chrono (Garanti sans coupure sur mobile) */}
            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl bg-black/85 border border-emerald-500/70 shadow-lg shrink-0">
              <span className="text-base sm:text-xl">⏱️</span>
              <div className="text-right leading-tight">
                <div className="text-[8px] sm:text-[9px] text-emerald-400 font-black uppercase tracking-wider">
                  Chrono
                </div>
                <div className="text-xs sm:text-base font-black text-white font-mono tracking-tight">
                  {elapsedTime.toFixed(2)}s
                </div>
              </div>
            </div>
          </div>

          {/* 🗺️ MINIMAP INTÉGRALE 300m (Repères 50m, 100m, 150m, 200m, 250m, 300m) */}
          <div className="w-full h-4 sm:h-5 rounded-full bg-black/80 border border-white/20 p-0.5 relative flex items-center shadow-lg backdrop-blur-md">
            <div className="absolute left-[16.6%] top-0 bottom-0 w-0.5 bg-white/25" />
            <div className="absolute left-[33.3%] top-0 bottom-0 w-0.5 bg-white/25" />
            <div className="absolute left-[50%] top-0 bottom-0 w-0.5 bg-amber-400/60" />
            <div className="absolute left-[66.6%] top-0 bottom-0 w-0.5 bg-white/25" />
            <div className="absolute left-[83.3%] top-0 bottom-0 w-0.5 bg-white/25" />
            <div className="absolute right-2 text-xs">🏁</div>

            {gameRef.current.runners.map((r) => {
              const pct = Math.min(100, Math.max(0, (r.pos / TRACK_LEN) * 94));
              return (
                <div
                  key={r.id}
                  style={{ left: `${pct}%` }}
                  className={`absolute -top-1.5 transition-all duration-75 flex items-center justify-center rounded-full shadow ${
                    r.isMe
                      ? 'w-6 h-6 border-2 border-[#FFD700] z-20 scale-110'
                      : 'w-4 h-4 border border-white/80 z-10'
                  }`}
                >
                  <div
                    className="w-full h-full rounded-full flex items-center justify-center text-[10px]"
                    style={{ backgroundColor: r.color }}
                  >
                    {r.avatar}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 🚦 DÉCOMPTE OLYMPIQUE OFFICIEL DE 5 SECONDES (NET & SANS FLOU)       */}
      {/* ==================================================================== */}
      {countdownVal !== null && (
        <div className="absolute top-[22%] inset-x-0 flex flex-col items-center justify-center z-30 pointer-events-none select-none">
          <div className="px-5 py-3 rounded-3xl bg-black/85 border-2 border-[#D4AF37]/80 shadow-[0_8px_32px_rgba(0,0,0,0.85)] flex flex-col items-center gap-1.5">
            <div className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-[#D4AF37] flex items-center gap-1.5">
              <span>🏃</span>
              <span>DÉPART SPRINT 300 MÈTRES</span>
            </div>

            {/* Rampe des 5 feux olympiques */}
            <div className="flex items-center gap-2.5 sm:gap-3 py-1">
              {[1, 2, 3, 4, 5].map((lightIdx) => {
                const isGreen = countdownVal === 'GO';
                const isRed = typeof countdownVal === 'number' && (6 - countdownVal) >= lightIdx;
                return (
                  <div
                    key={lightIdx}
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 transition-all duration-150 ${
                      isGreen
                        ? 'bg-emerald-400 border-white shadow-[0_0_16px_rgba(52,211,153,0.95)] scale-110'
                        : isRed
                        ? 'bg-red-500 border-white shadow-[0_0_14px_rgba(239,68,68,0.9)] scale-105'
                        : 'bg-zinc-800/90 border-white/20'
                    }`}
                  />
                );
              })}
            </div>

            {/* Grand chiffre numérique ou PARTEZ ! */}
            <div className="py-0.5">
              {countdownVal === 'GO' ? (
                <div className="text-5xl sm:text-7xl font-black text-emerald-400 animate-bounce tracking-wider drop-shadow-[0_0_30px_rgba(52,211,153,0.95)]">
                  PARTEZ ! 💥
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="text-6xl sm:text-8xl font-black text-[#FFD700] drop-shadow-[0_0_20px_rgba(255,215,0,0.8)] leading-none">
                    {countdownVal}
                  </div>
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-gray-200 mt-1">
                    {countdownVal >= 3 ? 'À VOS MARQUES...' : countdownVal === 2 ? 'PRÊTS...' : 'ATTENTION...'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ⏳ ALERTE DÉPART ANTICIPÉ (SI ON APPUIE PENDANT LE DÉCOMPTE)          */}
      {/* ==================================================================== */}
      {earlyTapNotice && !isTvMode && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl bg-amber-600/95 border-2 border-yellow-300 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.9)] animate-bounce z-30 flex items-center gap-2 pointer-events-none">
          <span className="text-lg">⏳</span>
          <span>ATTENDEZ LE SIGNAL DE DÉPART (PARTEZ) !</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ⚠️ ALERTE EN CAS DE FAUSSE FOULÉE (DEUX FOIS LE MÊME PIED)           */}
      {/* ==================================================================== */}
      {stumbleNotice.active && !isTvMode && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl bg-red-600/95 border-2 border-yellow-300 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-bounce z-30 flex items-center gap-2 pointer-events-none">
          <span className="text-lg">⚠️</span>
          <span>{stumbleNotice.message}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 👟 PÉDALES MOBILES STRICTES GAUCHE / DROITE                         */}
      {/* ==================================================================== */}
      {!isTvMode && !isGameOver && (
        <div className="absolute bottom-4 inset-x-3 sm:inset-x-8 flex justify-center items-center gap-3 sm:gap-6 z-20">
          {/* PÉDALE GAUCHE */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTap('left');
            }}
            className={`flex-1 max-w-[200px] py-4 sm:py-5 rounded-2xl sm:rounded-3xl border-3 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-2xl active:scale-95 transition-all cursor-pointer ${
              expectedFoot === 'left'
                ? 'bg-linear-to-r from-emerald-500 to-green-600 border-amber-300 text-white shadow-[0_0_25px_rgba(74,222,128,0.7)] scale-105 animate-pulse'
                : 'bg-slate-900/80 border-white/20 text-gray-400 opacity-60 scale-95'
            }`}
          >
            <span className="text-xl sm:text-2xl">👟</span>
            <span>GAUCHE</span>
          </button>

          {/* PÉDALE DROITE */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTap('right');
            }}
            className={`flex-1 max-w-[200px] py-4 sm:py-5 rounded-2xl sm:rounded-3xl border-3 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-2xl active:scale-95 transition-all cursor-pointer ${
              expectedFoot === 'right'
                ? 'bg-linear-to-r from-orange-500 to-red-600 border-amber-300 text-white shadow-[0_0_25px_rgba(249,115,22,0.7)] scale-105 animate-pulse'
                : 'bg-slate-900/80 border-white/20 text-gray-400 opacity-60 scale-95'
            }`}
          >
            <span>DROITE</span>
            <span className="text-xl sm:text-2xl">👟</span>
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 🏆 PODIUM OFFICIEL À L'ARRIVÉE                                       */}
      {/* ==================================================================== */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md z-40 text-white p-4 animate-fade-in">
          <div className="w-full max-w-sm epic-container rounded-3xl p-5 text-center space-y-3.5 border-2 border-[#D4AF37] shadow-2xl">
            <div className="text-4xl animate-bounce">
              {myRank === 1 ? '🥇🏆' : myRank === 2 ? '🥈' : myRank === 3 ? '🥉' : '🏁'}
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#FFD700] uppercase tracking-wider">
                {myRank === 1 ? 'VICTOIRE OLYMPIQUE !' : 'SPRINT 300M TERMINÉ !'}
              </h2>
              <p className="text-xs text-gray-300">
                Vous terminez à la <b className="text-amber-400">{myRank}e place</b> en{' '}
                <b className="text-emerald-400">{elapsedTime.toFixed(2)}s</b>
              </p>
            </div>

            {/* Tableau d'arrivée officiel */}
            <div className="space-y-1.5 pt-1 text-left">
              {podiumRunners.map((runner) => (
                <div
                  key={runner.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                    runner.isMe
                      ? 'bg-amber-500/20 border-[#FFD700] text-white font-black'
                      : 'bg-black/50 border-white/10 text-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm">
                      {runner.rank === 1 ? '🥇' : runner.rank === 2 ? '🥈' : runner.rank === 3 ? '🥉' : `#${runner.rank}`}
                    </span>
                    <span className="text-base">{runner.avatar}</span>
                    <span className="truncate max-w-[110px]" style={{ color: runner.color }}>
                      {runner.name}
                    </span>
                    {runner.isMe && (
                      <span className="px-1 py-0.5 rounded bg-amber-400 text-black text-[9px] font-black">
                        VOUS
                      </span>
                    )}
                  </div>
                  <div className="text-right font-mono font-bold">
                    <div className="text-emerald-400">{runner.time.toFixed(2)}s</div>
                    <div className="text-[10px] text-gray-400">+{runner.score} pts</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
