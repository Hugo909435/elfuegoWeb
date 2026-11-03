import React, { useEffect, useRef, useState } from 'react';
import { Player } from '../../types/game';

interface ColorHuntProps {
  players: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  onFinish: (score: number) => void;
}

// ============================================================================
// Couleurs officielles franches et identifiables (objets du quotidien)
// ============================================================================
export interface ColorPaletteEntry {
  name: string;
  hex: string;
  emoji?: string;
}

export const COLOR_PALETTE: ColorPaletteEntry[] = [
  { name: 'Rouge',     hex: '#FF1744', emoji: '🔴' },
  { name: 'Bleu',      hex: '#2979FF', emoji: '🔵' },
  { name: 'Vert',      hex: '#00E676', emoji: '🟢' },
  { name: 'Jaune',     hex: '#FFEA00', emoji: '🟡' },
  { name: 'Orange',    hex: '#FF6D00', emoji: '🟠' },
  { name: 'Rose',      hex: '#F50057', emoji: '🌸' },
  { name: 'Violet',    hex: '#D500F9', emoji: '🟣' },
  { name: 'Blanc',     hex: '#FFFFFF', emoji: '⚪' },
  { name: 'Noir',      hex: '#111111', emoji: '⚫' },
  { name: 'Marron',    hex: '#795548', emoji: '🟤' },
  { name: 'Bleu Ciel', hex: '#00E5FF', emoji: '🩵' },
  { name: 'Gris',      hex: '#9E9E9E', emoji: '🩶' },
];

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

export function rgbToCss([r, g, b]: [number, number, number]): string {
  return `rgb(${r}, ${g}, ${b})`;
}

// ---------- Mathématiques de couleurs : sRGB → CIE Lab (D65) ----------
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  let red = r / 255;
  let green = g / 255;
  let blue = b / 255;
  const inv = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  red = inv(red);
  green = inv(green);
  blue = inv(blue);

  let x = red * 0.4124564 + green * 0.3575761 + blue * 0.1804375;
  let y = red * 0.2126729 + green * 0.7151522 + blue * 0.072175;
  let z = red * 0.0193339 + green * 0.119192 + blue * 0.9503041;

  x /= 0.95047;
  y /= 1.0;
  z /= 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const deg2rad = (d: number) => (d * Math.PI) / 180;
function hueAngle(b: number, ap: number) {
  if (b === 0 && ap === 0) return 0;
  const h = (Math.atan2(b, ap) * 180) / Math.PI;
  return h >= 0 ? h : h + 360;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      case b:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }
  return { h, s, l };
}

// ---------- Métrique perceptuelle CIEDE2000 (kL = 2 adapté caméra smartphone) ----------
export function deltaE2000(
  lab1: [number, number, number],
  lab2: [number, number, number],
  kL: number = 2
): number {
  const [L1, a1, b1] = lab1;
  const [L2, a2, b2] = lab2;
  const kC = 1, kH = 1;

  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cbar = (C1 + C2) / 2;
  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));

  const a1p = (1 + G) * a1;
  const a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h1p = hueAngle(b1, a1p);
  const h2p = hueAngle(b2, a2p);

  const dLp = L2 - L1;
  const dCp = C2p - C1p;

  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(deg2rad(dhp) / 2);

  const Lbarp = (L1 + L2) / 2;
  const Cbarp = (C1p + C2p) / 2;

  let hbarp: number;
  if (C1p * C2p === 0) {
    hbarp = h1p + h2p;
  } else if (Math.abs(h1p - h2p) > 180) {
    hbarp = (h1p + h2p + 360) / 2;
  } else {
    hbarp = (h1p + h2p) / 2;
  }

  const T =
    1 -
    0.17 * Math.cos(deg2rad(hbarp - 30)) +
    0.24 * Math.cos(deg2rad(2 * hbarp)) +
    0.32 * Math.cos(deg2rad(3 * hbarp + 6)) -
    0.2 * Math.cos(deg2rad(4 * hbarp - 63));

  const dtheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2));
  const Cbarp7 = Math.pow(Cbarp, 7);
  const Rc = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + Math.pow(25, 7)));
  const Sl = 1 + (0.015 * Math.pow(Lbarp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbarp - 50, 2));
  const Sc = 1 + 0.045 * Cbarp;
  const Sh = 1 + 0.015 * Cbarp * T;
  const Rt = -Math.sin(deg2rad(2 * dtheta)) * Rc;

  return Math.sqrt(
    Math.pow(dLp / (kL * Sl), 2) +
      Math.pow(dCp / (kC * Sc), 2) +
      Math.pow(dHp / (kH * Sh), 2) +
      Rt * (dCp / (kC * Sc)) * (dHp / (kH * Sh)),
  );
}

