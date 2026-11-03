import React, { useEffect, useState } from 'react';
import { FRAGMENTS } from '../game/boardData';
import { DUEL_MINIGAME_CATALOG, GameEngine, MINIGAME_CATALOG, MULTIPLAYER_ROULETTE_CATALOG } from '../game/engine';
import { MINI_GAME_GUIDES } from '../game/miniGameGuides';
import { GameState, Player } from '../types/game';
import { BoardView } from './BoardView';
import { DiceFace } from './DiceRoller';
import { MiniGameInstructions } from './minigames/MiniGameInstructions';
import { MiniGameStage } from './minigames/MiniGameStage';
import { SnakeRoyaleGame } from './minigames/SnakeRoyale';
import { ImpulseTagGame } from './minigames/ImpulseTag';
import { SumoBattleGame } from './minigames/SumoBattle';
import { TankBattleGame } from './minigames/TankBattle';
import { RacingGame } from './minigames/RacingGame';
import { SprintGame } from './minigames/SprintGame';
import { ColorHuntGame } from './minigames/ColorHunt';
import { SynchroPartyGame } from './minigames/SynchroParty';
import {
  BasketDuelGame,
  PongDuelGame,
  PenaltyDuelGame,
} from './minigames/MiniGameModal';
import { PocoDelMurteModal } from './PocoDelMurteModal';
import { VictoryModal } from './VictoryModal';
import { NarratorRulesModal } from './NarratorRulesModal';
import { DiceNarratorAnnouncer } from './DiceNarratorAnnouncer';
import narratorShopImg from '../assets/narrator-shop-cropped.png';
import { MiniGameWheelRoulette } from './minigames/MiniGameWheelRoulette';
import { MiniGameRulesBriefing } from './minigames/MiniGameRulesBriefing';
import { MiniGameResultsView } from './minigames/MiniGameResultsView';

interface TvViewProps {
  gameState: GameState;
  displayedPositions: Record<string, number>;
  isHost: boolean;
  onStartAfterRoulette: () => void;
  onCloseMiniGameResults: () => void;
  onResolvePocoRoulette: () => void;
  onRestart: () => void;
}

