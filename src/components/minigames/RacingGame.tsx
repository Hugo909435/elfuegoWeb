import { MiniGameCountdown } from './MiniGameStage';
import React, { useEffect, useRef, useState } from 'react';
import { Player } from '../../types/game';

interface RacingGameProps {
  players: Player[];
  myPlayerId: string;
  isTraining?: boolean;
  isTvMode?: boolean;
  mapIndex?: number;
  onFinish: (score: number) => void;
}

// ----------------------------------------------------------------------------
// Types & Structures
// ----------------------------------------------------------------------------
interface TrackTheme {
  ground: string;
  road: string;
  edge: string;
  edge2: string;
  line: string;
  deco: 'tree' | 'cactus' | 'pine';
  card: string;
}

interface ObstacleDef {
  frac: number;
  lane: number;
  type: string;
}

interface CircuitMap {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  mode: 'eight' | 'waypoints';
  scale: number;
  trackW: number;
  theme: TrackTheme;
  waypoints?: [number, number][];
  fences?: boolean;
  obstacles?: ObstacleDef[];
}

interface ObstacleInstance {
  x: number;
  y: number;
  r: number;
  type: string;
  solid: boolean;
  slow: number;
  drifty: boolean;
}

interface Crossing {
  i: number;
  j: number;
  over: number;
  x: number;
  y: number;
}

interface BuiltTrack {
  map: CircuitMap;
  pts: [number, number][];
  N: number;
  dirs: [number, number, number][];
  curv: number[];
  len: number;
  avgSeg: number;
  half: number;
  crossings: Crossing[];
  deco: [number, number, number][];
  obstacles: ObstacleInstance[];
  startDir: number;
  theme: TrackTheme;
}

interface Racer {
  idx: number;
  lane: number;
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  drawAngle: number;
  v: number;
  vx: number;
  vy: number;
  lap: number;
  t: number;
  prevNear: number;
  accum: number;
  finished: boolean;
  finishTime: number;
  latOff: number;
  collSlow: number;
  iceTimer: number;
  drifting: boolean;
  isMe: boolean;
  baseSpeed: number;
  hadSkid?: boolean;
  skL?: { x: number; y: number };
  skR?: { x: number; y: number };
}

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

// ----------------------------------------------------------------------------
// Constantes & Définitions des 3 Circuits officiels d'El Muerto
// ----------------------------------------------------------------------------
const LANE_PX = 30;
const LAPS = 2;
const PLAYER_MAX = 470;
const PLAYER_ACCEL = 430;
const OFFROAD_MAX = 150;
const OFFROAD_DRAG = 760;
const TURN_RATE = 3.35;
const ZOOM = 0.74;
const CAR_RADIUS = 17;
const SKID_LIFE = 5.0;
const MAX_WHEEL = (135 * Math.PI) / 180;

const PALETTE = [
  '#4ade80', '#ef4444', '#3b82f6', '#f59e0b',
  '#a855f7', '#ec4899', '#14b8a6', '#f97316',
];
const MP_LANES = [-1.2, -0.4, 0.4, 1.2, -1.2, -0.4, 0.4, 1.2];

const MAPS: CircuitMap[] = [
  {
    id: 'prairie',
    name: 'Prairie',
    emoji: '🌳',
    desc: 'Le grand 8 ! Une grande boucle et une petite, reliées par un pont central.',
    mode: 'eight',
    scale: 2.5,
    trackW: 150,
    theme: {
      ground: '#1f5a2e',
      road: '#33373f',
      edge: '#e23b3b',
      edge2: '#ffffff',
      line: 'rgba(255,220,90,0.6)',
      deco: 'tree',
      card: '#1f5a2e',
    },
    fences: true,
    obstacles: [
      { frac: 0.15, lane: 0.3, type: 'oil' },
      { frac: 0.45, lane: -0.2, type: 'mud' },
      { frac: 0.75, lane: 0.1, type: 'oil' },
    ],
  },
  {
    id: 'desert',
    name: 'Désert',
    emoji: '🏜️',
    desc: 'Un grand circuit en serpentin : longues lignes droites et larges virages en épingle dans le sable.',
    mode: 'waypoints',
    scale: 1,
    trackW: 162,
    theme: {
      ground: '#c8a85a',
      road: '#3a352e',
      edge: '#b9863f',
      edge2: '#efe2bf',
      line: 'rgba(255,255,255,0.5)',
      deco: 'cactus',
      card: '#c8a85a',
    },
    waypoints: [
      [-750, -1200], [-609, -1200], [-468, -1200], [-327, -1200], [-186, -1200], [-45, -1200],
      [95, -1200], [236, -1200], [377, -1200], [518, -1200], [659, -1200], [800, -1200],
      [937, -1176], [1057, -1106], [1146, -1000], [1194, -869], [1194, -731], [1146, -600],
      [1057, -494], [937, -424], [800, -400],
      [663, -400], [525, -400], [388, -400], [250, -400], [113, -400], [-25, -400],
      [-162, -400], [-300, -400],
      [-437, -376], [-557, -306], [-646, -200], [-694, -69], [-694, 69], [-646, 200],
      [-557, 306], [-437, 376], [-300, 400],
      [-162, 400], [-25, 400], [113, 400], [250, 400], [388, 400], [525, 400], [663, 400], [800, 400],
      [937, 424], [1057, 494], [1146, 600], [1194, 731], [1194, 869], [1146, 1000],
      [1057, 1106], [937, 1176], [800, 1200],
      [659, 1200], [518, 1200], [377, 1200], [236, 1200], [95, 1200], [-45, 1200],
      [-186, 1200], [-327, 1200], [-468, 1200], [-609, 1200], [-750, 1200],
      [-903, 1170], [-1033, 1083], [-1120, 953],
      [-1150, 800], [-1150, 655], [-1150, 509], [-1150, 364], [-1150, 218], [-1150, 73],
      [-1150, -73], [-1150, -218], [-1150, -364], [-1150, -509], [-1150, -655], [-1150, -800],
      [-1120, -953], [-1033, -1083], [-903, -1170],
    ],
    fences: true,
    obstacles: [
      { frac: 0.22, lane: 0.2, type: 'rock' },
      { frac: 0.58, lane: -0.3, type: 'sand' },
    ],
  },
  {
    id: 'neige',
    name: 'Neige',
    emoji: '❄️',
    desc: 'Grande boucle bosselée en haut, petite boucle en bas, reliées par un pont glissant. Plaques de glace et bonhommes de neige.',
    mode: 'waypoints',
    scale: 2.1,
    trackW: 150,
    theme: {
      ground: '#e6edf5',
      road: '#3c4350',
      edge: '#9bb6d6',
      edge2: '#ffffff',
      line: 'rgba(180,210,255,0.7)',
      deco: 'pine',
      card: '#aac4e0',
    },
    waypoints: [
      [-216, -53], [-420, -72], [-564, -77],
      [-660, -82], [-735, -125], [-750, -180], [-700, -230], [-600, -255],
      [-480, -265], [-360, -280], [-250, -260],
      [-108, -221], [-19, -254], [67, -278], [180, -245], [293, -202],
      [420, -226], [523, -202], [590, -101], [581, -12], [480, 24],
      [348, 19], [235, 5], [163, 5],
      [72, 67], [-36, 91], [-180, 132], [-240, 228], [-156, 317],
      [-12, 336], [115, 293], [168, 187], [149, 101],
      [72, 0], [-48, -29],
    ],
    fences: true,
    obstacles: [
      { frac: 0.18, lane: 0.2, type: 'ice' },
      { frac: 0.42, lane: -0.2, type: 'ice' },
      { frac: 0.68, lane: 0.1, type: 'snowman' },
      { frac: 0.88, lane: -0.3, type: 'ice' },
    ],
  },
];