// Calcul du score adapté aux photos prises en conditions réelles (éclairage domestique)
export function scoreFromDeltaE(
  dE: number,
  targetRgb?: [number, number, number],
  capturedRgb?: [number, number, number]
): { points: number; rating: string } {
  if (targetRgb && capturedRgb) {
    const hslTarget = rgbToHsl(...targetRgb);
    const hslCaptured = rgbToHsl(...capturedRgb);
    let dh = Math.abs(hslTarget.h - hslCaptured.h);
    if (dh > 180) dh = 360 - dh;

    const isTargetChromatic = hslTarget.s > 0.25 && hslTarget.l > 0.12 && hslTarget.l < 0.88;
    const isTargetAchromatic = hslTarget.s <= 0.25;

    // Si cible chromatique (ex: Rouge, Bleu, Vert...) et photo complètement opposée en teinte (> 70°)
    if (isTargetChromatic && hslCaptured.s > 0.2 && dh > 70) {
      return { points: 0, rating: 'Mauvaise couleur ❌' };
    }

    // Si cible blanche/noire et photo trop saturée
    if (isTargetAchromatic && hslCaptured.s > 0.55 && dE > 40) {
      return { points: 0, rating: 'Trop coloré ❌' };
    }
  }

  // Barème généreux et adapté aux caméras réelles (pièces éclairées à la lampe)
  if (dE < 14) {
    const pts = Math.round(95 + ((14 - dE) / 14) * 5);
    return { points: Math.min(100, Math.max(95, pts)), rating: 'Parfait ! 🎯' };
  }
  if (dE < 28) {
    const frac = (28 - dE) / 14;
    const pts = Math.round(80 + frac * 14);
    return { points: pts, rating: 'Excellent 🌟' };
  }
  if (dE < 45) {
    const frac = (45 - dE) / 17;
    const pts = Math.round(60 + frac * 19);
    return { points: pts, rating: 'Très bien 👍' };
  }
  if (dE < 65) {
    const frac = (65 - dE) / 20;
    const pts = Math.round(35 + frac * 24);
    return { points: pts, rating: 'Pas mal 🙂' };
  }
  if (dE < 85) {
    const frac = (85 - dE) / 20;
    const pts = Math.round(15 + frac * 19);
    return { points: pts, rating: 'Moyen 😐' };
  }
  return { points: 0, rating: 'Trop éloigné ❌' };
}

const TOTAL_ROUNDS = 5;
const ROUND_TIME = 30;

interface RoundHistory {
  round: number;
  target: ColorPaletteEntry;
  capturedRgb: [number, number, number];
  photoDataUrl?: string;
  deltaE: number;
  points: number;
  rating: string;
}

interface PlayerRoundScore {
  playerId: string;
  name: string;
  color: string;
  isMe: boolean;
  done: boolean;
  score: number;
  deltaE?: number;
  capturedRgb?: [number, number, number];
}

