import React, { useEffect, useRef, useState } from 'react';
import {
  BOARD_NODES,
  getFragmentForPosition,
  SPECIAL_POSITIONS,
  VISUAL_EDGES,
} from '../game/boardData';
import { BoardNode, PlacedTrap, Player } from '../types/game';
import boardBackground from '../assets/board-jungle-path.jpeg';
import case26Logo from '../assets/case-26-logo.jpeg';
import minigameTile from '../assets/minigame-tile-transparent.png';
import shopTile from '../assets/shop-tile-transparent.png';
import pocoTile from '../assets/poco-tile-transparent.png';
import baseTile from '../assets/base-tile-transparent.png';
import portalTile from '../assets/portal-tile-transparent.png';
import duelTile from '../assets/duel-tile-transparent.png';
import intersectionTile from '../assets/intersection-tile-transparent.png';
import startTile from '../assets/start-tile-transparent.png';
import destroyedTile from '../assets/destroyed-tile-transparent.png';
import cursedTrapTile from '../assets/cursed-trap-tile-transparent.png';
import coinTrapTile from '../assets/coin-trap-tile-transparent.png';

interface BoardViewProps {
  players: Player[];
  displayedPositions: Record<string, number>;
  currentTurnPlayerId: string;
  myPlayerId: string;
  availableMoves: number[];
  stepsRemaining: number;
  diceValue?: number;
  ritualFirePosition: number | null;
  fragmentMap: Record<number, number>;
  traps: PlacedTrap[];
  destroyedPositions: number[];
  blockedPaths: Record<number, number[]>;
  onSelectMove: (pos: number) => void;
}