function obsProps(type: string) {
  switch (type) {
    case 'mud': return { solid: false, slow: 0.42, drifty: false, r: 58 };
    case 'sand': return { solid: false, slow: 0.46, drifty: false, r: 64 };
    case 'oil': return { solid: false, slow: 0.55, drifty: true, r: 52 };
    case 'ice': return { solid: false, slow: 0.86, drifty: true, r: 66 };
    case 'rock': return { solid: true, slow: 1, drifty: false, r: 30 };
    case 'barrel': return { solid: true, slow: 1, drifty: false, r: 20 };
    case 'snowman': return { solid: true, slow: 1, drifty: false, r: 28 };
    case 'barrier': return { solid: true, slow: 1, drifty: false, r: 10 };
    default: return { solid: false, slow: 1, drifty: false, r: 30 };
  }
}

function catmull(p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number], t: number): [number, number] {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function centerlineFromWaypoints(wp: [number, number][], perSeg: number): [number, number][] {
  const pts: [number, number][] = [];
  const n = wp.length;
  for (let i = 0; i < n; i++) {
    const p0 = wp[(i - 1 + n) % n], p1 = wp[i], p2 = wp[(i + 1) % n], p3 = wp[(i + 2) % n];
    for (let s = 0; s < perSeg; s++) pts.push(catmull(p0, p1, p2, p3, s / perSeg));
  }
  return pts;
}

function centerlineEight(N: number): [number, number][] {
  const pts: [number, number][] = [];
  const A = 600, B = 400, e = 0.42;
  for (let k = 0; k < N; k++) {
    const t = (k / N) * Math.PI * 2;
    const d = 1 + Math.sin(t) * Math.sin(t);
    const s = 1 + e * Math.cos(t);
    pts.push([(A * Math.cos(t)) / d * s, ((B * 2 * Math.sin(t) * Math.cos(t)) / d) * s]);
  }
  return pts;
}

function segInt(a: [number, number], b: [number, number], c: [number, number], d: [number, number]): [number, number] | null {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [a[0] + t * rx, a[1] + t * ry];
  return null;
}

function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-9) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function buildTrackData(map: CircuitMap): BuiltTrack {
  let pts: [number, number][];
  if (map.mode === 'eight') {
    pts = centerlineEight(420).map((p) => [p[0] * map.scale, p[1] * map.scale]);
  } else {
    pts = centerlineFromWaypoints((map.waypoints || []).map((p) => [p[0] * map.scale, p[1] * map.scale]), 24);
  }
  const N = pts.length;
  const dirs: [number, number, number][] = [];
  let len = 0;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[(i + 1) % N];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    dirs.push([dx / l, dy / l, Math.atan2(dy, dx)]);
    len += l;
  }
  const curv: number[] = [];
  const look = 3;
  for (let i = 0; i < N; i++) {
    let d = dirs[(i + look) % N][2] - dirs[i][2];
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    curv.push(d);
  }
  const half = map.trackW / 2;

  // Croisements avec ponts
  const crossings: Crossing[] = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 5; j < N; j++) {
      if (i === 0 && j >= N - 5) continue;
      const p = segInt(pts[i], pts[(i + 1) % N], pts[j], pts[(j + 1) % N]);
      if (!p) continue;
      let dup = false;
      for (const c of crossings) {
        if (Math.hypot(c.x - p[0], c.y - p[1]) < 60) {
          dup = true;
          break;
        }
      }
      if (!dup) crossings.push({ i, j, over: j, x: p[0], y: p[1] });
    }
  }

  // Décorations
  const deco: [number, number, number][] = [];
  for (let i = 0; i < N; i += 7) {
    const nx = -dirs[i][1], ny = dirs[i][0];
    const side = i % 14 === 0 ? 1 : -1;
    const off = half + 64 + (i % 30);
    deco.push([pts[i][0] + nx * off * side, pts[i][1] + ny * off * side, 17 + (i % 3) * 6]);
  }

  // Obstacles
  const obstacles: ObstacleInstance[] = [];
  for (const o of map.obstacles || []) {
    const idx = Math.round(o.frac * N) % N;
    const nx = -dirs[idx][1], ny = dirs[idx][0];
    const p = obsProps(o.type);
    obstacles.push({
      x: pts[idx][0] + nx * o.lane * LANE_PX,
      y: pts[idx][1] + ny * o.lane * LANE_PX,
      type: o.type,
      ...p,
    });
  }

  // Barrières de clôture tout autour du circuit (points rouges infranchissables sans trous)
  if (map.fences !== false) {
    const off = half + 9;
    const step = 14.0;
    const bp = obsProps('barrier');

    for (const side of [-1, 1]) {
      const edgePts: [number, number][] = [];
      for (let i = 0; i < N; i++) {
        const nx = -dirs[i][1], ny = dirs[i][0];
        edgePts.push([pts[i][0] + nx * off * side, pts[i][1] + ny * off * side]);
      }

      let edgeLen = 0;
      const segLens: number[] = [];
      for (let i = 0; i < N; i++) {
        const p1 = edgePts[i], p2 = edgePts[(i + 1) % N];
        const sl = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
        segLens.push(sl);
        edgeLen += sl;
      }

      const numDots = Math.max(1, Math.round(edgeLen / step));
      const actualStep = edgeLen / numDots;

      let segIdx = 0;
      let distInSeg = 0.0;

      for (let dIdx = 0; dIdx < numDots; dIdx++) {
        const targetDist = dIdx * actualStep;
        while (segIdx < N && distInSeg + segLens[segIdx] < targetDist) {
          distInSeg += segLens[segIdx];
          segIdx++;
        }
        if (segIdx >= N) break;

        const sl = segLens[segIdx];
        const t = sl > 1e-6 ? (targetDist - distInSeg) / sl : 0;
        const p1 = edgePts[segIdx], p2 = edgePts[(segIdx + 1) % N];
        const px = p1[0] + (p2[0] - p1[0]) * t;
        const py = p1[1] + (p2[1] - p1[1]) * t;

        // Ne supprimer le plot que s'il empiète directement sur la route carrossable d'un AUTRE tronçon (croisement)
        let onOtherRoad = false;
        for (let k = 0; k < N; k++) {
          const trackDist = Math.min(Math.abs(k - segIdx), N - Math.abs(k - segIdx));
          if (trackDist < 35) continue;
          const k2 = (k + 1) % N;
          if (distToSegment(px, py, pts[k][0], pts[k][1], pts[k2][0], pts[k2][1]) < half - 2) {
            onOtherRoad = true;
            break;
          }
        }

        if (!onOtherRoad) {
          obstacles.push({ x: px, y: py, type: 'barrier', ...bp });
        }
      }
    }
  }

  return {
    map,
    pts,
    N,
    dirs,
    curv,
    len,
    avgSeg: len / N,
    half,
    crossings,
    deco,
    obstacles,
    startDir: dirs[0][2],
    theme: map.theme,
  };
}