export const ColorHuntGame: React.FC<ColorHuntProps> = ({
  players,
  myPlayerId,
  isTvMode = false,
  onFinish,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [phase, setPhase] = useState<'rules' | 'reveal' | 'aiming' | 'result' | 'ended'>('rules');
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [target, setTarget] = useState<ColorPaletteEntry>(COLOR_PALETTE[0]); // Rouge
  const [revealCountdown, setRevealCountdown] = useState<number>(3);
  const [timerLeft, setTimerLeft] = useState<number>(ROUND_TIME);
  const [liveColorRgb, setLiveColorRgb] = useState<[number, number, number]>([128, 128, 128]);
  const [hasCamera, setHasCamera] = useState<boolean>(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState<boolean>(false);

  const [myHistory, setMyHistory] = useState<RoundHistory[]>([]);
  const [totalScore, setTotalScore] = useState<number>(0);
  const [currentResult, setCurrentResult] = useState<RoundHistory | null>(null);
  const [playerScores, setPlayerScores] = useState<PlayerRoundScore[]>([]);

  const gameRef = useRef<{
    round: number;
    roundStartTime: number;
    totalScore: number;
    currentResult: RoundHistory | null;
    shuffledTargets: ColorPaletteEntry[];
    stream: MediaStream | null;
    isAiming: boolean;
    rafId: number | null;
    hasReported: boolean;
  }>({
    round: 1,
    roundStartTime: 0,
    totalScore: 0,
    currentResult: null,
    shuffledTargets: [],
    stream: null,
    isAiming: false,
    rafId: null,
    hasReported: false,
  });

  // Démarrage du flux vidéo si supporté (localhost / HTTPS)
  const startCamera = async (): Promise<boolean> => {
    if (isTvMode) return true;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setHasCamera(false);
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      }).catch(() => navigator.mediaDevices.getUserMedia({ video: true, audio: false }));

      gameRef.current.stream = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', '');
        videoRef.current.muted = true;
        await videoRef.current.play();
      }
      setHasCamera(true);
      return true;
    } catch {
      setHasCamera(false);
      return false;
    }
  };

  // Arrêt caméra au démontage
  useEffect(() => {
    return () => {
      if (gameRef.current.stream) {
        gameRef.current.stream.getTracks().forEach((t) => t.stop());
      }
      if (gameRef.current.rafId) {
        cancelAnimationFrame(gameRef.current.rafId);
      }
    };
  }, []);

  // Échantillonnage de la couleur centrale en temps réel (si flux vidéo actif)
  useEffect(() => {
    let active = true;

    const sampleLoop = () => {
      if (!active) return;
      if (phase === 'aiming' && hasCamera && videoRef.current && sampleCanvasRef.current) {
        const video = videoRef.current;
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw > 0 && vh > 0) {
          const side = Math.min(vw, vh) * 0.15;
          const sx = (vw - side) / 2;
          const sy = (vh - side) / 2;
          const canvas = sampleCanvasRef.current;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, sx, sy, side, side, 0, 0, 32, 32);
            const imgData = ctx.getImageData(0, 0, 32, 32).data;
            let r = 0, g = 0, b = 0;
            const n = imgData.length / 4;
            for (let i = 0; i < imgData.length; i += 4) {
              r += imgData[i];
              g += imgData[i + 1];
              b += imgData[i + 2];
            }
            const avg: [number, number, number] = [
              Math.round(r / n),
              Math.round(g / n),
              Math.round(b / n),
            ];
            setLiveColorRgb(avg);
          }
        }
      }
      gameRef.current.rafId = requestAnimationFrame(sampleLoop);
    };

    gameRef.current.rafId = requestAnimationFrame(sampleLoop);
    return () => {
      active = false;
      if (gameRef.current.rafId) cancelAnimationFrame(gameRef.current.rafId);
    };
  }, [phase, hasCamera]);

  // Initialisation du jeu
  const handleStartGame = async () => {
    await startCamera();

    // Sélectionner des couleurs aléatoires sans répétition
    const shuffled = [...COLOR_PALETTE].sort(() => Math.random() - 0.5).slice(0, TOTAL_ROUNDS);
    gameRef.current.shuffledTargets = shuffled;
    gameRef.current.round = 1;
    gameRef.current.totalScore = 0;
    setTotalScore(0);
    setMyHistory([]);
    startRoundReveal(1, shuffled[0]);
  };

  // Phase 1 : Reveal de la couleur avec décompte
  const startRoundReveal = (roundNum: number, targetColor: ColorPaletteEntry) => {
    setCurrentRound(roundNum);
    setTarget(targetColor);
    setPhase('reveal');
    setRevealCountdown(3);
    setIsProcessingPhoto(false);

    // Initialiser les scores des joueurs/bots pour cette manche
    const roundPlayers: PlayerRoundScore[] = (players.length > 0 ? players : [
      { id: myPlayerId || 'p1', name: 'Toi', color: '#4ade80', isBot: false },
      { id: 'b1', name: 'Maya', color: '#ec4899', isBot: true },
      { id: 'b2', name: 'Lucas', color: '#3b82f6', isBot: true },
      { id: 'b3', name: 'Néo', color: '#f59e0b', isBot: true },
    ]).map((p) => ({
      playerId: p.id,
      name: p.name,
      color: p.color || '#4ade80',
      isMe: p.id === myPlayerId,
      done: false,
      score: 0,
    }));
    setPlayerScores(roundPlayers);

    let count = 3;
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setRevealCountdown(count);
      } else {
        clearInterval(interval);
        startAiming(roundNum, targetColor);
      }
    }, 1000);
  };

  // Phase 2 : Recherche de la couleur (30s)
  const startAiming = (roundNum: number, targetColor: ColorPaletteEntry) => {
    setPhase('aiming');
    setTimerLeft(ROUND_TIME);
    gameRef.current.roundStartTime = performance.now();
    gameRef.current.isAiming = true;

    // Simulation des bots
    const botIds = playerScores.filter((p) => !p.isMe).map((p) => p.playerId);
    botIds.forEach((bId) => {
      const snapDelay = 5 + Math.random() * 20;
      setTimeout(() => {
        if (!gameRef.current.isAiming) return;
        const targetRgb = hexToRgb(targetColor.hex);
        const noise = (Math.random() - 0.5) * 50;
        const botRgb: [number, number, number] = [
          Math.min(255, Math.max(0, Math.round(targetRgb[0] + noise))),
          Math.min(255, Math.max(0, Math.round(targetRgb[1] + noise * 0.8))),
          Math.min(255, Math.max(0, Math.round(targetRgb[2] - noise * 0.9))),
        ];
        const labTarget = rgbToLab(...targetRgb);
        const labBot = rgbToLab(...botRgb);
        const dE = deltaE2000(labTarget, labBot);
        const { points: basePts } = scoreFromDeltaE(dE, targetRgb, botRgb);
        const speedBonus = Math.round(Math.max(0, 1 - snapDelay / 30) * (basePts / 100) * 10);
        const finalBotScore = Math.round(basePts * 0.9) + speedBonus;

        setPlayerScores((prev) =>
          prev.map((p) =>
            p.playerId === bId
              ? { ...p, done: true, score: finalBotScore, deltaE: dE, capturedRgb: botRgb }
              : p
          )
        );
      }, snapDelay * 1000);
    });
  };

  // Timer de recherche
  useEffect(() => {
    if (phase !== 'aiming') return;
    const interval = setInterval(() => {
      setTimerLeft((t) => {
        if (t <= 1) {
          clearInterval(interval);
          // Temps écoulé sans prise de photo
          handleFinishCapture([128, 128, 128], undefined);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Validation et calcul du score à partir de la photo
  const handleFinishCapture = (chosenRgb: [number, number, number], photoDataUrl?: string) => {
    if (phase !== 'aiming') return;
    gameRef.current.isAiming = false;

    const elapsed = (performance.now() - gameRef.current.roundStartTime) / 1000;
    const targetRgb = hexToRgb(target.hex);
    const targetLab = rgbToLab(...targetRgb);
    const capturedLab = rgbToLab(...chosenRgb);
    const dE = deltaE2000(targetLab, capturedLab);
    const { points: colorScore, rating } = scoreFromDeltaE(dE, targetRgb, chosenRgb);

    // Jusqu'à 90 pts couleur + jusqu'à 10 pts rapidité
    const colorPts = Math.round(colorScore * 0.9);
    const speedFrac = Math.max(0, 1 - elapsed / ROUND_TIME);
    const colorFrac = colorScore / 100;
    const speedPts = Math.round(speedFrac * colorFrac * 10);
    const roundPts = colorPts + speedPts;

    const roundData: RoundHistory = {
      round: currentRound,
      target,
      capturedRgb: chosenRgb,
      photoDataUrl,
      deltaE: dE,
      points: roundPts,
      rating,
    };

    const newTotal = gameRef.current.totalScore + roundPts;
    gameRef.current.totalScore = newTotal;
    setTotalScore(newTotal);
    setCurrentResult(roundData);
    setMyHistory((prev) => [...prev, roundData]);

    setPlayerScores((prev) =>
      prev.map((p) =>
        p.isMe
          ? { ...p, done: true, score: roundPts, deltaE: dE, capturedRgb: chosenRgb }
          : p
      )
    );

    setIsProcessingPhoto(false);
    setPhase('result');
  };

  // Prise de vue depuis le flux vidéo actif
  const handleCaptureFromVideo = () => {
    if (!videoRef.current || !photoCanvasRef.current) {
      handleFinishCapture(liveColorRgb);
      return;
    }
    const video = videoRef.current;
    const canvas = photoCanvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    let photoDataUrl: string | undefined = undefined;
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      try {
        photoDataUrl = canvas.toDataURL('image/jpeg', 0.85);
      } catch {
        // ignore
      }
    }
    handleFinishCapture(liveColorRgb, photoDataUrl);
  };

  // Traitement d'une photo prise avec l'appareil photo du téléphone (input capture="environment")
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingPhoto(true);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const canvas = photoCanvasRef.current || document.createElement('canvas');
        canvas.width = img.naturalWidth || 600;
        canvas.height = img.naturalHeight || 600;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          // Échantillonner les 25% centraux de la photo
          const side = Math.min(canvas.width, canvas.height) * 0.25;
          const sx = (canvas.width - side) / 2;
          const sy = (canvas.height - side) / 2;
          const imgData = ctx.getImageData(sx, sy, Math.floor(side), Math.floor(side)).data;
          let r = 0, g = 0, b = 0;
          const n = imgData.length / 4;
          for (let i = 0; i < imgData.length; i += 4) {
            r += imgData[i];
            g += imgData[i + 1];
            b += imgData[i + 2];
          }
          const avgRgb: [number, number, number] = [
            Math.round(r / n),
            Math.round(g / n),
            Math.round(b / n),
          ];
          handleFinishCapture(avgRgb, dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Actionneur principal pour prendre la photo (Appareil photo natif ou flux vidéo)
  const triggerTakePhoto = () => {
    if (hasCamera && videoRef.current) {
      handleCaptureFromVideo();
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleNextRound = () => {
    if (currentRound < TOTAL_ROUNDS) {
      const nextR = currentRound + 1;
      const nextTarget = gameRef.current.shuffledTargets[nextR - 1];
      startRoundReveal(nextR, nextTarget);
    } else {
      setPhase('ended');
      if (!gameRef.current.hasReported) {
        gameRef.current.hasReported = true;
        setTimeout(() => {
          onFinish(gameRef.current.totalScore);
        }, 3200);
      }
    }
  };

  // Si mode TV direct
  useEffect(() => {
    if (isTvMode && phase === 'rules') {
      handleStartGame();
    }
  }, [isTvMode]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden touch-manipulation bg-[#0a0a0f] text-white font-['Trebuchet_MS',system-ui,sans-serif]">
      {/* Input natif d'appareil photo (fonctionne partout, même sans HTTPS sur smartphone) */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Flux vidéo plein écran si caméra streaming disponible */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`fixed inset-0 w-full h-full object-cover bg-[#111] ${hasCamera ? 'block' : 'hidden'}`}
      />

      {/* Vue de recherche photographique quand pas de flux vidéo direct */}
      {!hasCamera && phase === 'aiming' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a] via-[#1a102f] to-[#070710] flex flex-col items-center justify-center p-6 z-10 text-center">
          {/* Halo néon pulsant de la couleur cible */}
          <div
            className="w-44 h-44 rounded-full blur-3xl opacity-40 animate-pulse pointer-events-none absolute"
            style={{ backgroundColor: target.hex }}
          />

          <div className="relative z-10 flex flex-col items-center max-w-sm">
            <div className="text-5xl mb-3 drop-shadow-md">{target.emoji || '📸'}</div>
            <div className="text-xs font-black uppercase tracking-widest text-amber-400 mb-1">
              Mission photo en cours
            </div>
            <h2 className="text-2xl font-black text-white mb-3">
              Trouve un objet <span className="uppercase" style={{ color: target.hex }}>{target.name}</span> !
            </h2>

            {/* Échantillon géant de la couleur cible */}
            <div
              className="w-24 h-24 rounded-3xl border-4 border-white/80 shadow-[0_10px_35px_rgba(0,0,0,0.6)] mb-4 flex items-center justify-center"
              style={{ backgroundColor: target.hex }}
            >
              <span className="text-3xl drop-shadow">{target.emoji}</span>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed mb-6">
              Regarde autour de toi (vêtement, livre, boîte, meuble, tasse...) et prends-le en photo avec ton appareil !
            </p>

            {/* Gros bouton d'ouverture de l'appareil photo */}
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessingPhoto}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-lg uppercase tracking-wider shadow-[0_8px_30px_rgba(16,185,129,0.5)] active:scale-95 transition-all flex items-center justify-center gap-3"
            >
              <span className="text-2xl">📸</span>
              <span>{isProcessingPhoto ? 'Analyse de la photo…' : 'Prendre la photo'}</span>
            </button>

            {/* Option secondaire pour choisir une photo de la galerie / fichier */}
            <button
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.removeAttribute('capture');
                  fileInputRef.current.click();
                  // Rétablir capture="environment" après
                  setTimeout(() => {
                    fileInputRef.current?.setAttribute('capture', 'environment');
                  }, 500);
                }
              }}
              className="mt-4 text-[11px] text-gray-400 hover:text-white underline"
            >
              🖼️ Choisir une photo déjà enregistrée
            </button>
          </div>
        </div>
      )}

      {/* Réticule central de visée si flux vidéo direct */}
      {phase === 'aiming' && hasCamera && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[42vmin] h-[42vmin] rounded-[24px] border-4 border-white/90 shadow-[0_0_0_4000px_rgba(0,0,0,0.35)] pointer-events-none z-[5] flex items-center justify-center">
          <div className="absolute inset-[12px] rounded-[18px] border-2 border-dashed border-white/40" />
          <div className="relative w-14 h-14 rounded-full border-2 border-white/90 flex items-center justify-center shadow-lg">
            <div
              className="w-6 h-6 rounded-full border-2 border-white shadow-inner transition-colors duration-75"
              style={{ backgroundColor: rgbToCss(liveColorRgb) }}
            />
            <div className="absolute w-16 h-0.5 bg-white/70 pointer-events-none" />
            <div className="absolute h-16 w-0.5 bg-white/70 pointer-events-none" />
          </div>
        </div>
      )}

      {/* Pastille live sous le réticule (si flux vidéo direct) */}
      {phase === 'aiming' && hasCamera && (
        <div className="fixed top-[calc(50%+24vmin)] left-1/2 -translate-x-1/2 flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/80 border border-white/30 shadow-2xl z-[6] pointer-events-none">
          <span className="text-[10px] font-black uppercase text-gray-300">Couleur visée :</span>
          <div
            className="w-6 h-6 rounded-lg border-2 border-white/80 shadow-md transition-colors duration-75"
            style={{ backgroundColor: rgbToCss(liveColorRgb) }}
          />
        </div>
      )}

      {/* Canvas cachés pour échantillonnage et instantanés */}
      <canvas ref={sampleCanvasRef} className="hidden" />
      <canvas ref={photoCanvasRef} className="hidden" />

      {/* HUD en jeu (Manche, Cible, Timer, Barre Joueurs) */}
      {(phase === 'aiming' || phase === 'result') && (
        <div className="fixed top-0 left-0 right-0 flex flex-col z-10 pointer-events-none">
          {/* Bande des joueurs multijoueur */}
          <div className="w-full flex items-center justify-evenly px-4 py-2 bg-black/60 backdrop-blur-md border-b border-white/10 gap-3">
            {playerScores.map((p) => (
              <div key={p.playerId} className="flex flex-col items-center gap-1 min-w-[44px]">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm border-2 transition-all ${
                    p.done
                      ? 'border-emerald-400 bg-emerald-950/60 shadow-[0_0_10px_#4ade80]'
                      : 'border-white/30 bg-white/10'
                  }`}
                  style={{ color: p.color }}
                >
                  {p.name.slice(0, 1).toUpperCase()}
                </div>
                <span className="text-[10px] font-bold text-gray-300 truncate max-w-[48px]">
                  {p.name}
                </span>
                <div
                  className={`w-2 h-2 rounded-full transition-all ${
                    p.done ? 'bg-emerald-400 shadow-[0_0_6px_#4ade80]' : 'bg-white/20'
                  }`}
                />
              </div>
            ))}
          </div>

          {/* Ligne cible & Timer */}
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="flex items-center gap-3 bg-black/60 backdrop-blur-md border border-white/15 rounded-2xl px-3.5 py-2.5 flex-1 shadow-lg">
              <div
                className="w-11 h-11 rounded-xl border-2 border-white/80 shrink-0 shadow-md flex items-center justify-center text-xl"
                style={{ backgroundColor: target.hex }}
              >
                {target.emoji}
              </div>
              <div>
                <div className="text-[10px] text-gray-400 font-extrabold uppercase tracking-wider">
                  Couleur à photographier
                </div>
                <div className="text-base md:text-lg font-black text-white capitalize leading-tight">
                  {target.name}
                </div>
              </div>
            </div>

            <div className="bg-black/60 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-2 min-w-[68px] text-center shadow-lg">
              <div
                className={`text-2xl font-black leading-none ${
                  timerLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-amber-400'
                }`}
              >
                {timerLeft}
              </div>
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">
                {currentRound}/{TOTAL_ROUNDS}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Barre de temps animée */}
      {phase === 'aiming' && (
        <div className="fixed bottom-[116px] left-5 right-5 h-2 rounded-full bg-white/20 z-[8] overflow-hidden pointer-events-none">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-linear ${
              timerLeft <= 10 ? 'bg-red-500' : 'bg-emerald-400'
            }`}
            style={{ width: `${(timerLeft / ROUND_TIME) * 100}%` }}
          />
        </div>
      )}

      {/* Bouton Shutter si flux vidéo streaming actif */}
      {phase === 'aiming' && hasCamera && !isTvMode && (
        <div className="fixed left-0 right-0 bottom-6 flex flex-col items-center gap-2 z-[12]">
          <button
            onClick={triggerTakePhoto}
            className="w-20 h-20 rounded-full bg-white border-[6px] border-white/50 shadow-[0_6px_28px_rgba(0,0,0,0.5)] active:scale-90 transition-transform cursor-pointer flex items-center justify-center group"
            aria-label="Prendre la photo"
          >
            <div className="w-14 h-14 rounded-full border-2 border-black/20 bg-gradient-to-b from-white to-gray-200 group-hover:scale-95 transition-transform" />
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-[11px] text-white/70 hover:text-white bg-black/50 px-3 py-1 rounded-full border border-white/20"
          >
            📷 Ouvrir l'appareil photo complet
          </button>
        </div>
      )}

      {/* 1. Écran des Règles de départ */}
      {phase === 'rules' && (
        <div className="fixed inset-0 z-40 bg-[#08080e]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-4 animate-fade-in">
          <div className="text-5xl md:text-6xl animate-bounce">📸</div>
          <h1 className="text-3xl md:text-5xl font-black text-amber-400 tracking-wider">
            COLOR HUNT
          </h1>
          <p className="text-sm md:text-base text-gray-300 max-w-md leading-relaxed">
            Une couleur s'affiche à l'écran. Cherchez un objet de cette couleur autour de vous et <b>prenez-le en photo</b> avant la fin du chrono !
          </p>

          <div className="bg-amber-400/10 border border-amber-400/30 rounded-2xl p-4 max-w-md text-xs md:text-sm text-amber-300 leading-relaxed shadow-lg">
            🏆 <b>Calcul du score :</b> jusqu'à <b>90 pts</b> selon la ressemblance de la couleur prise en photo + jusqu'à <b>10 pts de bonus rapidité</b> !
          </div>

          <button
            onClick={handleStartGame}
            className="mt-2 px-10 py-4 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-base uppercase tracking-wider shadow-[0_8px_24px_rgba(124,92,255,0.4)] active:scale-95 transition-all"
          >
            C'est parti ! 🚀
          </button>
        </div>
      )}

      {/* 2. Écran Reveal couleur avant chaque manche (Countdown 3, 2, 1) */}
      {phase === 'reveal' && (
        <div className="fixed inset-0 z-50 bg-[#070710]/95 backdrop-blur-md flex flex-col items-center justify-center gap-5 p-6 animate-fade-in">
          <div className="text-xs md:text-sm font-extrabold uppercase tracking-widest text-gray-400">
            Manche {currentRound} / {TOTAL_ROUNDS}
          </div>

          <div
            className="w-32 h-32 md:w-40 md:h-40 rounded-3xl border-4 border-white/90 shadow-[0_12px_45px_rgba(0,0,0,0.6)] flex items-center justify-center text-6xl animate-pulse"
            style={{ backgroundColor: target.hex }}
          >
            {target.emoji}
          </div>

          <div className="text-4xl md:text-6xl font-black text-white capitalize text-center drop-shadow-lg tracking-wide">
            {target.name}
          </div>

          <div className="text-7xl md:text-9xl font-black text-amber-400 animate-bounce min-h-[1.2em]">
            {revealCountdown}
          </div>
        </div>
      )}

      {/* 3. Écran Résultat de manche */}
      {phase === 'result' && currentResult && (
        <div className="fixed inset-0 z-40 bg-[#08080e]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-4 overflow-y-auto animate-fade-in">
          {/* Photo prise par le joueur */}
          {currentResult.photoDataUrl ? (
            <div className="relative">
              <img
                src={currentResult.photoDataUrl}
                alt="Photo capturée"
                className="w-48 h-48 md:w-56 md:h-56 object-cover rounded-2xl border-3 border-white/40 shadow-2xl"
              />
              {/* Viseur indiquant où la couleur a été mesurée */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 rounded-full border-2 border-white/80 shadow-[0_0_10px_rgba(0,0,0,0.6)] flex items-center justify-center">
                  <div
                    className="w-4 h-4 rounded-full border border-white shadow-inner"
                    style={{ backgroundColor: rgbToCss(currentResult.capturedRgb) }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div
              className="w-36 h-36 rounded-2xl border-3 border-white/30 shadow-2xl flex items-center justify-center text-4xl"
              style={{ backgroundColor: rgbToCss(currentResult.capturedRgb) }}
            >
              📷
            </div>
          )}

          {/* Comparaison côte à côte */}
          <div className="flex gap-4 items-center">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Cible demandée
              </span>
              <div
                className="w-20 h-14 rounded-xl border-2 border-white/70 shadow-md flex items-center justify-center text-lg"
                style={{ backgroundColor: currentResult.target.hex }}
              >
                {currentResult.target.emoji}
              </div>
              <span className="text-xs font-bold text-white capitalize">{currentResult.target.name}</span>
            </div>

            <span className="text-xl font-black text-gray-500">VS</span>

            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Ta photo
              </span>
              <div
                className="w-20 h-14 rounded-xl border-2 border-white/70 shadow-md"
                style={{ backgroundColor: rgbToCss(currentResult.capturedRgb) }}
              />
              <span className="text-xs font-bold text-white font-mono">
                {rgbToCss(currentResult.capturedRgb)}
              </span>
            </div>
          </div>

          <div className="text-2xl md:text-3xl font-black text-white">
            {currentResult.rating}
          </div>

          <div
            className={`text-3xl md:text-4xl font-black ${
              currentResult.points === 0 ? 'text-red-400' : 'text-amber-400'
            }`}
          >
            {currentResult.points === 0 ? '0 pt' : `+${currentResult.points} pts`}
          </div>

          {/* Classement de la manche */}
          <div className="w-full max-w-sm bg-white/5 border border-white/10 rounded-2xl p-3 space-y-1.5 text-left text-xs">
            <div className="text-[10px] font-black text-gray-400 uppercase tracking-wider text-center mb-1">
              Résultats de la manche
            </div>
            {[...playerScores]
              .sort((a, b) => b.score - a.score)
              .map((p, idx) => (
                <div
                  key={p.playerId}
                  className={`flex items-center justify-between px-3 py-1.5 rounded-xl ${
                    p.isMe ? 'bg-amber-400/20 border border-amber-400/40 font-bold' : 'bg-black/30'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="font-bold text-gray-400">{idx + 1}.</span>
                    <span style={{ color: p.color }}>{p.name}</span>
                    {p.isMe && <span className="text-[10px] text-amber-300 font-normal">(toi)</span>}
                  </span>
                  <span className="font-black text-amber-400">+{p.score} pts</span>
                </div>
              ))}
          </div>

          <button
            onClick={handleNextRound}
            className="px-8 py-3.5 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-base uppercase tracking-wider shadow-lg active:scale-95 transition-all"
          >
            {currentRound < TOTAL_ROUNDS ? 'Manche suivante →' : 'Résultats finaux 🏆'}
          </button>
        </div>
      )}

      {/* 4. Écran Fin de partie (Podium + Galerie de photos) */}
      {phase === 'ended' && (
        <div className="fixed inset-0 z-50 bg-[#08080e]/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center gap-4 overflow-y-auto animate-fade-in">
          <div className="text-6xl animate-bounce">🏆</div>
          <h1 className="text-3xl md:text-5xl font-black text-amber-400">
            PARTIE TERMINÉE !
          </h1>

          <div className="text-4xl md:text-6xl font-black text-emerald-400">
            {totalScore} <span className="text-xl text-gray-300 font-normal">/ 500</span>
          </div>

          <p className="text-sm text-gray-300">
            Précision moyenne : {Math.round(totalScore / TOTAL_ROUNDS)} / 100
          </p>

          {/* Galerie des photos prises */}
          <div className="flex gap-2.5 justify-center flex-wrap max-w-md my-2">
            {myHistory.map((h, i) => (
              <div key={i} className="flex flex-col items-center gap-1">
                <div
                  className="w-14 h-14 rounded-xl border border-white/30 shadow-md flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: rgbToCss(h.capturedRgb) }}
                >
                  {h.photoDataUrl ? (
                    <img src={h.photoDataUrl} alt={`M${i + 1}`} className="w-full h-full object-cover" />
                  ) : (
                    <span>{h.target.emoji || '📷'}</span>
                  )}
                </div>
                <span className="text-[10px] font-bold text-amber-400">+{h.points}</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-gray-400 animate-pulse">
            Retour au plateau dans un instant…
          </p>
        </div>
      )}
    </div>
  );
};