export const BoardView: React.FC<BoardViewProps> = ({
  players,
  displayedPositions,
  currentTurnPlayerId,
  myPlayerId,
  availableMoves,
  stepsRemaining,
  ritualFirePosition,
  fragmentMap,
  traps,
  destroyedPositions,
  blockedPaths,
  onSelectMove,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.78);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const pinchDistRef = useRef<number | null>(null);
  const [selectedInspectPos, setSelectedInspectPos] = useState<number | null>(null);

  const nodesList = Object.values(BOARD_NODES);
  const isMyChoice =
    currentTurnPlayerId === myPlayerId &&
    availableMoves.length > 0 &&
    stepsRemaining > 0;

  // Centrer automatiquement la caméra sur le joueur actif (et lors de ses pas animés)
  const activePlayerPos =
    displayedPositions[currentTurnPlayerId] ??
    players.find((p) => p.id === currentTurnPlayerId)?.position ??
    0;

  useEffect(() => {
    const node = BOARD_NODES[activePlayerPos];
    if (node) {
      setPan({ x: -node.x * zoom, y: -node.y * zoom });
    }
  }, [activePlayerPos, currentTurnPlayerId]);

  const centerOnMyPlayer = () => {
    const me = players.find((p) => p.id === myPlayerId) || players[0];
    if (!me) return;
    const pos = displayedPositions[me.id] ?? me.position;
    const node = BOARD_NODES[pos];
    if (node) {
      setPan({ x: -node.x * zoom, y: -node.y * zoom });
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (pinchDistRef.current !== null) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || pinchDistRef.current !== null) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  // Support du pincement à 2 doigts (Pinch-to-Zoom) sur mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      setIsDragging(false);
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchDistRef.current = Math.hypot(dx, dy);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchDistRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const nextDist = Math.hypot(dx, dy);
      const diff = nextDist - pinchDistRef.current;
      if (Math.abs(diff) > 4) {
        setZoom((z) =>
          Math.min(1.45, Math.max(0.42, +(z + diff * 0.003).toFixed(2)))
        );
        pinchDistRef.current = nextDist;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchDistRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((z) => Math.min(1.5, Math.max(0.42, +(z + delta).toFixed(2))));
  };

  const renderTileVisual = (node: BoardNode) => {
    const pos = node.position;
    const isDestroyed = destroyedPositions.includes(pos);
    const isRitual = ritualFirePosition === pos && !isDestroyed;
    const hasCursedTrap = traps.some(
      (t) => t.position === pos && t.cardEffect === 'cursed_dice_trap'
    );
    const hasCoinTrap = traps.some(
      (t) => t.position === pos && t.cardEffect === 'trap_coin'
    );
    const frag = getFragmentForPosition(pos, fragmentMap);

    // Dimensions et couleurs sobres (sans effets néon ni fluo)
    if (isDestroyed) {
      return {
        size: 50,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={destroyedTile}
            alt="Case détruite"
            draggable={false}
            className="w-full h-full object-contain pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)] filter contrast-105"
          />
        ),
      };
    }

    // 👹 Si un joueur a posé le piège Dé Maudit, il remplace entièrement la case
    if (hasCursedTrap) {
      return {
        size: 38,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={cursedTrapTile}
            alt="Piège Dé Maudit"
            draggable={false}
            className="w-full h-full object-contain pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
          />
        ),
      };
    }

    // 💰 Si un joueur a posé le piège Vole de Pièce, il remplace entièrement la case
    if (hasCoinTrap) {
      return {
        size: 38,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={coinTrapTile}
            alt="Piège Vole de Pièce"
            draggable={false}
            className="w-full h-full object-contain pointer-events-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
          />
        ),
      };
    }

    if (isRitual) {
      return {
        size: 52,
        background:
          'radial-gradient(circle, #B85D19 0%, #8A2E14 65%, #4A1508 100%)',
        border: '3px solid #D4AF37',
        boxShadow: '0 5px 14px rgba(0, 0, 0, 0.85)',
        extraClass: 'animate-ritual-pulse',
        content: <span className="text-2xl">🌋</span>,
      };
    }

    if (pos === 0) {
      return {
        size: 50,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={startTile}
            alt="Case Départ"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
          />
        ),
      };
    }

    if (pos === 26) {
      return {
        size: 54,
        background: '#1b1b1b',
        border: '3px solid #D4AF37',
        boxShadow: '0 5px 14px rgba(0, 0, 0, 0.8)',
        content: (
          <img
            src={case26Logo}
            alt="Sanctuaire du Bison — case 26"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none"
          />
        ),
      };
    }

    if (frag) {
      if (frag.tileImage) {
        return {
          size: 46,
          background: 'transparent',
          border: 'none',
          boxShadow: 'none',
          content: (
            <img
              src={frag.tileImage}
              alt={frag.name}
              draggable={false}
              className="w-full h-full rounded-full object-contain pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
            />
          ),
        };
      }
      return {
        size: 46,
        background: `radial-gradient(circle, ${frag.gradientStart} 0%, ${frag.gradientEnd} 100%)`,
        border: `2.5px solid ${frag.borderColor}`,
        boxShadow: '0 4px 10px rgba(0, 0, 0, 0.75)',
        content: <span className="text-xl">{frag.emoji}</span>,
      };
    }

    if (SPECIAL_POSITIONS.SHOPS.includes(pos)) {
      return {
        size: 44,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={shopTile}
            alt="Case boutique"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none"
          />
        ),
      };
    }

    if (pos === SPECIAL_POSITIONS.POCO_DEL_MUERTE) {
      return {
        size: 46,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={pocoTile}
            alt="Case Poco del Murte"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none"
          />
        ),
      };
    }

    if (SPECIAL_POSITIONS.PORTALS.includes(pos)) {
      return {
        size: 46,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={portalTile}
            alt="Case Téléporteur"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
          />
        ),
      };
    }

    if (SPECIAL_POSITIONS.MINIGAMES.includes(pos)) {
      return {
        size: 44,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={minigameTile}
            alt="Case mini-jeu"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none"
          />
        ),
      };
    }

    if (SPECIAL_POSITIONS.DUELS.includes(pos)) {
      return {
        size: 46,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={duelTile}
            alt="Case Duel 1v1"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
          />
        ),
      };
    }

    if (SPECIAL_POSITIONS.INTERSECTIONS.includes(pos)) {
      return {
        size: 46,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        content: (
          <img
            src={intersectionTile}
            alt="Case Intersection"
            draggable={false}
            className="w-full h-full rounded-full object-contain pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)]"
          />
        ),
      };
    }

    // Case normale : médaillon sans numéro superposé.
    return {
      size: 38,
      background: 'transparent',
      border: 'none',
      boxShadow: 'none',
      content: (
        <img
          src={baseTile}
          alt=""
          draggable={false}
          className="w-full h-full rounded-full object-contain pointer-events-none"
        />
      ),
    };
  };

  const inspectedNode =
    selectedInspectPos !== null ? BOARD_NODES[selectedInspectPos] : null;
  const inspectedFrag =
    selectedInspectPos !== null
      ? getFragmentForPosition(selectedInspectPos, fragmentMap)
      : undefined;
  const inspectedVisual = inspectedNode
    ? renderTileVisual(inspectedNode)
    : null;
  const inspectedTraps =
    selectedInspectPos !== null
      ? traps.filter((t) => t.position === selectedInspectPos)
      : [];
  const inspectedPlayers =
    selectedInspectPos !== null
      ? players.filter(
          (p) => (displayedPositions[p.id] ?? p.position) === selectedInspectPos
        )
      : [];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onWheel={handleWheel}
    >
      {/* Illustration de fond avec un voile léger pour la lisibilité des cases. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(rgba(4, 16, 12, 0.2), rgba(4, 16, 12, 0.35)), url(${boardBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          backgroundColor: '#071a13',
        }}
      />

      {/* Contrôle Caméra : recentrer sur mon pion */}
      <div
        className="fixed right-3 bottom-24 z-20 pointer-events-auto"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={centerOnMyPlayer}
          className="w-10 h-10 rounded-full bg-[#1A1A1A]/90 border-2 border-[#D4AF37] text-[#D4AF37] text-sm font-bold flex items-center justify-center shadow-lg active:scale-90"
          title="Centrer sur mon pion"
        >
          📍
        </button>
      </div>

      {/* Scène 2D du Plateau */}
      <div
        className="relative w-full h-full flex items-center justify-center"
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          transition: isDragging ? 'none' : 'transform 0.28s ease-out',
        }}
      >
        <div className="relative w-0 h-0">
          {/* Lignes de connexion entre les cases */}
          <svg
            className="absolute overflow-visible pointer-events-none"
            style={{ left: 0, top: 0 }}
          >
            {VISUAL_EDGES.map(([fromPos, toPos]) => {
              const fromNode = BOARD_NODES[fromPos];
              const toNode = BOARD_NODES[toPos];
              if (!fromNode || !toNode) return null;

              const isBlockedEdge =
                (blockedPaths[fromPos] &&
                  blockedPaths[fromPos].includes(toPos)) ||
                (blockedPaths[toPos] && blockedPaths[toPos].includes(fromPos)) ||
                destroyedPositions.includes(fromPos) ||
                destroyedPositions.includes(toPos);

              const isSelectableEdge =
                isMyChoice &&
                ((fromPos === activePlayerPos &&
                  availableMoves.includes(toPos)) ||
                  (toPos === activePlayerPos &&
                    availableMoves.includes(fromPos)));

              return (
                <g key={`edge-${fromPos}-${toPos}`}>
                  <line
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke={
                      isBlockedEdge
                        ? 'rgba(180, 60, 60, 0.45)'
                        : isSelectableEdge
                        ? 'rgba(255, 255, 255, 0.8)'
                        : 'rgba(255, 255, 255, 0.5)'
                    }
                    strokeWidth={isSelectableEdge ? '8' : '6'}
                    strokeLinecap="round"
                    strokeDasharray={isBlockedEdge ? '8 8' : undefined}
                  />
                </g>
              );
            })}
          </svg>

          {/* 🏹 Flèches directionnelles cliquables directement sur le plateau aux intersections */}
          {isMyChoice &&
            availableMoves.map((targetPos) => {
              const fromNode = BOARD_NODES[activePlayerPos];
              const toNode = BOARD_NODES[targetPos];
              if (!fromNode || !toNode) return null;

              const isPortalJump =
                (activePlayerPos === 75 && targetPos === 81) ||
                (activePlayerPos === 81 && targetPos === 75);

              if (isPortalJump) {
                return (
                  <button
                    key={`arrow-portal-${targetPos}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMove(targetPos);
                    }}
                    style={{
                      left: `${fromNode.x}px`,
                      top: `${fromNode.y + (activePlayerPos === 75 ? 52 : -52)}px`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className="absolute z-40 px-3 py-1.5 rounded-full bg-[#2B5B84] hover:bg-[#3872A3] border-2 border-[#D4AF37] text-white font-black text-xs shadow-xl flex items-center gap-1.5 cursor-pointer active:scale-90 transition-transform whitespace-nowrap"
                  >
                    <span>🌀</span>
                    <span>
                      {activePlayerPos === 75
                        ? 'Portail Île (81) ➔'
                        : 'Portail Continent (75) ➔'}
                    </span>
                  </button>
                );
              }

              const dx = toNode.x - fromNode.x;
              const dy = toNode.y - fromNode.y;
              const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
              // Placer la flèche à 52% du segment vers la case cible
              const arrowX = fromNode.x + dx * 0.52;
              const arrowY = fromNode.y + dy * 0.52;

              return (
                <button
                  key={`arrow-${targetPos}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMove(targetPos);
                  }}
                  style={{
                    left: `${arrowX}px`,
                    top: `${arrowY}px`,
                    transform: `translate(-50%, -50%) rotate(${angleDeg}deg)`,
                  }}
                  title={`Aller vers la case ${targetPos}`}
                  className="absolute z-40 w-11 h-11 bg-transparent flex items-center justify-center cursor-pointer active:scale-90 hover:scale-110 transition-transform"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-9 h-9 overflow-visible"
                    style={{
                      filter: 'drop-shadow(0 3px 5px rgba(0, 0, 0, 0.9))',
                    }}
                  >
                    <path
                      d="M3 9.5h10V4.5l8.5 7.5-8.5 7.5v-5H3z"
                      fill="#D9381E"
                      stroke="#FFF8E7"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              );
            })}

          {/* Rendu des 87 Cases du Plateau */}
          {nodesList.map((node) => {
            const pos = node.position;
            const visual = renderTileVisual(node);
            const tileSize = Math.round(visual.size * 1.6);
            const isAvailableBranch =
              isMyChoice && availableMoves.includes(pos);

            const trapsOnNode = traps.filter((t) => t.position === pos);
            const hasCoinTrap = trapsOnNode.some(
              (t) => t.cardEffect === 'trap_coin'
            );
            const hasCursedTrap = trapsOnNode.some(
              (t) => t.cardEffect === 'cursed_dice_trap'
            );

            // Joueurs affichés sur cette case
            const playersHere = players.filter(
              (p) => (displayedPositions[p.id] ?? p.position) === pos
            );

            return (
              <div
                key={pos}
                style={{
                  left: `${node.x}px`,
                  top: `${node.y}px`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute flex items-center justify-center"
              >
                {/* Cercle de la case */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isAvailableBranch) {
                      onSelectMove(pos);
                    } else {
                      setSelectedInspectPos(pos);
                    }
                  }}
                  style={{
                    width: `${tileSize}px`,
                    height: `${tileSize}px`,
                    background: visual.background,
                    border: isAvailableBranch
                      ? '3px solid #E5C158'
                      : visual.border,
                    boxShadow: isAvailableBranch
                      ? '0 4px 14px rgba(0, 0, 0, 0.85)'
                      : visual.boxShadow,
                  }}
                  className={`relative rounded-full flex items-center justify-center transition-transform duration-200 ${
                    visual.extraClass || ''
                  } ${
                    isAvailableBranch
                      ? 'scale-120 z-20 cursor-pointer'
                      : 'hover:scale-110 z-10'
                  }`}
                >
                  {visual.content}

                  {/* Badge de rappel si plusieurs pièges superposés sur la même case */}
                  {hasCoinTrap && hasCursedTrap && (
                    <div className="absolute -bottom-2 -right-2 bg-black/90 border border-[#FFD700] rounded-full px-1 py-0.5 text-[11px] leading-none shadow-md">
                      🥷🏿
                    </div>
                  )}
                </button>

                {/* Pions des joueurs présents sur la case */}
                {playersHere.length > 0 && (
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-1.5 z-30 pointer-events-none"
                  >
                    {playersHere.map((p) => {
                      const isMe = p.id === myPlayerId;
                      const isCurrentTurn = p.id === currentTurnPlayerId;
                      const initial =
                        p.name.trim().charAt(0).toUpperCase() || 'J';

                      return (
                        <div
                          key={p.id}
                          className={`relative flex items-center justify-center ${
                            isCurrentTurn ? 'animate-pawn-bounce' : ''
                          }`}
                        >
                          {/* Étiquette du pseudo au-dessus du pion */}
                          <div
                            className="absolute bottom-full mb-1 px-1.5 py-0.5 rounded-full text-[9px] font-black whitespace-nowrap shadow-md pointer-events-none"
                            style={{
                              backgroundColor: 'rgba(0, 0, 0, 0.85)',
                              color: p.color,
                              border: `1px solid ${p.color}`,
                              textShadow: '0 1px 2px rgba(0,0,0,0.9)',
                            }}
                          >
                            {p.name}
                          </div>

                          {/* Pion circulaire centré sur la case */}
                          <div
                            className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-extrabold text-white shadow-xl transition-transform"
                            style={{
                              backgroundColor: p.color,
                              border: isMe
                                ? '2.5px solid #FFD700'
                                : '2px solid #FFFFFF',
                              boxShadow: isMe
                                ? '0 0 12px rgba(255, 215, 0, 0.9), 0 3px 6px rgba(0, 0, 0, 0.8)'
                                : '0 3px 6px rgba(0, 0, 0, 0.8)',
                            }}
                          >
                            {p.avatar ? (
                              <span className="text-xs sm:text-sm leading-none drop-shadow">
                                {p.avatar}
                              </span>
                            ) : (
                              <span className="text-xs font-black">{initial}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 🔍 Modale d'Inspection d'une Case au clic (_onNodeTap) */}
      {inspectedNode && (
        <div
          className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setSelectedInspectPos(null)}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            className="w-full max-w-sm epic-container rounded-2xl p-5 text-white relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedInspectPos(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-sm font-bold"
            >
              ✕
            </button>

            <div className="flex items-center gap-3 mb-3">
              <div
                className="relative w-12 h-12 shrink-0 rounded-full flex items-center justify-center text-2xl"
                style={{
                  background: inspectedVisual?.background,
                  border: inspectedVisual?.border,
                }}
              >
                {inspectedVisual?.content}
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#FFD700]">
                  Case #{inspectedNode.position}
                </div>
                <h4 className="text-lg font-extrabold">
                  {inspectedTraps.some((t) => t.cardEffect === 'cursed_dice_trap')
                    ? '👹 Piège Dé Maudit'
                    : inspectedTraps.some((t) => t.cardEffect === 'trap_coin')
                    ? '💰 Piège Vole de Pièce'
                    : destroyedPositions.includes(inspectedNode.position)
                    ? 'Case détruite (Explosion)'
                    : ritualFirePosition === inspectedNode.position
                    ? 'Rituel du Feu'
                    : inspectedFrag
                    ? inspectedFrag.name
                    : inspectedNode.label || `Case ${inspectedNode.position}`}
                </h4>
              </div>
            </div>

            <p className="text-sm text-gray-300 leading-relaxed mb-4">
              {inspectedTraps.some((t) => t.cardEffect === 'cursed_dice_trap')
                ? 'Un piège de Dé Maudit a été placé sur cette case ! Le prochain joueur qui s\'arrêtera ici verra son dé maudit limité à 3 maximum.'
                : inspectedTraps.some((t) => t.cardEffect === 'trap_coin')
                ? 'Un piège Vole de Pièce a été posé sur cette case ! Le prochain joueur qui s\'arrêtera ici se fera dérober 1 pièce au profit du poseur.'
                : destroyedPositions.includes(inspectedNode.position)
                ? 'Ce chemin a été détruit par la carte légendaire Explosion et est désormais infranchissable.'
                : ritualFirePosition === inspectedNode.position
                ? 'Si vous possédez 3 fragments et vous arrêtez sur cette case, vous déclenchez l\'épreuve du Rituel du Feu pour gagner votre 4e fragment !'
                : inspectedNode.description}
            </p>

            {inspectedTraps.length > 0 && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-950/60 border border-red-500/50 text-xs">
                <div className="font-bold text-red-300 mb-1">
                  ⚠️ Pièges actifs sur cette case :
                </div>
                {inspectedTraps.map((t, i) => (
                  <div key={i} className="text-red-200">
                    •{' '}
                    {t.cardEffect === 'trap_coin'
                      ? '🥷🏿 Piège à Pièce (-1 🪙)'
                      : '👹 Piège Dé Maudit (Dé max 3)'}{' '}
                    posé par <b>{t.placedByPlayerName}</b>
                  </div>
                ))}
              </div>
            )}

            {inspectedPlayers.length > 0 && (
              <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-xs">
                <div className="font-bold text-[#FFD700] mb-1.5">
                  Joueurs sur cette case :
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {inspectedPlayers.map((p) => (
                    <span
                      key={p.id}
                      className="px-2 py-1 rounded-full font-bold flex items-center gap-1"
                      style={{
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        border: `1px solid ${p.color}`,
                        color: p.color,
                      }}
                    >
                      <span>{p.avatar}</span>
                      <span>{p.name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