export const RacingGame: React.FC<RacingGameProps> = ({
  players,
  myPlayerId,
  isTraining = false,
  isTvMode = false,
  mapIndex,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wheelContainerRef = useRef<HTMLDivElement | null>(null);
  const wheelRef = useRef<HTMLDivElement | null>(null);

  const initialMapIndex =
    typeof mapIndex === 'number' && mapIndex >= 0 && mapIndex < MAPS.length
      ? mapIndex
      : Math.floor(Math.random() * MAPS.length);

  // En entraînement (menu), on laisse le joueur choisir sa carte.
  // Sur le plateau (jeu de plateau ou TV), le choix de la carte est aléatoire et tous les joueurs sont dans la même course !
  const [selectedMapIndex, setSelectedMapIndex] = useState<number>(initialMapIndex);
  const [inCircuitSelect, setInCircuitSelect] = useState<boolean>(Boolean(isTraining));
  const [countdown, setCountdown] = useState<number>(3);
  const [myLap, setMyLap] = useState<number>(1);
  const [myPos, setMyPos] = useState<number>(1);
  const [raceTimeStr, setRaceTimeStr] = useState<string>('0.0');
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [zoneLeftActive, setZoneLeftActive] = useState<boolean>(false);
  const [zoneRightActive, setZoneRightActive] = useState<boolean>(false);
  const [toast, setToast] = useState<{ text: string; color: string } | null>(null);
  const [tvLeaderboard, setTvLeaderboard] = useState<
    { id: string; name: string; color: string; lap: number }[]
  >([]);
  const lastLeaderboardUpdateRef = useRef<number>(0);

  const showToast = (text: string, color = '#4ade80') => {
    setToast({ text, color });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 1400);
  };

  const gameRef = useRef<{
    state: 'select' | 'countdown' | 'playing' | 'ended';
    countdownTimer: number;
    raceTime: number;
    currentMapIdx: number;
    track: BuiltTrack | null;
    player: Racer | null;
    ais: Racer[];
    skidMarks: SkidMark[];
    sparks: Spark[];
    steer: number;
    keyLeft: boolean;
    keyRight: boolean;
    zoneLeft: boolean;
    zoneRight: boolean;
    wheelDrag: boolean;
    lastPointerAngle: number;
    hasReported: boolean;
  }>({
    state: isTraining ? 'select' : 'countdown',
    countdownTimer: 3,
    raceTime: 0,
    currentMapIdx: initialMapIndex,
    track: null,
    player: null,
    ais: [],
    skidMarks: [],
    sparks: [],
    steer: 0,
    keyLeft: false,
    keyRight: false,
    zoneLeft: false,
    zoneRight: false,
    wheelDrag: false,
    lastPointerAngle: 0,
    hasReported: false,
  });

  const startRaceWithMap = (mapIndex: number) => {
    setSelectedMapIndex(mapIndex);
    setInCircuitSelect(false);

    const g = gameRef.current;
    g.currentMapIdx = mapIndex;
    g.track = buildTrackData(MAPS[mapIndex]);
    g.state = 'countdown';
    g.countdownTimer = 3;
    g.raceTime = 0;
    g.skidMarks = [];
    g.sparks = [];
    g.steer = 0;
    g.hasReported = false;

    const T = g.track;
    const ang = T.startDir;
    const nx = -Math.sin(ang), ny = Math.cos(ang);

    const participantList = players.length > 0 ? players : [
      { id: myPlayerId || 'p1', name: 'Toi', color: '#4ade80', isBot: false },
      { id: 'b1', name: 'Rojo', color: '#ef4444', isBot: true },
      { id: 'b2', name: 'Azul', color: '#3b82f6', isBot: true },
      { id: 'b3', name: 'Oro', color: '#f59e0b', isBot: true },
    ];

    const racers: Racer[] = participantList.map((p, idx) => {
      const lane = MP_LANES[idx % MP_LANES.length];
      const isMe = !isTvMode && p.id === myPlayerId;
      const back = idx * 32;
      return {
        idx,
        lane,
        id: p.id,
        name: p.name,
        color: p.color || PALETTE[idx % PALETTE.length],
        x: T.pts[0][0] + nx * lane * LANE_PX - T.dirs[0][0] * back,
        y: T.pts[0][1] + ny * lane * LANE_PX - T.dirs[0][1] * back,
        angle: ang,
        drawAngle: ang,
        v: 0,
        vx: 0,
        vy: 0,
        lap: 0,
        t: 0,
        prevNear: 0,
        accum: 0,
        finished: false,
        finishTime: 0,
        latOff: 0,
        collSlow: 0,
        iceTimer: 0,
        drifting: false,
        isMe,
        baseSpeed: 410 + Math.random() * 30,
      };
    });

    g.player = racers.find((r) => r.isMe) || racers[0];
    g.ais = racers.filter((r) => r !== g.player);
  };

  useEffect(() => {
    // Si on est dans le jeu de plateau (!isTraining) ou en mode TV, lancer immédiatement la course sur la map synchronisée
    if (!isTraining || isTvMode) {
      const targetIdx =
        typeof mapIndex === 'number' && mapIndex >= 0 && mapIndex < MAPS.length
          ? mapIndex
          : selectedMapIndex;
      startRaceWithMap(targetIdx);
    }

    let animId: number;
    let lastTime = performance.now();

    const nearestLocal = (x: number, y: number, prev: number, T: BuiltTrack) => {
      const pts = T.pts, N = T.N;
      let best = prev, bd = Infinity;
      for (let k = -42; k <= 42; k++) {
        const i = ((prev + k) % N + N) % N;
        const dx = pts[i][0] - x, dy = pts[i][1] - y;
        const d = dx * dx + dy * dy;
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      return { idx: best, dist: Math.sqrt(bd) };
    };

    const emitSkid = (car: Racer, on: boolean, drawAng?: number) => {
      const g = gameRef.current;
      if (!on) {
        car.hadSkid = false;
        return;
      }
      const a = drawAng != null ? drawAng : car.angle;
      const fx = Math.cos(a), fy = Math.sin(a), rx = -Math.sin(a), ry = Math.cos(a);
      for (const sgn of [-1, 1]) {
        const wx = car.x + fx * -15 + rx * sgn * 7, wy = car.y + fy * -15 + ry * sgn * 7;
        const key = sgn < 0 ? 'skL' : 'skR';
        const prev = car[key];
        if (prev && car.hadSkid) {
          g.skidMarks.push({ x1: prev.x, y1: prev.y, x2: wx, y2: wy, life: SKID_LIFE });
        }
        car[key] = { x: wx, y: wy };
      }
      car.hadSkid = true;
      if (g.skidMarks.length > 500) g.skidMarks.splice(0, g.skidMarks.length - 500);
    };

    const spawnSparks = (x: number, y: number, nx: number, ny: number, speed: number) => {
      const g = gameRef.current;
      const count = Math.min(14, Math.floor(speed / 25) + 4);
      const colors = ['#fef08a', '#fbbf24', '#f97316', '#ffffff'];
      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 1.5;
        const spd = speed * 0.35 + Math.random() * 90;
        const baseVx = nx * spd;
        const baseVy = ny * spd;
        const cosA = Math.cos(spread), sinA = Math.sin(spread);
        const vx = baseVx * cosA - baseVy * sinA;
        const vy = baseVx * sinA + baseVy * cosA;
        g.sparks.push({
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          vx,
          vy,
          life: 0.25 + Math.random() * 0.3,
          maxLife: 0.55,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 2 + Math.random() * 2.5,
        });
      }
      if (g.sparks.length > 120) {
        g.sparks.splice(0, g.sparks.length - 120);
      }
    };

    const constrainCarToTrack = (
      c: Racer,
      T: BuiltTrack,
      near: { idx: number; dist: number },
      isPlayer: boolean
    ) => {
      const cx = T.pts[near.idx][0];
      const cy = T.pts[near.idx][1];
      const dirX = T.dirs[near.idx][0];
      const dirY = T.dirs[near.idx][1];
      const dirAng = T.dirs[near.idx][2];
      const nx = -dirY;
      const ny = dirX;

      const rx = c.x - cx;
      const ry = c.y - cy;
      const latDist = rx * nx + ry * ny;
      const tangDist = rx * dirX + ry * dirY;

      const maxLat = T.half - CAR_RADIUS - 1;

      // 1. Sauvetage automatique (fail-safe type Lakitu si éjecté trop loin)
      if (near.dist > T.half + 35) {
        c.x = cx;
        c.y = cy;
        c.vx = dirX * 70;
        c.vy = dirY * 70;
        c.v = 70;
        c.angle = dirAng;
        c.drawAngle = dirAng;
        if (isPlayer) {
          showToast('🚨 Remis sur la piste !', '#f59e0b');
        }
        return;
      }

      // 2. Collision barrière de sécurité latérale (muret infranchissable le long des plots rouges)
      if (Math.abs(latDist) > maxLat) {
        const sgn = latDist > 0 ? 1 : -1;
        const excess = Math.abs(latDist) - maxLat;
        c.x -= nx * (sgn * excess);
        c.y -= ny * (sgn * excess);

        if (isPlayer) {
          const vNorm = (c.vx * nx + c.vy * ny) * sgn;
          if (vNorm > 0) {
            c.vx -= nx * sgn * vNorm * 1.45;
            c.vy -= ny * sgn * vNorm * 1.45;
            c.v *= 0.88;
            const spd = Math.hypot(c.vx, c.vy);
            if (spd > 50) {
              spawnSparks(c.x, c.y, -nx * sgn, -ny * sgn, spd);
            }
          }

          let diff = dirAng - c.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.cos(diff) > 0) {
            c.angle += diff * 0.12;
            c.drawAngle = c.angle;
          }
          c.collSlow = Math.max(c.collSlow, 0.25);
        } else {
          c.latOff = (sgn * maxLat - c.lane * LANE_PX) / LANE_PX;
        }
      }
    };

    const updatePlayer = (p: Racer, dt: number, T: BuiltTrack) => {
      const g = gameRef.current;
      const near = nearestLocal(p.x, p.y, p.prevNear, T);
      const onTrack = near.dist <= T.half + 6;

      const speed = Math.hypot(p.vx, p.vy);
      const turnGrip = Math.min(1, speed / 110 + 0.28);
      p.angle += g.steer * TURN_RATE * turnGrip * dt;
      p.drawAngle = p.angle;

      const a = p.angle, fx = Math.cos(a), fy = Math.sin(a), rx = -Math.sin(a), ry = Math.cos(a);
      let fwd = p.vx * fx + p.vy * fy;
      let lat = p.vx * rx + p.vy * ry;

      let patchSlow = 1, slippery = false;
      for (const o of T.obstacles) {
        if (o.solid) continue;
        if (Math.hypot(p.x - o.x, p.y - o.y) < o.r) {
          patchSlow = Math.min(patchSlow, o.slow);
          if (o.drifty) slippery = true;
        }
      }
      if (slippery) p.iceTimer = 0.5;

      let maxS = (onTrack ? PLAYER_MAX : OFFROAD_MAX) * patchSlow;
      if (p.collSlow > 0) {
        maxS *= 0.55;
        p.collSlow -= dt;
      }
      if (fwd < maxS) fwd = Math.min(maxS, fwd + PLAYER_ACCEL * dt);
      else fwd = Math.max(maxS, fwd - OFFROAD_DRAG * dt);

      const speedF = Math.min(1, speed / 240);
      let gripK = onTrack ? 7.6 - Math.abs(g.steer) * speedF * 6.3 : 2.6;
      if (p.iceTimer > 0) {
        gripK = Math.min(gripK, 2.0);
        p.iceTimer -= dt;
      }
      gripK = Math.max(1.1, gripK);
      lat *= Math.exp(-gripK * dt);
      fwd -= Math.abs(lat) * 0.5 * dt;

      p.vx = fx * fwd + rx * lat;
      p.vy = fy * fwd + ry * lat;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.v = fwd;

      // Confinement strict à l'intérieur de la piste (rebond + étincelles)
      const nearNow = nearestLocal(p.x, p.y, p.prevNear, T);
      constrainCarToTrack(p, T, nearNow, true);

      p.drifting = Math.abs(lat) > 42 && speed > 130;
      emitSkid(p, p.drifting);

      let delta = nearNow.idx - p.prevNear;
      if (delta > T.N / 2) delta -= T.N;
      else if (delta < -T.N / 2) delta += T.N;
      p.accum += delta;
      p.prevNear = nearNow.idx;

      const lapsDone = Math.max(0, Math.floor(p.accum / T.N));
      if (lapsDone > p.lap) {
        p.lap = lapsDone;
        setMyLap(Math.min(LAPS, p.lap + 1));
        if (p.lap >= LAPS && !p.finished) {
          p.finished = true;
          p.finishTime = g.raceTime;
        }
      }
    };

    const updateAI = (a: Racer, dt: number, T: BuiltTrack, player: Racer) => {
      const playerTotal = player.lap * T.N + (player.accum % T.N);
      const aiTotal = a.lap * T.N + a.t;
      const band = Math.max(-34, Math.min(34, (playerTotal - aiTotal) * 0.45));
      let speed = a.baseSpeed + band;

      if (a.collSlow > 0) {
        speed *= 0.6;
        a.collSlow -= dt;
      }
      for (const o of T.obstacles) {
        if (o.solid) continue;
        if (Math.hypot(a.x - o.x, a.y - o.y) < o.r) speed *= o.slow;
      }

      a.t += (speed / T.avgSeg) * dt;
      while (a.t >= T.N) {
        a.t -= T.N;
        a.lap++;
        if (a.lap >= LAPS && !a.finished) {
          a.finished = true;
          a.finishTime = gameRef.current.raceTime;
        }
      }

      a.latOff *= Math.exp(-2.2 * dt);
      const i0 = Math.floor(a.t) % T.N;
      a.prevNear = i0;
      const i1 = (i0 + 1) % T.N;
      const f = a.t - Math.floor(a.t);
      const cx = T.pts[i0][0] + (T.pts[i1][0] - T.pts[i0][0]) * f;
      const cy = T.pts[i0][1] + (T.pts[i1][1] - T.pts[i0][1]) * f;
      const ang = T.dirs[i0][2], nx = -Math.sin(ang), ny = Math.cos(ang);

      let totalLane = a.lane + a.latOff;
      const maxLane = (T.half - 22) / LANE_PX;
      totalLane = Math.max(-maxLane, Math.min(maxLane, totalLane));

      a.x = cx + nx * totalLane * LANE_PX;
      a.y = cy + ny * totalLane * LANE_PX;
      a.angle = ang;

      const curv = T.curv[i0];
      a.drawAngle = ang + curv * 1.4;
      a.drifting = Math.abs(curv) > 0.045 && speed > 230;
      emitSkid(a, a.drifting, a.drawAngle);
    };

    const pushCar = (c: Racer, nx: number, ny: number, overlap: number, factor: number) => {
      if (c.isMe) {
        c.x += nx * overlap * factor;
        c.y += ny * overlap * factor;
      } else {
        const px = -Math.sin(c.angle), py = Math.cos(c.angle);
        const lat = nx * px + ny * py;
        c.latOff += (lat * overlap * factor) / LANE_PX;
        c.latOff = Math.max(-3, Math.min(3, c.latOff));
      }
    };

    const resolveCollisions = (cars: Racer[], T: BuiltTrack) => {
      const minDist = CAR_RADIUS * 2;
      for (let i = 0; i < cars.length; i++) {
        for (let j = i + 1; j < cars.length; j++) {
          const A = cars[i], B = cars[j];
          let dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
          if (d === 0) { dx = 1; dy = 0; d = 1; }
          if (d >= minDist) continue;
          const ov = minDist - d, nx = dx / d, ny = dy / d;
          pushCar(A, -nx, -ny, ov, 0.6);
          pushCar(B, nx, ny, ov, 0.6);
          A.collSlow = Math.max(A.collSlow, 0.35);
          B.collSlow = Math.max(B.collSlow, 0.35);
        }
      }
      for (const c of cars) {
        for (const o of T.obstacles) {
          if (!o.solid) continue;
          let dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy);
          const minD = o.r + CAR_RADIUS;
          if (d >= minD) continue;

          // Pour les barrières de clôture (plots rouges), s'assurer qu'on repousse fermement vers l'INTÉRIEUR de la piste
          if (o.type === 'barrier') {
            const near = nearestLocal(c.x, c.y, c.prevNear, T);
            const cx = T.pts[near.idx][0], cy = T.pts[near.idx][1];
            const toTrackX = cx - c.x, toTrackY = cy - c.y;
            const toTrackLen = Math.hypot(toTrackX, toTrackY) || 1;
            const inX = toTrackX / toTrackLen, inY = toTrackY / toTrackLen;

            let pushX = d > 0 ? dx / d : inX;
            let pushY = d > 0 ? dy / d : inY;
            if (pushX * inX + pushY * inY < 0) {
              pushX = inX;
              pushY = inY;
            }

            const ov = minD - d;
            pushCar(c, pushX, pushY, ov, 1.2);
            c.collSlow = Math.max(c.collSlow, 0.4);

            if (c.isMe) {
              const vOut = -(c.vx * inX + c.vy * inY);
              if (vOut > 0) {
                c.vx += inX * vOut * 1.5;
                c.vy += inY * vOut * 1.5;
                c.v *= 0.85;
                const spd = Math.hypot(c.vx, c.vy);
                if (spd > 40) {
                  spawnSparks(c.x, c.y, inX, inY, spd);
                }
              }
            }
          } else {
            if (d === 0) { dx = 1; dy = 0; d = 1; }
            pushCar(c, dx / d, dy / d, minD - d, 1.0);
            c.collSlow = Math.max(c.collSlow, 0.4);
          }
        }
      }

      // Confinement strict post-collision pour tous les pilotes
      for (const c of cars) {
        const near = nearestLocal(c.x, c.y, c.prevNear, T);
        constrainCarToTrack(c, T, near, c.isMe);
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;

      if (g.state === 'countdown') {
        g.countdownTimer -= dt;
        const cInt = Math.ceil(g.countdownTimer);
        setCountdown(cInt);
        if (g.countdownTimer <= 0) {
          g.state = 'playing';
        }
      }

      if (g.state === 'playing' && g.track && g.player) {
        g.raceTime += dt;
        setRaceTimeStr(g.raceTime.toFixed(1));

        // Mise à jour de la direction
        if (!g.wheelDrag) {
          const kt = (g.keyRight || g.zoneRight ? 1 : 0) - (g.keyLeft || g.zoneLeft ? 1 : 0);
          g.steer += (kt - g.steer) * Math.min(1, 9 * dt);
          if (Math.abs(g.steer) < 0.01) g.steer = 0;
        }

        if (wheelRef.current) {
          wheelRef.current.style.transform = `rotate(${(g.steer * MAX_WHEEL).toFixed(3)}rad)`;
        }

        if (isTvMode) {
          updateAI(g.player, dt, g.track, g.player);
        } else {
          updatePlayer(g.player, dt, g.track);
        }
        for (const ai of g.ais) {
          updateAI(ai, dt, g.track, g.player);
        }

        resolveCollisions([g.player, ...g.ais], g.track);

        // Skids
        for (let i = g.skidMarks.length - 1; i >= 0; i--) {
          g.skidMarks[i].life -= dt;
          if (g.skidMarks[i].life <= 0) g.skidMarks.splice(i, 1);
        }

        // Mise à jour des étincelles de frottement contre la barrière
        for (let i = g.sparks.length - 1; i >= 0; i--) {
          const sp = g.sparks[i];
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= 0.91;
          sp.vy *= 0.91;
          sp.life -= dt;
          if (sp.life <= 0) g.sparks.splice(i, 1);
        }

        // Classement
        const allCars = [g.player, ...g.ais];
        allCars.sort((a, b) => {
          if (a.finished && b.finished) {
            return (a.finishTime || 0) - (b.finishTime || 0);
          }
          if (a.finished) return -1;
          if (b.finished) return 1;

          const progA = a.isMe ? Math.max(0, a.accum) : (a.lap * g.track!.N + a.t);
          const progB = b.isMe ? Math.max(0, b.accum) : (b.lap * g.track!.N + b.t);
          return progB - progA;
        });

        const myIndex = allCars.indexOf(g.player) + 1;
        setMyPos(myIndex);

        if (isTvMode) {
          const now = performance.now();
          if (now - lastLeaderboardUpdateRef.current > 150) {
            lastLeaderboardUpdateRef.current = now;
            setTvLeaderboard(
              allCars.map((c) => ({
                id: c.id,
                name: c.name,
                color: c.color,
                lap: Math.min(LAPS, c.lap + 1),
              }))
            );
          }
        }

        // Vérification fin de course
        if (g.player.finished && !g.hasReported) {
          g.state = 'ended';
          setIsGameOver(true);
          g.hasReported = true;

          const finishScores = [1000, 750, 500, 300, 200];
          const finalScore = finishScores[Math.max(0, myIndex - 1)] ?? 150;

          setTimeout(() => {
            onFinish(finalScore);
          }, 2400);
        }
      }

      render();
      animId = requestAnimationFrame(loop);
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const g = gameRef.current;
      const T = g.track;

      ctx.clearRect(0, 0, w, h);

      if (!T || !g.player) {
        ctx.fillStyle = '#0b1f12';
        ctx.fillRect(0, 0, w, h);
        return;
      }

      ctx.fillStyle = T.theme.ground;
      ctx.fillRect(0, 0, w, h);

      ctx.save();

      if (isTvMode) {
        // Mode Spectateur TV : Vue d'ensemble panoramique de toute la piste
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const p of T.pts) {
          if (p[0] < minX) minX = p[0];
          if (p[0] > maxX) maxX = p[0];
          if (p[1] < minY) minY = p[1];
          if (p[1] > maxY) maxY = p[1];
        }
        const tw = maxX - minX + T.half * 2 + 100;
        const th = maxY - minY + T.half * 2 + 100;
        const scale = Math.min(w / tw, h / th) * 0.95;
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);
        ctx.translate(-(minX + maxX) / 2, -(minY + maxY) / 2);
      } else {
        // Mode Joueur : Caméra dynamique orientée dans le sens de la voiture
        ctx.translate(w / 2, h * 0.64);
        ctx.scale(ZOOM, ZOOM);
        ctx.rotate(-Math.PI / 2 - g.player.angle);
        ctx.translate(-g.player.x, -g.player.y);
      }

      // 1. Décorations (arbres, cactus, pins)
      for (const d of T.deco) {
        const x = d[0], y = d[1], s = d[2];
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath();
        ctx.ellipse(x + 3, y + 5, s, s * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();

        if (T.theme.deco === 'tree') {
          ctx.fillStyle = '#5a3a1e';
          ctx.fillRect(x - 3, y, 6, s * 0.7);
          ctx.fillStyle = '#2f6b3a';
          ctx.beginPath();
          ctx.arc(x, y - s * 0.2, s, 0, Math.PI * 2);
          ctx.fill();
        } else if (T.theme.deco === 'cactus') {
          ctx.fillStyle = '#3f7d3a';
          ctx.beginPath();
          ctx.roundRect(x - s * 0.3, y - s, s * 0.6, s * 1.8, s * 0.3);
          ctx.fill();
        } else {
          // Pine
          ctx.fillStyle = '#5a3a1e';
          ctx.fillRect(x - 3, y + s * 0.4, 6, s * 0.6);
          ctx.fillStyle = '#27623a';
          ctx.beginPath();
          ctx.moveTo(x, y - s * 1.2);
          ctx.lineTo(x - s * 0.8, y + s * 0.5);
          ctx.lineTo(x + s * 0.8, y + s * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 2. Tracé asphalte, vibreurs et barrières de sécurité
      ctx.beginPath();
      for (let i = 0; i < T.N; i++) {
        if (i === 0) ctx.moveTo(T.pts[i][0], T.pts[i][1]);
        else ctx.lineTo(T.pts[i][0], T.pts[i][1]);
      }
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'butt';

      // Ombre portée extérieure des barrières
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = T.half * 2 + 24;
      ctx.stroke();

      // Glissière métallique extérieure (acier foncé)
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = T.half * 2 + 18;
      ctx.stroke();

      // Glissière métallique réfléchissante (argent)
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = T.half * 2 + 14;
      ctx.stroke();

      // Reflet chromé supérieur
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = T.half * 2 + 10;
      ctx.stroke();

      // Bordure vibreur extérieure
      ctx.strokeStyle = T.theme.edge2;
      ctx.lineWidth = T.half * 2 + 8;
      ctx.stroke();

      // Vibreur intérieur
      ctx.strokeStyle = T.theme.edge;
      ctx.lineWidth = T.half * 2 + 4;
      ctx.stroke();

      // Asphalte
      ctx.strokeStyle = T.theme.road;
      ctx.lineWidth = T.half * 2;
      ctx.stroke();

      // Ligne centrale discontinue
      ctx.strokeStyle = T.theme.line;
      ctx.lineWidth = 4;
      ctx.setLineDash([24, 26]);
      ctx.stroke();
      ctx.setLineDash([]);

      // 3. Ligne de départ damier
      const ang = T.dirs[0][2], startNx = -Math.sin(ang), startNy = Math.cos(ang);
      const half = T.half, cell = (half * 2) / 6;
      for (let row = 0; row < 2; row++) {
        for (let c = 0; c < 6; c++) {
          const t = -half + c * cell + cell / 2;
          const bx = T.pts[0][0] + startNx * t + T.dirs[0][0] * (row * cell);
          const by = T.pts[0][1] + startNy * t + T.dirs[0][1] * (row * cell);
          ctx.fillStyle = (c + row) % 2 ? '#ffffff' : '#111111';
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(ang);
          ctx.fillRect(-cell / 2, -cell / 2, cell, cell);
          ctx.restore();
        }
      }

      // 4. Traces de dérapage
      ctx.lineCap = 'round';
      ctx.lineWidth = 6;
      for (const m of g.skidMarks) {
        ctx.strokeStyle = `rgba(20, 20, 24, ${(0.42 * m.life / SKID_LIFE).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(m.x1, m.y1);
        ctx.lineTo(m.x2, m.y2);
        ctx.stroke();
      }

      // 5. Obstacles
      for (const o of T.obstacles) {
        ctx.save();
        ctx.translate(o.x, o.y);
        if (o.type === 'oil') {
          ctx.fillStyle = 'rgba(15,15,20,0.92)';
          ctx.beginPath();
          ctx.ellipse(0, 0, o.r, o.r * 0.76, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'ice') {
          ctx.fillStyle = 'rgba(190,225,255,0.85)';
          ctx.beginPath();
          ctx.ellipse(0, 0, o.r, o.r * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (o.type === 'mud') {
          ctx.fillStyle = '#5b3d22';
          ctx.beginPath();
          ctx.ellipse(0, 0, o.r, o.r * 0.78, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'rock') {
          ctx.fillStyle = '#8a8f97';
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.type === 'barrier') {
          ctx.fillStyle = '#d23b2f';
          ctx.beginPath();
          ctx.arc(0, 0, o.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-o.r * 0.3, -o.r * 0.3, o.r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 6. Voitures
      const drawCarShape = (car: Racer) => {
        ctx.save();
        ctx.translate(car.x, car.y);
        ctx.rotate(car.drawAngle + Math.PI / 2);
        const w = 20, h = 34;

        // Ombre
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 2, -h / 2 + 3, w, h, 5);
        ctx.fill();

        // Châssis
        ctx.fillStyle = car.color;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 5);
        ctx.fill();

        // Pare-brise
        ctx.fillStyle = 'rgba(10,20,30,0.85)';
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w - 8, 9, 2);
        ctx.fill();

        // Contour joueur
        if (car.isMe) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();

        // Pseudo
        ctx.save();
        ctx.translate(car.x, car.y);
        if (!isTvMode) ctx.rotate(Math.PI / 2 + g.player!.angle);
        ctx.font = "bold 13px 'Trebuchet MS', sans-serif";
        ctx.textAlign = 'center';
        ctx.fillStyle = car.isMe ? '#ffd166' : '#ffffff';
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 4;
        ctx.fillText(car.name, 0, -22);
        ctx.restore();
      };

      for (const ai of g.ais) drawCarShape(ai);
      drawCarShape(g.player);

      // 7. Ponts / Overpasses (3D multi-niveaux)
      for (const c of T.crossings) {
        const halfN = 7;
        const idxs: number[] = [];
        for (let i = c.over - halfN; i <= c.over + halfN; i++) {
          idxs.push(((i % T.N) + T.N) % T.N);
        }

        // Ombre portée du pont
        ctx.save();
        ctx.translate(8, 11);
        ctx.beginPath();
        for (let k = 0; k < idxs.length; k++) {
          const p = T.pts[idxs[k]];
          if (k === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.30)';
        ctx.lineWidth = T.half * 2 + 12;
        ctx.stroke();
        ctx.restore();

        // Tablier surélevé
        ctx.beginPath();
        for (let k = 0; k < idxs.length; k++) {
          const p = T.pts[idxs[k]];
          if (k === 0) ctx.moveTo(p[0], p[1]);
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.strokeStyle = T.theme.road;
        ctx.lineWidth = T.half * 2 + 4;
        ctx.stroke();

        // Glissières de sécurité métalliques sur les bords du pont
        const railL: [number, number][] = [], railR: [number, number][] = [];
        for (const i of idxs) {
          const nx = -T.dirs[i][1], ny = T.dirs[i][0], off = T.half + 2;
          railL.push([T.pts[i][0] + nx * off, T.pts[i][1] + ny * off]);
          railR.push([T.pts[i][0] - nx * off, T.pts[i][1] - ny * off]);
        }
        const strokeLine = (pts: [number, number][], col: string, lw: number) => {
          ctx.beginPath();
          for (let k = 0; k < pts.length; k++) {
            if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]);
            else ctx.lineTo(pts[k][0], pts[k][1]);
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.stroke();
        };
        strokeLine(railL, '#39424d', 8);
        strokeLine(railR, '#39424d', 8);
        strokeLine(railL, '#eef4fb', 4);
        strokeLine(railR, '#eef4fb', 4);
      }

      // 8. Étincelles de frottement contre les glissières
      for (const sp of g.sparks) {
        const alpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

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
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'q') {
        gameRef.current.keyLeft = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd') {
        gameRef.current.keyRight = true;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'q') {
        gameRef.current.keyLeft = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd') {
        gameRef.current.keyRight = false;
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

  // Événements volant tactile : angle direct naturel & capture globale (sans décrochage ni perte d'événements)
  const handleWheelStart = (clientX: number, clientY: number) => {
    if (!wheelContainerRef.current) return;
    const r = wheelContainerRef.current.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const g = gameRef.current;
    g.wheelDrag = true;
    g.zoneLeft = false;
    g.zoneRight = false;
    setZoneLeftActive(false);
    setZoneRightActive(false);

    const updateSteerFromPointer = (px: number, py: number) => {
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 8) {
        g.steer = 0;
        return;
      }

      // Angle direct depuis le sommet (12h = 0 rad, droite = positif, gauche = négatif)
      let angle = Math.atan2(dx, -dy);
      if (angle > Math.PI) angle -= Math.PI * 2;
      if (angle < -Math.PI) angle += Math.PI * 2;

      // Si le doigt est dans la moitié basse (derrière l'axe horizontal)
      if (dy > 0) {
        angle = dx >= 0 ? Math.min(angle, MAX_WHEEL) : Math.max(angle, -MAX_WHEEL);
      }

      const clampedAngle = Math.max(-MAX_WHEEL, Math.min(MAX_WHEEL, angle));
      g.steer = clampedAngle / MAX_WHEEL;
    };

    updateSteerFromPointer(clientX, clientY);

    const onPointerMove = (e: PointerEvent) => {
      updateSteerFromPointer(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      g.wheelDrag = false;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });
  };

  return (
    <div className="relative w-full h-full select-none overflow-hidden touch-none bg-[#0b1f12]">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Écran de sélection des circuits (Prairie, Désert, Neige, Grand Prix) */}
      {inCircuitSelect && (
        <div className="absolute inset-0 bg-[#07130b]/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-white z-40 animate-fade-in overflow-y-auto">
          <div className="text-4xl md:text-5xl mb-2 animate-bounce">🏎️</div>
          <h2 className="text-3xl md:text-4xl font-black text-amber-400 tracking-wider uppercase mb-1">
            CHOISISSEZ VOTRE CIRCUIT
          </h2>
          <p className="text-sm text-gray-300 max-w-md text-center mb-6">
            La voiture accélère toute seule : pilotez avec le volant ou les flèches !
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-3xl mb-6">
            {MAPS.map((m, idx) => (
              <button
                key={m.id}
                onClick={() => startRaceWithMap(idx)}
                className="flex flex-col items-center p-5 rounded-3xl border-2 border-white/20 hover:border-emerald-400 bg-white/5 hover:bg-emerald-950/40 text-center transition-all group active:scale-95 shadow-xl"
              >
                <span className="text-4xl mb-2 group-hover:scale-110 transition-transform">
                  {m.emoji}
                </span>
                <span className="text-xl font-black text-white mb-1">
                  {m.name}
                </span>
                <p className="text-xs text-gray-300 leading-relaxed font-medium">
                  {m.desc}
                </p>
              </button>
            ))}
          </div>

          <button
            onClick={() => startRaceWithMap(Math.floor(Math.random() * MAPS.length))}
            className="px-8 py-3.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black text-base uppercase tracking-wider shadow-lg active:scale-95 transition-all"
          >
            🎲 GRAND PRIX ALÉATOIRE
          </button>
        </div>
      )}

      {/* Toast notifications (ex: sauvetage de piste) */}
      {toast && (
        <div
          className="absolute top-16 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-full font-black text-sm tracking-wide shadow-2xl backdrop-blur-md animate-bounce z-30 flex items-center gap-2 border border-white/20"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)', color: toast.color }}
        >
          {toast.text}
        </div>
      )}

      {/* HUD de course */}
      {!inCircuitSelect && (
        isTvMode ? (
          <div className="absolute top-3 left-4 right-4 flex justify-between items-center pointer-events-none z-10">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-black/75 border border-white/20 backdrop-blur-md shadow-xl">
              <span className="text-2xl">{MAPS[selectedMapIndex]?.emoji || '🏎️'}</span>
              <span className="text-sm font-black text-white uppercase tracking-wider">
                {MAPS[selectedMapIndex]?.name}
              </span>
            </div>

            {/* Leaderboard live pour la TV */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/85 border border-amber-400/50 backdrop-blur-md shadow-2xl">
              <span className="text-xs font-black text-amber-400 uppercase tracking-wider mr-1">
                Classement :
              </span>
              {tvLeaderboard.map((c, i) => (
                <div
                  key={c.id || i}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-black"
                >
                  <span className="text-amber-300 font-extrabold">{i + 1}.</span>
                  <span style={{ color: c.color }}>{c.name}</span>
                  <span className="text-[10px] text-gray-400">
                    T{c.lap}/{LAPS}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="absolute top-3 left-4 right-4 flex justify-between items-center pointer-events-none z-10">
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/60 border border-white/20 backdrop-blur-md">
              <span className="text-xl">🏁</span>
              <div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  Position
                </div>
                <div className="text-xl font-black text-amber-400 leading-tight">
                  {myPos}
                  <span className="text-xs font-normal text-gray-300">
                    /{players.length || 4}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-black/60 border border-white/20 backdrop-blur-md">
              <span className="text-xl">{MAPS[selectedMapIndex]?.emoji || '🏎️'}</span>
              <div className="text-right">
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  Tour
                </div>
                <div className="text-xl font-black text-emerald-400 leading-tight">
                  {myLap}/{LAPS}
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* Zones tactiles gauche / droite sur les bords de l'écran */}
      {!inCircuitSelect && !isTvMode && (
        <div className="absolute inset-0 flex pointer-events-none z-10">
          <div
            onPointerDown={() => {
              gameRef.current.zoneLeft = true;
              setZoneLeftActive(true);
            }}
            onPointerUp={() => {
              gameRef.current.zoneLeft = false;
              setZoneLeftActive(false);
            }}
            onPointerCancel={() => {
              gameRef.current.zoneLeft = false;
              setZoneLeftActive(false);
            }}
            className={`flex-1 pointer-events-auto flex items-end justify-start p-6 text-4xl font-black text-white/20 transition-colors ${
              zoneLeftActive ? 'bg-white/10 text-white/60' : ''
            }`}
          >
            ◄
          </div>
          <div
            onPointerDown={() => {
              gameRef.current.zoneRight = true;
              setZoneRightActive(true);
            }}
            onPointerUp={() => {
              gameRef.current.zoneRight = false;
              setZoneRightActive(false);
            }}
            onPointerCancel={() => {
              gameRef.current.zoneRight = false;
              setZoneRightActive(false);
            }}
            className={`flex-1 pointer-events-auto flex items-end justify-end p-6 text-4xl font-black text-white/20 transition-colors ${
              zoneRightActive ? 'bg-white/10 text-white/60' : ''
            }`}
          >
            ►
          </div>
        </div>
      )}

      {/* Volant interactif officiel d'El Muerto */}
      {!inCircuitSelect && !isTvMode && (
        <div
          ref={wheelContainerRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            handleWheelStart(e.clientX, e.clientY);
          }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-36 h-36 md:w-44 md:h-44 flex items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none pointer-events-auto"
        >
          <div
            ref={wheelRef}
            className="w-32 h-32 md:w-40 md:h-40 drop-shadow-2xl will-change-transform pointer-events-none"
            style={{ transformOrigin: 'center' }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full">
              <defs>
                <radialGradient id="wheelRim" cx="50%" cy="38%" r="65%">
                  <stop offset="0%" stopColor="#3a3f47" />
                  <stop offset="100%" stopColor="#15181d" />
                </radialGradient>
                <radialGradient id="wheelHub" cx="50%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#4ade80" />
                  <stop offset="100%" stopColor="#1c7a44" />
                </radialGradient>
              </defs>
              <circle cx="100" cy="100" r="92" fill="none" stroke="url(#wheelRim)" strokeWidth="20" />
              <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
              <rect x="92" y="96" width="16" height="84" rx="7" fill="url(#wheelRim)" />
              <g transform="rotate(120 100 100)">
                <rect x="92" y="96" width="16" height="84" rx="7" fill="url(#wheelRim)" />
              </g>
              <g transform="rotate(240 100 100)">
                <rect x="92" y="96" width="16" height="84" rx="7" fill="url(#wheelRim)" />
              </g>
              <circle cx="100" cy="100" r="26" fill="url(#wheelHub)" />
              <circle cx="100" cy="100" r="26" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="3" />
              <circle cx="100" cy="20" r="6" fill="#ffe27a" />
            </svg>
          </div>
        </div>
      )}

      {/* Compte à rebours */}
      {!inCircuitSelect && countdown > 0 && (
        <MiniGameCountdown value={countdown} hint="Repérez votre voiture et le premier virage. Braquez à gauche ou à droite." />
      )}

      {/* Écran d'arrivée */}
      {isGameOver && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md z-50 text-white p-6 animate-fade-in">
          <div className="text-5xl md:text-6xl mb-3">🏁</div>
          <h2 className="text-3xl md:text-4xl font-black text-amber-400 mb-2">
            ARRIVÉE DU GRAND PRIX !
          </h2>
          <p className="text-xl font-bold mb-2">
            Vous terminez à la{' '}
            <span className="text-emerald-400">{myPos}e</span> place !
          </p>
          <p className="text-gray-300 text-sm">
            Temps : {raceTimeStr}s sur le circuit {MAPS[selectedMapIndex]?.name}
          </p>
        </div>
      )}
    </div>
  );
};