export const TvView: React.FC<TvViewProps> = ({
  gameState,
  displayedPositions,
  isHost,
  onStartAfterRoulette,
  onCloseMiniGameResults,
  onResolvePocoRoulette,
  onRestart,
}) => {
  const [showNarrator, setShowNarrator] = useState(
    () => gameState.turnCount <= 1
  );
  const [showTvDice, setShowTvDice] = useState(false);
  const lastTvDiceTsRef = React.useRef<number>(0);

  useEffect(() => {
    const ts = gameState.lastDice?.timestamp || 0;
    if (gameState.lastDice && ts > lastTvDiceTsRef.current && !showNarrator) {
      lastTvDiceTsRef.current = ts;
      setShowTvDice(true);
    }
  }, [gameState.lastDice, showNarrator]);

  const currentTurnPlayer =
    gameState.players.find((p) => p.id === gameState.currentTurnPlayerId) ||
    gameState.players[0];

  const rankings = GameEngine.computeRankings(gameState.players);

  const stepsRemaining = gameState.pendingMovement
    ? gameState.pendingMovement.stepsRemaining
    : 0;
  const availableMoves =
    gameState.pendingMovement && gameState.pendingMovement.stepsRemaining > 0
      ? gameState.pendingMovement.availableNextPositions
      : [];

  const shopPlayer = gameState.shopOpenForPlayerId
    ? gameState.players.find((p) => p.id === gameState.shopOpenForPlayerId)
    : undefined;

  const winnerPlayer = gameState.winnerId
    ? gameState.players.find((p) => p.id === gameState.winnerId)
    : undefined;

  const lastRollerPlayer = gameState.lastDice
    ? gameState.players.find((p) => p.id === gameState.lastDice?.playerId)
    : undefined;

  // Fragment positions (position -> fragmentId)
  const fragmentPositions: Record<number, number> = {};
  Object.entries(gameState.fragmentMap).forEach(([posStr, fid]) => {
    fragmentPositions[Number(fid)] = Number(posStr);
  });

  const getRankBadge = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-[#0E0E0E] text-white flex flex-col md:flex-row select-none">
      {/* ====================================================================
          ZONE PRINCIPALE GAUCHE : PLATEAU GÉANT & ÉVÉNEMENTS EN DIRECT
          ==================================================================== */}
      <div className="relative flex-1 h-full overflow-hidden">
        <BoardView
          players={gameState.players}
          displayedPositions={displayedPositions}
          currentTurnPlayerId={gameState.currentTurnPlayerId}
          myPlayerId=""
          availableMoves={[]}
          stepsRemaining={stepsRemaining}
          ritualFirePosition={gameState.ritualFirePosition}
          fragmentMap={gameState.fragmentMap}
          traps={gameState.traps}
          destroyedPositions={gameState.destroyedPositions}
          blockedPaths={gameState.blockedPaths}
          onSelectMove={() => {}}
        />

        {/* 📺 BANDEAU SUPÉRIEUR TÉLÉVISION */}
        <div className="absolute top-4 inset-x-4 z-30 pointer-events-none flex flex-wrap items-start justify-between gap-3">
          {/* Badge Mode TV + Salle + Tour */}
          <div className="px-4 py-2.5 rounded-2xl bg-[#181614]/95 border-2 border-[#D4AF37] shadow-2xl flex items-center gap-3">
            <span className="text-2xl">📺</span>
            <div>
              <div className="text-[10px] font-black uppercase tracking-widest text-[#D4AF37]">
                ÉCRAN TÉLÉVISION • SALLE {gameState.roomId}
              </div>
              <div className="text-sm font-black text-white">
                Tour #{gameState.turnCount} • {gameState.players.length} Joueurs
              </div>
            </div>
          </div>

          {/* Indicateur Géant du Joueur Actif */}
          {currentTurnPlayer && (
            <div className="px-5 py-2.5 rounded-2xl bg-[#1A281F]/95 border-2 border-[#4E875F] shadow-2xl flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-xl border-2 border-white shadow"
                style={{ backgroundColor: currentTurnPlayer.color }}
              >
                {currentTurnPlayer.avatar}
              </div>
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-[#6FA37F]">
                  TOUR ACTUEL SUR LE PLATEAU
                </div>
                <div className="text-base font-black text-white flex items-center gap-2">
                  <span style={{ color: currentTurnPlayer.color }}>
                    {currentTurnPlayer.name}
                  </span>
                  <span className="text-xs text-gray-300 font-bold">
                    ({currentTurnPlayer.role.emoji} {currentTurnPlayer.role.name})
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 💰 INDICATEUR SI UN JOUEUR EST DANS LA BOUTIQUE OU CHOISIT SON ADVERSAIRE 1V1 */}
        {gameState.pendingDuelChoice && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
            <div className="px-5 py-3 rounded-2xl bg-[#2A1215]/95 border-2 border-[#E07A2E] shadow-2xl flex items-center gap-3">
              <span className="text-3xl">⚔️</span>
              <div>
                <div className="text-xs font-black uppercase text-[#D4AF37]">
                  CASE DUEL 1 CONTRE 1 (CASE #{gameState.pendingDuelChoice.position})
                </div>
                <div className="text-sm font-bold text-white">
                  <b>{gameState.pendingDuelChoice.challengerName}</b> choisit son adversaire sur son téléphone...
                </div>
              </div>
            </div>
          </div>
        )}

        {shopPlayer && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
            <div className="px-5 py-3 rounded-3xl bg-[#16120F]/95 border-2 border-[#D4AF37] shadow-[0_0_35px_rgba(212,175,55,0.4)] flex items-center gap-3.5">
              <img
                src={narratorShopImg}
                alt="Don Fuego"
                className="w-12 h-14 object-contain drop-shadow"
              />
              <div>
                <div className="text-xs font-black uppercase tracking-wider text-[#D4AF37]">
                  ÉCHOPPE DE DON FUEGO OUVERTE SUR MOBILE
                </div>
                <div className="text-sm font-bold text-white">
                  <b style={{ color: shopPlayer.color }}>{shopPlayer.name}</b>{' '}
                  consulte les cartes magiques ({shopPlayer.coins} 🪙 en poche)...
                </div>
              </div>
            </div>
          </div>
        )}

        {gameState.activeBanquo && (
          <div className="absolute inset-0 z-40 bg-black/75 flex items-center justify-center p-6">
            <div className="w-full max-w-lg epic-container rounded-3xl p-6 text-center">
              <div className="text-5xl mb-2">🎲💰</div>
              <h3 className="text-3xl font-black text-[#D4AF37]">
                CARTE BANQUO EN COURS !
              </h3>
              <p className="text-sm text-gray-200 mt-1 mb-5">
                <b>{gameState.activeBanquo.collectorName}</b> réclame son dû !
                Tous les adversaires lancent le dé sur leur téléphone.
              </p>
              <div className="space-y-2 text-left">
                {gameState.players
                  .filter(
                    (p) => p.id !== gameState.activeBanquo?.collectorPlayerId
                  )
                  .map((p) => {
                    const res = gameState.activeBanquo?.results[p.id];
                    return (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl bg-black/50 border border-white/15 flex items-center justify-between text-sm"
                      >
                        <span className="font-extrabold" style={{ color: p.color }}>
                          {p.avatar} {p.name}
                        </span>
                        {res ? (
                          <span className="text-[#D4AF37] font-black">
                            🎲 Dé : {res.dice} ➔ Donne {res.stolen} 🪙
                          </span>
                        ) : (
                          <span className="text-gray-400 animate-pulse font-bold">
                            ⏳ Lance son dé sur son téléphone...
                          </span>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* 🔔 BANDEAU D'ACTUALITÉ EN BAS DU PLATEAU TV */}
        {gameState.notification && (
          <div className="absolute bottom-4 left-4 right-16 z-30 pointer-events-none flex justify-center">
            <div className="px-5 py-3 rounded-2xl bg-[#141311]/95 border-2 border-[#D4AF37] text-white text-sm font-extrabold shadow-2xl flex items-center gap-3 max-w-2xl">
              <span className="text-2xl">
                {gameState.notification.icon || '🔔'}
              </span>
              <span>{gameState.notification.text}</span>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          PANNEAU LATÉRAL DROIT PERMANENT : SCORES, FRAGMENTS & INFOS PLATEAU
          ==================================================================== */}
      <div className="w-full md:w-96 lg:w-[410px] h-64 md:h-full bg-[#151412] border-t-2 md:border-t-0 md:border-l-2 border-[#D4AF37] flex flex-col z-30 shrink-0">
        {/* En-tête Tableau des Scores */}
        <div className="p-4 bg-[#1E1C19] border-b border-[#D4AF37]/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🏆</span>
            <div>
              <h2 className="text-base font-black text-[#D4AF37] uppercase tracking-wider">
                Classement & Scores en Direct
              </h2>
              <p className="text-[11px] text-gray-300">
                Objectif : 4 Fragments + Sanctuaire (Case 26)
              </p>
            </div>
          </div>
        </div>

        {/* Cartes détaillées de chaque joueur */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {rankings.map((rankItem) => {
            const p = gameState.players.find(
              (pl) => pl.id === rankItem.playerId
            );
            if (!p) return null;
            const isTurn = p.id === gameState.currentTurnPlayerId;
            const lastRoll =
              gameState.lastDice?.playerId === p.id
                ? gameState.lastDice.value
                : p.lastDiceRoll;

            return (
              <div
                key={p.id}
                className={`p-3 rounded-2xl border-2 transition-all ${
                  isTurn
                    ? 'bg-[#1D2D22] border-[#4E875F] shadow-lg'
                    : 'bg-[#1E1D1B] border-white/12'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl font-black w-6 text-center">
                      {getRankBadge(rankItem.rank)}
                    </span>
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-lg border-2 border-white shrink-0"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.avatar}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-black text-sm truncate"
                          style={{ color: p.color }}
                        >
                          {p.name}
                        </span>
                        {isTurn && (
                          <span className="px-1.5 py-0.5 rounded bg-[#4E875F] text-white text-[9px] font-black">
                            EN JEU
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-300 truncate">
                        {p.role.emoji} {p.role.name}
                      </div>
                    </div>
                  </div>

                  {/* Statistiques rapides : Pièces, Position, Cartes, Dernier Dé */}
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-[#D4AF37]">
                      🪙 {p.coins}
                    </div>
                    <div className="text-[11px] text-gray-300 font-bold">
                      📍 Case {displayedPositions[p.id] ?? p.position} • 🃏{' '}
                      {p.cards.length}
                      {lastRoll !== undefined ? ` • 🎲 ${lastRoll}` : ''}
                    </div>
                  </div>
                </div>

                {/* Les 4 Emplacements de Fragments Élémentaires */}
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-white/10">
                  {[1, 2, 3, 4].map((fid) => {
                    const frag = FRAGMENTS[fid];
                    const owned = p.fragmentIds.includes(fid);
                    return (
                      <div
                        key={fid}
                        className={`py-1 px-1.5 rounded-lg border flex items-center justify-center gap-1 text-xs font-extrabold ${
                          owned
                            ? 'bg-[#D4AF37]/25 border-[#D4AF37] text-white'
                            : 'bg-black/40 border-white/10 text-gray-500 opacity-40'
                        }`}
                      >
                        <span>{frag.emoji}</span>
                        <span className="text-[10px]">{frag.shortName}</span>
                      </div>
                    );
                  })}
                </div>

                {/* États actifs sur le joueur */}
                {(p.cursedDice ||
                  p.blessedDice ||
                  p.sprintBoost ||
                  p.isBlocked ||
                  p.isBlockedFromFragments) && (
                  <div className="flex flex-wrap gap-1 mt-2 pt-1.5 border-t border-white/10">
                    {p.cursedDice && (
                      <span className="px-2 py-0.5 rounded bg-[#6E1E14] text-[9px] font-black text-white">
                        💀 Dé Maudit
                      </span>
                    )}
                    {p.blessedDice && (
                      <span className="px-2 py-0.5 rounded bg-[#9A7B1C] text-[9px] font-black text-white">
                        ✨ Dé Bénit
                      </span>
                    )}
                    {p.sprintBoost && (
                      <span className="px-2 py-0.5 rounded bg-[#B85D19] text-[9px] font-black text-white">
                        🏃 Sprint +3
                      </span>
                    )}
                    {p.isBlocked && (
                      <span className="px-2 py-0.5 rounded bg-red-900 text-[9px] font-black text-white">
                        🌪️ Tour sauté
                      </span>
                    )}
                    {p.isBlockedFromFragments && (
                      <span className="px-2 py-0.5 rounded bg-purple-900 text-[9px] font-black text-white">
                        🐍 Bloqué Fragments
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Pied de panneau : Emplacement des Fragments & Rituel sur la Carte */}
        <div className="p-3.5 bg-[#1B1916] border-t border-[#D4AF37]/40 space-y-2 text-xs">
          <div className="font-black uppercase text-[10px] tracking-wider text-[#D4AF37]">
            🗺️ État des Reliques sur le Plateau
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[1, 2, 3, 4].map((fid) => {
              const frag = FRAGMENTS[fid];
              const pos = fragmentPositions[fid] ?? frag.defaultPosition;
              return (
                <div
                  key={fid}
                  className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 flex items-center justify-between font-bold"
                >
                  <span>
                    {frag.emoji} {frag.shortName}
                  </span>
                  <span className="text-[#D4AF37]">Case {pos}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] pt-1 text-gray-300 font-bold">
            <span>
              🌋 Rituel du Feu :{' '}
              <b className="text-[#D4AF37]">
                {gameState.ritualFirePosition !== null
                  ? `Actif (Case ${gameState.ritualFirePosition})`
                  : 'En sommeil'}
              </b>
            </span>
            <span>⚠️ Pièges : {gameState.traps.length}</span>
          </div>
        </div>
      </div>

      {/* ====================================================================
          SUPERPOSITIONS PLEIN ÉCRAN TV : MINI-JEUX, POCO DEL MUERTE & VICTOIRE
          ==================================================================== */}
      {gameState.status === 'minigame' && gameState.activeMiniGame && (
        <TvMiniGameBroadcast
          session={gameState.activeMiniGame}
          players={gameState.players}
          isHost={isHost}
          onStartAfterRoulette={onStartAfterRoulette}
          onCloseResults={onCloseMiniGameResults}
        />
      )}

      {gameState.status === 'poco_roulette' && gameState.activePocoRoulette && (
        <PocoDelMurteModal
          session={gameState.activePocoRoulette}
          myPlayerId="tv"
          isHost={isHost}
          onResolve={onResolvePocoRoulette}
        />
      )}

      {/* 🎲 Annonceur Narrateur du Dé sur TV (fermeture auto au bout de 6s pour ne pas bloquer l'écran TV sans souris) */}
      <DiceNarratorAnnouncer
        isOpen={showTvDice && !showNarrator}
        onClose={() => setShowTvDice(false)}
        lastDice={gameState.lastDice}
        activePlayerName={currentTurnPlayer?.name}
        autoCloseTimeoutMs={6000}
      />

      {/* 🎩 Modale Narrateur Grand Écran */}
      <NarratorRulesModal
        isOpen={showNarrator}
        onClose={() => setShowNarrator(false)}
        isTv
      />

      {gameState.status === 'gameover' && winnerPlayer && (
        <VictoryModal
          winner={winnerPlayer}
          players={gameState.players}
          rankings={gameState.rankings}
          onRestart={onRestart}
        />
      )}
    </div>
  );
};

// ============================================================================
// 🎮 DIFFUSION TÉLÉVISION DES MINI-JEUX (Roulette, Règles, Direct, Podium)
// ============================================================================
const TvMiniGameBroadcast: React.FC<{
  session: NonNullable<GameState['activeMiniGame']>;
  players: Player[];
  isHost: boolean;
  onStartAfterRoulette: () => void;
  onCloseResults: () => void;
}> = ({ session, players, isHost, onStartAfterRoulette, onCloseResults }) => {
  const pool = session.isDuel ? DUEL_MINIGAME_CATALOG : MULTIPLAYER_ROULETTE_CATALOG;
  const [rouletteIdx, setRouletteIdx] = useState(0);
  const [rouletteDone, setRouletteDone] = useState(false);

  const gameMeta =
    MINIGAME_CATALOG.find((m) => m.type === session.type) ||
    MINIGAME_CATALOG[0];

  useEffect(() => {
    if (session.phase !== 'roulette') return;
    setRouletteDone(false);
    const targetIdx = Math.max(
      0,
      pool.findIndex((g) => g.type === session.type)
    );
    let step = 0;
    const totalSteps = pool.length * 3 + targetIdx;

    const timer = setInterval(() => {
      step++;
      setRouletteIdx(step % pool.length);
      if (step >= totalSteps) {
        clearInterval(timer);
        setRouletteIdx(targetIdx);
        setRouletteDone(true);
      }
    }, 110);

    return () => clearInterval(timer);
  }, [session.phase, session.type, pool]);

  // 1. ROULETTE DU MAÎTRE SUR LA TV
  if (session.phase === 'roulette') {
    return (
      <MiniGameWheelRoulette
        session={session}
        isHost={isHost}
        isTv={true}
        onStartAfterRoulette={onStartAfterRoulette}
      />
    );
  }

  // 2. BRIEFING (RÈGLES DU MAÎTRE EN BD) SUR LA TV
  if (session.phase === 'briefing') {
    return (
      <MiniGameRulesBriefing
        session={session}
        players={players}
        myPlayerId=""
        isHost={isHost}
        isTv={true}
      />
    );
  }

  // 3. MINI-JEU EN COURS SUR LES TÉLÉPHONES (PHASE 'playing')
  if (session.phase === 'playing') {
    // 🐍 Sur la TV pour Snake Royale : Vue panoramique complète de toute la carte en direct !
    if (session.type === 'snake_royale') {
      return (
        <div className="fixed inset-0 z-50 bg-[#0B0F12] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-white/20 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🐍</span>
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-wider">
                  SNAKE ROYALE — DIFFUSION GRAND ÉCRAN
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Vue panoramique de toute la carte en direct • Contrôlez vos serpents sur vos téléphones !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-300 flex items-center gap-1.5">
                🍏 CHASSE AUX POMMES EN DIRECT
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <SnakeRoyaleGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // ⚡ Sur la TV pour Impulse Tag : Vue grand écran en direct du stade multi-buts !
    if (session.type === 'impulse_tag') {
      return (
        <div className="fixed inset-0 z-50 bg-[#080A0E] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-white/20 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">⚡</span>
              <div>
                <h2 className="text-xl font-black text-white uppercase tracking-wider">
                  IMPULSE TAG — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Défense de but multi-balles en direct • 2 buts concédés = élimination directe !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500 text-amber-300 animate-pulse flex items-center gap-1.5">
                ⚡ MULTI-BALLES ACTIF
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <ImpulseTagGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🤼 Sur la TV pour Sumo Battle : Vue grand écran en direct du Dohyo !
    if (session.type === 'push_battle') {
      return (
        <div className="fixed inset-0 z-50 bg-[#0e0a14] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-[#f472b6]/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🤼</span>
              <div>
                <h2 className="text-xl font-black text-[#f472b6] uppercase tracking-wider">
                  SUMO BATTLE — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Combat de sumos en direct • Poussez les rivaux hors du ring qui rétrécit !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-pink-950/80 border border-pink-500 text-pink-300 animate-pulse flex items-center gap-1.5">
                🔥 CHARGE & ENFLAMMEMENT
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <SumoBattleGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 💥 Sur la TV pour Tank Battle : Vue grand écran de l'arène de blindés !
    if (session.type === 'tank_battle') {
      return (
        <div className="fixed inset-0 z-50 bg-[#15110c] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-amber-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">💥</span>
              <div>
                <h2 className="text-xl font-black text-amber-400 uppercase tracking-wider">
                  TANK BATTLE — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Bataille de blindés en direct • Ricochets et zone rétrécie !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500 text-amber-300 animate-pulse flex items-center gap-1.5">
                💣 BATTLE ROYALE TANKS
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <TankBattleGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🏎️ Sur la TV pour Road Drift Duel : Vue grand écran du circuit de course !
    if (session.type === 'road_drift_duel') {
      return (
        <div className="fixed inset-0 z-50 bg-[#1e3a22] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-emerald-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🏎️</span>
              <div>
                <h2 className="text-xl font-black text-emerald-400 uppercase tracking-wider">
                  COURSE ROAD DRIFT — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Grand Prix en direct • Vitesse pure et dérapages dans les virages !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-300 animate-pulse flex items-center gap-1.5">
                🏁 2 TOURS DE CIRCUIT
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <RacingGame
              players={
                session.participants && session.participants.length > 0
                  ? players.filter((p) => session.participants.includes(p.id))
                  : players
              }
              myPlayerId=""
              isTraining={false}
              isTvMode={true}
              mapIndex={session.mapIndex}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🏃 Sur la TV pour Sprint 300m : Vue panoramique intégrale de la piste d'athlétisme !
    if (session.type === 'sprint') {
      return (
        <div className="fixed inset-0 z-50 bg-[#0b1020] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-amber-400/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🏃</span>
              <div>
                <h2 className="text-xl font-black text-amber-400 uppercase tracking-wider">
                  SPRINT 300M — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Vue panoramique intégrale • Les 300 mètres du stade olympique en un coup d'œil !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-red-950/80 border border-red-500 text-red-300 animate-pulse flex items-center gap-1.5">
                ⚡ 300 MÈTRES SPRINT
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <SprintGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🎨 Sur la TV pour Color Hunt : Vue grand écran de la chasse aux couleurs !
    if (session.type === 'colorhunt') {
      return (
        <div className="fixed inset-0 z-50 bg-[#0a0a0f] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-purple-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🎨</span>
              <div>
                <h2 className="text-xl font-black text-purple-400 uppercase tracking-wider">
                  COLOR HUNT — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Chasse aux couleurs en direct • Capturez la teinte demandée !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-purple-950/80 border border-purple-500 text-purple-300 animate-pulse flex items-center gap-1.5">
                🎯 5 MANCHES DE DÉTECTION
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <ColorHuntGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🔗 Sur la TV pour Synchro Party : Vue grand écran des questions et synchronisations !
    if (session.type === 'synchro') {
      return (
        <div className="fixed inset-0 z-50 bg-[#0b1020] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-indigo-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🔗</span>
              <div>
                <h2 className="text-xl font-black text-indigo-400 uppercase tracking-wider">
                  SYNCHRO PARTY — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Télépathie de salon en direct • Trouvez le même mot que vos coéquipiers !
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-indigo-950/80 border border-indigo-500 text-indigo-300 animate-pulse flex items-center gap-1.5">
                ✨ TÉLÉPATHIE D'ÉQUIPE
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
            <SynchroPartyGame
              players={players}
              myPlayerId=""
              isTvMode={true}
              onFinish={() => {}}
            />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🏀 Sur la TV pour Basket Duel 1v1 : Vue grand écran du terrain de basket !
    if (session.type === 'basket_duel') {
      const challenger = players.find((p) => p.id === session.duelChallengerId);
      const opponent = players.find((p) => p.id === session.duelOpponentId);
      return (
        <div className="fixed inset-0 z-50 bg-[#0f1411] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-amber-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🏀</span>
              <div>
                <h2 className="text-xl font-black text-amber-400 uppercase tracking-wider">
                  BASKET DUEL 1V1 — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Face-à-face en direct • {challenger?.name || 'Joueur 1'} VS {opponent?.name || 'Joueur 2'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500 text-amber-300 animate-pulse flex items-center gap-1.5">
                ⚔️ DUEL 1 CONTRE 1
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
              <BasketDuelGame
                challengerName={challenger?.name}
                opponentName={opponent?.name}
                challengerAvatar={challenger?.avatar}
                opponentAvatar={opponent?.avatar}
                isTvMode={true}
                onFinish={() => {}}
              />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // 🏓 Sur la TV pour Pong Duel 1v1 : Vue grand écran de la table d'arcade !
    if (session.type === 'pong_duel') {
      const challenger = players.find((p) => p.id === session.duelChallengerId);
      const opponent = players.find((p) => p.id === session.duelOpponentId);
      return (
        <div className="fixed inset-0 z-50 bg-[#060b14] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-cyan-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">🏓</span>
              <div>
                <h2 className="text-xl font-black text-cyan-400 uppercase tracking-wider">
                  PONG CLASSIQUE 1V1 — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Duel d'arcade en direct • {challenger?.name || 'Joueur 1'} VS {opponent?.name || 'Joueur 2'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-500 text-cyan-300 animate-pulse flex items-center gap-1.5">
                ⚔️ DUEL 1 CONTRE 1
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
              <PongDuelGame
                challengerName={challenger?.name}
                opponentName={opponent?.name}
                challengerAvatar={challenger?.avatar}
                opponentAvatar={opponent?.avatar}
                isTvMode={true}
                onFinish={() => {}}
              />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    // ⚽ Sur la TV pour Penalty Duel 1v1 : Vue grand écran de la séance de tirs au but !
    if (session.type === 'penalty_duel') {
      const challenger = players.find((p) => p.id === session.duelChallengerId);
      const opponent = players.find((p) => p.id === session.duelOpponentId);
      return (
        <div className="fixed inset-0 z-50 bg-[#0d1810] flex flex-col p-4 text-white">
          <div className="flex items-center justify-between px-6 py-2.5 rounded-2xl bg-black/80 border border-emerald-500/60 mb-2 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="text-3xl">⚽</span>
              <div>
                <h2 className="text-xl font-black text-emerald-400 uppercase tracking-wider">
                  TIRS AU BUT 1V1 — DIRECT TÉLÉVISION
                </h2>
                <p className="text-xs text-gray-300 font-bold">
                  📺 Séance de penalty en direct • {challenger?.name || 'Joueur 1'} VS {opponent?.name || 'Joueur 2'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-black">
              <span className="px-3.5 py-1.5 rounded-xl bg-emerald-950/80 border border-emerald-500 text-emerald-300 animate-pulse flex items-center gap-1.5">
                ⚔️ DUEL 1 CONTRE 1
              </span>
            </div>
          </div>
          <div className="flex-1 w-full min-h-0 flex items-center justify-center">
            <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
              <PenaltyDuelGame
                challengerName={challenger?.name}
                opponentName={opponent?.name}
                challengerAvatar={challenger?.avatar}
                opponentAvatar={opponent?.avatar}
                isTvMode={true}
                onFinish={() => {}}
              />
            </MiniGameStage>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-6">
        <div className="w-full max-w-2xl bg-[#16171E] border border-white/15 rounded-3xl p-6 text-center text-white space-y-5 shadow-2xl">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-emerald-400">
              📺 EN DIRECT SUR LES TÉLÉPHONES DES JOUEURS
            </span>
            <h2 className="text-3xl font-black text-white mt-1">
              {gameMeta.emoji} {session.title}
            </h2>
          </div>

          <div className="p-4 rounded-2xl bg-[#121110] border border-white/15 text-left">
            <p className="text-lg font-bold text-amber-300">{MINI_GAME_GUIDES[session.type].goal}</p>
            <p className="text-sm text-gray-200 mt-2">{MINI_GAME_GUIDES[session.type].preparation}</p>
          </div>

          <div className="space-y-2 text-left">
            <div className="text-xs font-black uppercase text-emerald-400">
              Progression des joueurs en temps réel :
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {session.participants.map((pid) => {
                const p = players.find((pl) => pl.id === pid);
                const isDone = Boolean(session.finished[pid]);
                const sc = session.scores[pid];
                return (
                  <div
                    key={pid}
                    className={`p-3.5 rounded-2xl border-2 flex items-center justify-between ${
                      isDone
                        ? 'bg-[#1D2D22] border-[#4E875F]'
                        : 'bg-black/50 border-white/15'
                    }`}
                  >
                    <span
                      className="font-extrabold text-sm flex items-center gap-2"
                      style={{ color: p?.color || '#FFFFFF' }}
                    >
                      <span className="text-xl">{p?.avatar}</span>
                      <span>{p?.name}</span>
                    </span>
                    <span className="font-black text-sm">
                      {isDone && sc !== undefined ? (
                        <span className="text-[#6FA37F]">
                          {session.type === 'snake_royale'
                            ? sc >= 10000
                              ? `👑 1er (${sc % 10000} 🍎)`
                              : `✅ ${sc} 🍎`
                            : session.type === 'road_drift_duel'
                            ? (sc >= 1000
                                ? '🥇 1er'
                                : sc >= 750
                                ? '🥈 2e'
                                : sc >= 500
                                ? '🥉 3e'
                                : '4e')
                            : session.type === 'impulse_tag'
                            ? `✅ ${sc >= 100 ? '🥇 1er • 100 pts' : sc >= 70 ? '🥈 2e • 70 pts' : sc >= 45 ? '🥉 3e • 45 pts' : '4e • 20 pts'}`
                            : session.type === 'perfect_stop'
                            ? `🎯 Écart : ${Math.max(0, (10000 - sc) / 1000).toFixed(2)}s`
                            : `✅ ${sc} pts`}
                        </span>
                      ) : (
                        <span className="text-[#D4AF37] animate-pulse">
                          🎮 En cours...
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. RÉSULTATS & PODIUM SUR LA TV (PHASE 'results')
  return (
    <MiniGameResultsView
      session={session}
      players={players}
      myPlayerId=""
      isHost={isHost}
      isTv={true}
      onCloseResults={onCloseResults}
    />
  );
};
