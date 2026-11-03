import React, { useEffect, useState, useRef } from 'react';
import { DUEL_MINIGAME_CATALOG, MINIGAME_CATALOG, MULTIPLAYER_ROULETTE_CATALOG } from '../../game/engine';
import { MiniGameSession, Player } from '../../types/game';
import { MINI_GAME_GUIDES } from '../../game/miniGameGuides';
import { MiniGameInstructions } from './MiniGameInstructions';
import { MiniGameCountdown, MiniGameStage } from './MiniGameStage';
import { useMiniGameClock } from './useMiniGameClock';
import { SnakeRoyaleGame } from './SnakeRoyale';
import { ImpulseTagGame } from './ImpulseTag';
import { SumoBattleGame } from './SumoBattle';
import { TankBattleGame } from './TankBattle';
import { RacingGame } from './RacingGame';
import { SprintGame } from './SprintGame';
import { ColorHuntGame } from './ColorHunt';
import { SynchroPartyGame } from './SynchroParty';
import { MiniGameWheelRoulette } from './MiniGameWheelRoulette';
import { MiniGameRulesBriefing } from './MiniGameRulesBriefing';
import { MiniGameResultsView } from './MiniGameResultsView';

interface MiniGameModalProps {
  session: MiniGameSession;
  players?: Player[];
  myPlayerId: string;
  isHost?: boolean;
  isTraining?: boolean;
  onStartAfterRoulette?: () => void;
  onReadyForMiniGame?: () => void;
  onSubmitScore: (score: number) => void;
  onCloseResults?: () => void;
  onCloseTraining?: () => void;
}

export const MiniGameModal: React.FC<MiniGameModalProps> = ({
  session,
  players = [],
  myPlayerId,
  isTraining = false,
  onStartAfterRoulette,
  onReadyForMiniGame,
  onSubmitScore,
  onCloseResults,
  onCloseTraining,
  isHost = true,
}) => {
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  // Roulette state (mini_game_roulette.dart)
  const pool = session.isDuel
    ? DUEL_MINIGAME_CATALOG
    : MULTIPLAYER_ROULETTE_CATALOG;
  const [rouletteIdx, setRouletteIdx] = useState(0);
  const [rouletteDone, setRouletteDone] = useState(false);

  const gameMeta =
    MINIGAME_CATALOG.find((m) => m.type === session.type) ||
    MINIGAME_CATALOG[0];

  useEffect(() => {
    setHasSubmitted(false);
    setFinalScore(0);
  }, [session.startedAt, session.type, session.phase]);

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

  const handleFinish = (score: number) => {
    if (hasSubmitted) return;
    const rounded = Math.max(0, Math.round(score));
    setFinalScore(rounded);
    setHasSubmitted(true);
    if (!isTraining) {
      onSubmitScore(rounded);
    }
  };

  // ==========================================================================
  // 🎰 PHASE 1 : ROULETTE DE SÉLECTION DU MINI-JEU (ROUE AVEC LE MAÎTRE)
  // ==========================================================================
  if (session.phase === 'roulette') {
    return (
      <MiniGameWheelRoulette
        session={session}
        isHost={isHost}
        onStartAfterRoulette={onStartAfterRoulette}
      />
    );
  }

  // ==========================================================================
  // 📖 PHASE 2 : OBJECTIF, GESTES ET EXEMPLE AVANT LE DÉPART
  // ==========================================================================
  if (session.phase === 'briefing') {
    return (
      <MiniGameRulesBriefing
        session={session}
        players={players}
        myPlayerId={myPlayerId}
        isHost={isHost}
        isTraining={isTraining}
        onReady={onReadyForMiniGame}
        onCloseTraining={onCloseTraining}
      />
    );
  }

  // ==========================================================================
  // 🏆 PHASE 4 : RÉSULTATS DU MINI-JEU, GAGNANT & SCORES DE TOUS LES JOUEURS
  // ==========================================================================
  if (session.phase === 'results') {
    return (
      <MiniGameResultsView
        session={session}
        players={players}
        myPlayerId={myPlayerId}
        isHost={isHost}
        isTraining={isTraining}
        onCloseResults={isTraining ? onCloseTraining || onCloseResults : onCloseResults}
      />
    );
  }

  const alreadyFinished = session.finished[myPlayerId] || hasSubmitted;
  const challenger = session.duelChallengerId
    ? players.find((p) => p.id === session.duelChallengerId)
    : undefined;
  const opponent = session.duelOpponentId
    ? players.find((p) => p.id === session.duelOpponentId)
    : undefined;
  const isSpectator = !isTraining && !session.participants.includes(myPlayerId);

  // 🎮 JEU EN COURS POUR LE JOUEUR ACTIF OU SPECTATEUR D'UN DUEL 1V1
  if (!alreadyFinished && (isTraining || session.participants.includes(myPlayerId) || session.isDuel)) {
    return (
      <div className="fixed inset-0 z-50 w-screen h-screen h-[100dvh] bg-[#0A0C10] flex flex-col overflow-hidden select-none touch-none text-white">
        {/* Barre Supérieure Minimaliste HUD (Pas de tour jaune, fin et propre) */}
        <header className="h-11 px-3 sm:px-4 bg-[#12141A]/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg shrink-0">{gameMeta.emoji}</span>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-white truncate leading-tight">
                {session.title}
              </h2>
            </div>
            {isSpectator ? (
              <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 animate-pulse flex items-center gap-1">
                👁️ Spectateur du Duel
              </span>
            ) : (
              <span className="hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                {session.isRitualFire
                  ? '🌋 Rituel du Feu'
                  : isTraining
                  ? '🎯 Entraînement'
                  : '🎮 Mini-Jeu'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isTraining && onCloseTraining && (
              <button
                type="button"
                onClick={onCloseTraining}
                className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 active:bg-white/30 text-xs font-bold text-gray-200 transition-colors cursor-pointer"
              >
                ✕ Quitter
              </button>
            )}
          </div>
        </header>

        {/* Espace de Jeu Plein Écran */}
        <main className="flex-1 w-full h-full min-h-0 flex flex-col items-center justify-center relative overflow-hidden p-1 sm:p-2">
          <MiniGameStage key={`${session.type}:${session.startedAt}`} type={session.type} hint={MINI_GAME_GUIDES[session.type].preparation}>
          {session.type === 'quick_math' && (
            <QuickMathGame onFinish={handleFinish} />
          )}
          {session.type === 'perfect_stop' && (
            <PerfectStopGame onFinish={handleFinish} />
          )}
          {session.type === 'basket_duel' && (
            <BasketDuelGame
              challengerName={challenger?.name}
              opponentName={opponent?.name}
              challengerAvatar={challenger?.avatar}
              opponentAvatar={opponent?.avatar}
              isSpectator={isSpectator}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'pong_duel' && (
            <PongDuelGame
              challengerName={challenger?.name}
              opponentName={opponent?.name}
              challengerAvatar={challenger?.avatar}
              opponentAvatar={opponent?.avatar}
              isSpectator={isSpectator}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'penalty_duel' && (
            <PenaltyDuelGame
              challengerName={challenger?.name}
              opponentName={opponent?.name}
              challengerAvatar={challenger?.avatar}
              opponentAvatar={opponent?.avatar}
              isSpectator={isSpectator}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'memory_ritual' && (
            <RitualFireMemoryGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'snake_royale' && (
            <SnakeRoyaleGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'impulse_tag' && (
            <ImpulseTagGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'push_battle' && (
            <SumoBattleGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'tank_battle' && (
            <TankBattleGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'road_drift_duel' && (
            <RacingGame
              players={
                session.participants && session.participants.length > 0
                  ? players.filter((p) => session.participants.includes(p.id))
                  : players
              }
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              mapIndex={session.mapIndex}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'sprint' && (
            <SprintGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'colorhunt' && (
            <ColorHuntGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          {session.type === 'synchro' && (
            <SynchroPartyGame
              players={players}
              myPlayerId={myPlayerId}
              isTraining={isTraining}
              onFinish={handleFinish}
            />
          )}
          </MiniGameStage>
        </main>
      </div>
    );
  }

  // 👁️ SPECTATEUR OU JOUEUR AYANT DÉJÀ TERMINÉ : FENÊTRE MODALE ÉLÉGANTE SANS TOUR JAUNE
  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16171E] border border-white/15 rounded-3xl overflow-hidden flex flex-col text-white shadow-2xl">
        {/* Header */}
        <div className="p-4 bg-[#1F212A] border-b border-white/10 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
              {session.isRitualFire
                ? '🌋 ÉPREUVE DU RITUEL DU FEU'
                : isTraining
                ? '🎯 MODE ENTRAÎNEMENT'
                : '🎮 MINI-JEU EN COURS'}
            </span>
            <h2 className="text-xl font-black text-white">{session.title}</h2>
          </div>
          {isTraining && onCloseTraining && (
            <button
              onClick={onCloseTraining}
              className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
            >
              ✕ Quitter
            </button>
          )}
        </div>

        {/* Zone de Contenu */}
        <div className="p-5 flex-1 flex flex-col items-center justify-center min-h-[340px]">
          {!isTraining && !session.participants.includes(myPlayerId) ? (
            <div className="text-center space-y-4 w-full">
              <div className="text-5xl">⚔️👀</div>
              <h3 className="text-xl font-black text-white">
                DUEL 1 CONTRE 1 EN COURS !
              </h3>
              <p className="text-xs text-gray-300">
                Les deux duellistes s'affrontent actuellement. Les résultats s'afficheront dès la fin du duel !
              </p>
              <div className="space-y-2 pt-2 text-left">
                {session.participants.map((pid) => {
                  const p = players.find((pl) => pl.id === pid);
                  const isDone = Boolean(session.finished[pid]);
                  const sc = session.scores[pid];
                  return (
                    <div
                      key={pid}
                      className="p-3 rounded-xl bg-black/50 border border-white/15 flex items-center justify-between text-xs"
                    >
                      <span
                        className="font-extrabold text-sm"
                        style={{ color: p?.color || '#FFFFFF' }}
                      >
                        {p ? `${p.avatar} ${p.name}` : 'Duelliste'}
                      </span>
                      <span className="font-black text-emerald-400">
                        {isDone && sc !== undefined
                          ? `✅ ${sc} pts`
                          : '⚔️ En plein duel...'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="text-6xl animate-bounce">
                {session.isRitualFire
                  ? finalScore >= 100
                    ? '🔥🏆'
                    : '💀'
                  : '🏁'}
              </div>
              <h3 className="text-2xl font-black text-white">
                {session.isRitualFire
                  ? finalScore >= 100
                    ? 'RITUEL RÉUSSI !'
                    : 'RITUEL ÉCHOUÉ...'
                  : 'Terminé !'}
              </h3>
              <p className="text-base text-gray-200">
                {session.type === 'perfect_stop'
                  ? 'Votre écart cumulé : '
                  : session.type === 'road_drift_duel'
                  ? 'Votre classement : '
                  : 'Votre score : '}
                <span className="text-[#6FA37F] font-black text-2xl">
                  {session.type === 'perfect_stop'
                    ? `${Math.max(0, (10000 - (session.scores[myPlayerId] ?? finalScore)) / 1000).toFixed(2)}s`
                    : session.type === 'road_drift_duel'
                    ? (() => {
                        const sc = session.scores[myPlayerId] ?? finalScore;
                        return sc >= 1000
                          ? '🥇 1ère Place'
                          : sc >= 750
                          ? '🥈 2ème Place'
                          : sc >= 500
                          ? '🥉 3ème Place'
                          : '4ème Place';
                      })()
                    : `${session.scores[myPlayerId] ?? finalScore} pts`}
                </span>
              </p>

              {isTraining ? (
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    onClick={() => {
                      setHasSubmitted(false);
                      setFinalScore(0);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#4E875F] text-white font-black text-xs uppercase"
                  >
                    🔄 Rejouer
                  </button>
                  {onCloseTraining && (
                    <button
                      onClick={onCloseTraining}
                      className="px-5 py-2.5 rounded-xl bg-white/15 text-white font-black text-xs uppercase"
                    >
                      Fermer
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 pt-2 text-left">
                  <p className="text-xs text-center text-amber-400 font-bold animate-pulse">
                    ⏳ En attente de la fin des autres joueurs...
                  </p>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {session.participants.map((pid) => {
                      const p = players.find((pl) => pl.id === pid);
                      const isDone = Boolean(session.finished[pid]);
                      const sc = session.scores[pid];
                      return (
                        <div
                          key={pid}
                          className="px-3 py-1.5 rounded-xl bg-black/45 border border-white/15 flex items-center justify-between text-xs"
                        >
                          <span
                            className="font-bold truncate"
                            style={{ color: p?.color || '#FFFFFF' }}
                          >
                            {p ? `${p.avatar} ${p.name}` : 'Joueur'}
                          </span>
                          <span className="font-black text-gray-200">
                            {isDone && sc !== undefined
                              ? session.type === 'snake_royale'
                                ? sc >= 10000
                                  ? `✅ 1er 👑 (${sc % 10000} 🍎)`
                                  : `✅ ${sc} 🍎`
                                : session.type === 'impulse_tag'
                                ? `✅ ${sc >= 100 ? '🥇 1er • 100 pts' : sc >= 70 ? '🥈 2e • 70 pts' : sc >= 45 ? '🥉 3e • 45 pts' : '4e • 20 pts'}`
                                : session.type === 'perfect_stop'
                                ? `🎯 Écart : ${Math.max(0, (10000 - sc) / 1000).toFixed(2)}s`
                                : `✅ ${sc} pts`
                              : '🎮 En cours...'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 1. QUICK MATH (Calcul Éclair)
// ============================================================================
const QuickMathGame: React.FC<{ onFinish: (score: number) => void }> = ({
  onFinish,
}) => {
  const clock = useMiniGameClock();
  const [timeLeft, setTimeLeft] = useState(10);
  const [score, setScore] = useState(0);
  const [a, setA] = useState(4);
  const [b, setB] = useState(5);
  const [options, setOptions] = useState<number[]>([9, 8, 10, 12]);

  const nextQuestion = () => {
    const na = Math.floor(Math.random() * 11) + 2;
    const nb = Math.floor(Math.random() * 11) + 2;
    const ans = na + nb;
    const opts = new Set<number>([ans]);
    while (opts.size < 4) {
      const fake = ans + (Math.floor(Math.random() * 9) - 4);
      if (fake > 0) opts.add(fake);
    }
    setA(na);
    setB(nb);
    setOptions(Array.from(opts).sort(() => Math.random() - 0.5));
  };

  useEffect(() => {
    nextQuestion();
  }, [clock]);

  useEffect(() => {
    if (timeLeft <= 0) {
      onFinish(score * 15);
      return;
    }
    const t = clock.setTimeout(() => setTimeLeft((v) => v - 1), 1000);
    return () => clock.clearTimeout(t);
  }, [timeLeft, score, clock]);

  return (
    <div className="w-full max-w-md text-center space-y-5 my-auto">
      <div className="flex justify-between text-xs font-extrabold text-gray-300">
        <span>⏱️ Temps : {timeLeft}s</span>
        <span className="text-emerald-400">Bonnes réponses : {score}</span>
      </div>
      <div className="py-6 bg-black/60 rounded-3xl border border-white/20 text-5xl font-black text-white shadow-xl">
        {a} + {b} = ?
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        {options.map((opt) => (
          <button
            key={opt}
            onClick={() => {
              if (opt === a + b) setScore((s) => s + 1);
              nextQuestion();
            }}
            className="py-5 bg-white/10 hover:bg-white/20 active:bg-white/30 active:scale-95 rounded-2xl text-3xl font-black text-white border border-white/20 transition-all cursor-pointer"
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 2. PERFECT STOP (3 Manches : 5s, 10s, 15s • Vainqueur = Moins d'écart cumulé)
// ============================================================================
interface PerfectStopRoundConfig {
  round: number;
  target: number;
  hideAt: number;
  maxTime: number;
}

const PERFECT_STOP_ROUNDS: PerfectStopRoundConfig[] = [
  { round: 1, target: 5.0, hideAt: 2.5, maxTime: 8.5 },
  { round: 2, target: 10.0, hideAt: 5.0, maxTime: 14.5 },
  { round: 3, target: 15.0, hideAt: 5.0, maxTime: 20.5 },
];

interface PerfectStopRoundResult {
  round: number;
  target: number;
  stopped: number;
  diff: number;
  absDiff: number;
}

const PerfectStopGame: React.FC<{ onFinish: (score: number) => void }> = ({
  onFinish,
}) => {
  const TOTAL_ROUNDS = PERFECT_STOP_ROUNDS.length;

  const [currentRound, setCurrentRound] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'running' | 'results'>('countdown');
  const [roundCountdown, setRoundCountdown] = useState<number | 'GO'>(3);
  const [elapsed, setElapsed] = useState(0);
  const [justStopped, setJustStopped] = useState(false);
  const [roundResults, setRoundResults] = useState<PerfectStopRoundResult[]>([]);

  const currentConfig =
    PERFECT_STOP_ROUNDS[currentRound - 1] || PERFECT_STOP_ROUNDS[0];

  // ⏱️ Compte à rebours avant chaque manche pour se préparer
  useEffect(() => {
    if (phase !== 'countdown') return;

    setRoundCountdown(3);
    const t1 = setTimeout(() => setRoundCountdown(2), 750);
    const t2 = setTimeout(() => setRoundCountdown(1), 1500);
    const t3 = setTimeout(() => setRoundCountdown('GO'), 2250);
    const t4 = setTimeout(() => {
      setElapsed(0);
      setPhase('running');
    }, 2850);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [phase, currentRound]);

  useEffect(() => {
    if (phase !== 'running') return;
    const start = Date.now();
    setElapsed(0);
    const interval = setInterval(() => {
      const now = (Date.now() - start) / 1000;
      setElapsed(now);
      // Sécurité : auto-stop si le joueur dépasse le temps maximum
      if (now >= currentConfig.maxTime) {
        clearInterval(interval);
        handleStop(currentConfig.maxTime);
      }
    }, 25);
    return () => clearInterval(interval);
  }, [phase, currentRound, currentConfig.maxTime]);

  const handleStop = (forcedTime?: number) => {
    if (phase !== 'running' || justStopped) return;
    setJustStopped(true);

    const stopTime = forcedTime !== undefined ? forcedTime : elapsed;
    const diff = stopTime - currentConfig.target;
    const absDiff = Math.abs(diff);

    const result: PerfectStopRoundResult = {
      round: currentRound,
      target: currentConfig.target,
      stopped: stopTime,
      diff,
      absDiff,
    };

    const nextResults = [...roundResults, result];
    setRoundResults(nextResults);

    // Transition directe sans afficher de score entre les manches (résultats uniquement à la fin)
    setTimeout(() => {
      setJustStopped(false);
      if (currentRound >= TOTAL_ROUNDS) {
        setPhase('results');
      } else {
        setElapsed(0);
        setCurrentRound((r) => r + 1);
        setPhase('countdown');
      }
    }, 500);
  };

  const currentCumul = roundResults.reduce((acc, r) => acc + r.absDiff, 0);

  const handleComplete = () => {
    // Score inversé : 10000 - totalDeviationMs (le joueur avec le moins d'écart a le meilleur score)
    const totalMs = Math.round(currentCumul * 1000);
    const finalScore = Math.max(0, 10000 - totalMs);
    onFinish(finalScore);
  };

  // 🏆 ÉCRAN FINAL : RÉSULTATS DÉTAILLÉS DES 3 MANCHES
  if (phase === 'results') {
    return (
      <div className="w-full max-w-md text-center space-y-4 my-auto p-4 bg-[#141822]/95 border border-white/15 rounded-3xl shadow-2xl backdrop-blur-md animate-fade-in">
        {/* En-tête Résultats */}
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20">
            ⏱️ RÉSULTATS DES 3 MANCHES (5s • 10s • 15s)
          </span>
          <h2 className="text-xl font-black text-white mt-1.5">
            Perfect Stop — Bilan Final
          </h2>
          <p className="text-xs text-gray-300">
            Le joueur avec le moins d'écart cumulé remporte la partie !
          </p>
        </div>

        {/* Carte Mise en avant de l'écart cumulé */}
        <div className="p-4 rounded-2xl bg-[#1E2538] border-2 border-emerald-500/50 shadow-inner">
          <div className="text-[11px] font-black uppercase tracking-wider text-emerald-400">
            🎯 Écart Total Cumulé
          </div>
          <div className="text-5xl font-mono font-black text-white my-1 tracking-tight drop-shadow-md">
            {currentCumul.toFixed(2)}s
          </div>
        </div>

        {/* Détail manche par manche */}
        <div className="space-y-2 text-left">
          <div className="text-[11px] font-black uppercase tracking-wider text-gray-400 px-1">
            📋 Détail des 3 Manches :
          </div>
          {roundResults.map((r, i) => (
            <div
              key={i}
              className="p-3 rounded-2xl bg-black/50 border border-white/10 flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center font-black text-[11px] text-amber-300">
                  {i + 1}
                </span>
                <div>
                  <div className="font-black text-white">
                    Manche {i + 1} •{' '}
                    <span className="text-amber-400 font-mono">
                      Cible {r.target.toFixed(0)}s
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono">
                    Arrêté à <b className="text-gray-200">{r.stopped.toFixed(2)}s</b>
                  </div>
                </div>
              </div>

              <div className="text-right">
                <span
                  className={`px-2 py-0.5 rounded-lg font-mono font-black text-xs border ${
                    r.absDiff <= 0.15
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : r.absDiff <= 0.40
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  }`}
                >
                  {r.diff >= 0 ? `+${r.diff.toFixed(2)}s` : `${r.diff.toFixed(2)}s`}
                </span>
                <div className="text-[9px] text-gray-400 mt-0.5">
                  Écart : {r.absDiff.toFixed(2)}s
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bouton de validation pour découvrir le classement */}
        <button
          type="button"
          onClick={handleComplete}
          className="w-full py-3.5 rounded-2xl bg-linear-to-r from-emerald-600 via-[#4E875F] to-amber-600 hover:brightness-110 active:scale-95 border border-white/20 text-white font-black text-sm uppercase tracking-wider shadow-xl cursor-pointer transition-all"
        >
          🏆 VOIR LE CLASSEMENT & LES RÉCOMPENSES ➔
        </button>
      </div>
    );
  }

  // 🎮 EN JEU (DÉCOMPTE OU CHRONO EN COURS) : STRUCTURE UNIQUE & 100% STABLE (ZÉRO SAUT DE LAYOUT)
  return (
    <div className="w-full max-w-sm sm:max-w-md mx-auto my-auto p-4 sm:p-5 bg-[#141822]/95 border border-white/15 rounded-3xl shadow-2xl backdrop-blur-md flex flex-col justify-between h-[470px] sm:h-[490px] select-none">
      {/* 1. Barre de Progression Manche (Hauteur fixe : 28px) */}
      <div className="h-7 flex items-center justify-center shrink-0">
        <span className="text-amber-400 bg-amber-500/10 px-3.5 py-1 rounded-full border border-amber-500/25 text-xs font-black uppercase tracking-wider">
          ⏱️ Manche {currentRound} / {TOTAL_ROUNDS}
        </span>
      </div>

      {/* 2. Carte Cible Fixe (Hauteur fixe : 96px, ne bouge JAMAIS) */}
      <div className="h-24 rounded-2xl bg-linear-to-b from-[#2A2312] to-[#1C180E] border-2 border-[#D4AF37] shadow-xl flex flex-col items-center justify-center shrink-0">
        <div className="text-[11px] font-black uppercase tracking-widest text-[#D4AF37] leading-none mb-1">
          🎯 CIBLE :
        </div>
        <div
          style={{ fontVariantNumeric: 'tabular-nums' }}
          className="text-5xl sm:text-6xl font-mono font-black text-white drop-shadow-[0_0_20px_rgba(212,175,55,0.7)] leading-none"
        >
          {currentConfig.target.toFixed(2)}s
        </div>
      </div>

      {/* 3. Cadre Central Fixe (Hauteur fixe : 130px) : Décompte ou Chronomètre */}
      <div className="h-32 sm:h-34 rounded-3xl bg-black/80 border-2 border-white/15 shadow-2xl flex items-center justify-center overflow-hidden shrink-0 relative">
        {phase === 'countdown' ? (
          <div className="flex flex-col items-center justify-center">
            <span
              style={{ fontVariantNumeric: 'tabular-nums' }}
              className="text-6xl font-mono font-black text-amber-300 drop-shadow-[0_0_20px_rgba(245,158,11,0.6)] leading-none"
            >
              {roundCountdown}
            </span>
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-2">
              {roundCountdown === 'GO' ? 'PARTEZ !' : 'Préparez-vous...'}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-center w-full">
            <span
              style={{ fontVariantNumeric: 'tabular-nums' }}
              className={`text-6xl font-mono font-black tracking-wider leading-none text-center ${
                elapsed < currentConfig.hideAt
                  ? 'text-amber-300 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]'
                  : 'text-white/40 animate-pulse'
              }`}
            >
              {elapsed < currentConfig.hideAt ? `${elapsed.toFixed(2)}s` : '?.??s'}
            </span>
          </div>
        )}
      </div>

      {/* 4. Bouton d'Action Fixe (Hauteur fixe : 60px) */}
      <div className="h-15 shrink-0 flex items-center">
        {phase === 'countdown' ? (
          <div className="w-full h-full rounded-2xl bg-white/5 border-2 border-white/10 text-gray-400 font-extrabold text-sm uppercase flex items-center justify-center tracking-wider">
            ⏳ Tenez-vous prêt à cliquer...
          </div>
        ) : (
          <button
            type="button"
            disabled={justStopped}
            onClick={() => handleStop()}
            className={`w-full h-full rounded-2xl border-2 text-white font-black text-xl sm:text-2xl uppercase shadow-2xl cursor-pointer flex items-center justify-center transition-colors duration-150 ${
              justStopped
                ? 'bg-emerald-600 border-emerald-400'
                : 'bg-linear-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 border-red-400'
            }`}
          >
            {justStopped
              ? '✅ VALIDÉ !'
              : `🛑 STOP À ${currentConfig.target.toFixed(0)}s !`}
          </button>
        )}
      </div>

      {/* 5. Mini Historique Fixe (Hauteur fixe : 48px) */}
      <div className="h-12 shrink-0 grid grid-cols-3 gap-2">
        {PERFECT_STOP_ROUNDS.map((cfg) => {
          const isCurrent = cfg.round === currentRound;
          const res = roundResults.find((r) => r.round === cfg.round);
          return (
            <div
              key={cfg.round}
              className={`h-full rounded-xl border flex flex-col items-center justify-center text-[10px] font-extrabold ${
                res
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                  : isCurrent
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                  : 'bg-black/30 border-white/5 text-gray-500'
              }`}
            >
              <div>Manche {cfg.round} ({cfg.target}s)</div>
              <div className="font-mono mt-0.5">
                {res ? '✅ Validée' : isCurrent ? 'En cours' : 'À venir'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 9. RITUEL DU FEU — SURVIE ÉLÉMENTAIRE ILLIMITÉE & MORT SUBITE (DERNIER SURVIVANT)
// ============================================================================
const ELEMENTS = [
  { id: 0, emoji: '🔥', label: 'Feu', freq: 330, bg: '#B91C1C', litBg: '#F59E0B', border: '#EF4444', glow: 'rgba(239, 68, 68, 0.95)' },
  { id: 1, emoji: '💦', label: 'Eau', freq: 440, bg: '#1D4ED8', litBg: '#38BDF8', border: '#3B82F6', glow: 'rgba(59, 130, 246, 0.95)' },
  { id: 2, emoji: '🌪', label: 'Air', freq: 554, bg: '#475569', litBg: '#E2E8F0', border: '#94A3B8', glow: 'rgba(203, 213, 225, 0.95)' },
  { id: 3, emoji: '🌿', label: 'Terre', freq: 261, bg: '#15803D', litBg: '#4ADE80', border: '#22C55E', glow: 'rgba(34, 197, 94, 0.95)' },
];

const playElementTone = (freq: number, duration = 0.22) => {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Silencieux si audio restreint par le navigateur
  }
};

interface RitualParticipant {
  id: string;
  name: string;
  avatar: string;
  color: string;
  isMe: boolean;
  isBot: boolean;
  alive: boolean;
  eliminatedRound: number | null;
  roundStatus: 'waiting' | 'success' | 'failed';
}

interface RitualFireMemoryGameProps {
  players?: Player[];
  myPlayerId?: string;
  isTraining?: boolean;
  onFinish: (score: number) => void;
}

type GameOverOutcome =
  | { type: 'single_winner'; winner: RitualParticipant; roundReached: number }
  | { type: 'tie'; tiedPlayers: RitualParticipant[]; roundReached: number };

type RitualPhase = 'countdown' | 'showing' | 'input' | 'review' | 'ended';

const RitualFireMemoryGame: React.FC<RitualFireMemoryGameProps> = ({
  players = [],
  myPlayerId = '',
  onFinish,
}) => {
  const [round, setRound] = useState(1);
  const [ritualCountdown, setRitualCountdown] = useState(3);
  const [sequence, setSequence] = useState<number[]>([]);
  const [litId, setLitId] = useState<number | null>(null);
  const [showingStep, setShowingStep] = useState(0); // 1-based step currently shown
  const [phase, setPhase] = useState<RitualPhase>('countdown');
  const [playerInputs, setPlayerInputs] = useState<number[]>([]);
  const [lastClickedId, setLastClickedId] = useState<number | null>(null);
  const [reviewMessage, setReviewMessage] = useState<string>('');
  const [errorInfo, setErrorInfo] = useState<{ clicked: number; expected: number; step: number } | null>(null);
  const [gameOverOutcome, setGameOverOutcome] = useState<GameOverOutcome | null>(null);

  const timeoutsRef = useRef<number[]>([]);
  const sequenceRef = useRef<number[]>([]);
  const playerInputsRef = useRef<number[]>([]);
  const phaseRef = useRef<RitualPhase>('countdown');
  const roundRef = useRef<number>(1);

  const clearAllTimeouts = () => {
    timeoutsRef.current.forEach((t) => window.clearTimeout(t));
    timeoutsRef.current = [];
  };

  // Initialisation des participants
  const [participants, setParticipants] = useState<RitualParticipant[]>(() => {
    const list: RitualParticipant[] = [];

    const mePlayer = players.find((p) => p.id === myPlayerId);
    list.push({
      id: myPlayerId || 'local_me',
      name: mePlayer?.name || 'Vous',
      avatar: mePlayer?.avatar || '🏃',
      color: mePlayer?.color || '#FFD700',
      isMe: true,
      isBot: false,
      alive: true,
      eliminatedRound: null,
      roundStatus: 'waiting',
    });

    const others = players.filter((p) => p.id !== myPlayerId);
    if (others.length > 0) {
      others.forEach((p) => {
        list.push({
          id: p.id,
          name: p.name,
          avatar: p.avatar || '🧙‍♂️',
          color: p.color || '#F97316',
          isMe: false,
          isBot: Boolean(p.isBot),
          alive: true,
          eliminatedRound: null,
          roundStatus: 'waiting',
        });
      });
    } else {
      list.push(
        {
          id: 'bot_ignis',
          name: 'Chaman Ignis',
          avatar: '🔥',
          color: '#EF4444',
          isMe: false,
          isBot: true,
          alive: true,
          eliminatedRound: null,
          roundStatus: 'waiting',
        },
        {
          id: 'bot_sylve',
          name: 'Gardien Sylve',
          avatar: '🌿',
          color: '#10B981',
          isMe: false,
          isBot: true,
          alive: true,
          eliminatedRound: null,
          roundStatus: 'waiting',
        }
      );
    }

    return list;
  });

  const startRound = (targetRound: number, currentParticipants: RitualParticipant[]) => {
    clearAllTimeouts();
    roundRef.current = targetRound;
    setRound(targetRound);

    setParticipants(
      currentParticipants.map((p) => ({
        ...p,
        roundStatus: p.alive ? 'waiting' : 'failed',
      }))
    );

    // Séquence illimitée : targetRound + 2 éléments (Ronde 1 = 3, Ronde 2 = 4, Ronde 3 = 5, Ronde 4 = 6...)
    const length = targetRound + 2;
    const seq = Array.from({ length }, () => Math.floor(Math.random() * 4));
    sequenceRef.current = seq;
    playerInputsRef.current = [];

    setSequence(seq);
    setPlayerInputs([]);
    setLitId(null);
    setShowingStep(0);
    setErrorInfo(null);
    setReviewMessage('');

    // Vitesse adaptée à la ronde
    const speed = Math.max(340, 620 - (targetRound - 1) * 35);
    const litDuration = Math.min(380, Math.floor(speed * 0.65));
    const gap = Math.max(140, speed - litDuration);

    // 1. Le joueur repère les éléments avant la séquence.
    phaseRef.current = 'countdown';
    setPhase('countdown');
    setRitualCountdown(3);
    timeoutsRef.current.push(
      window.setTimeout(() => setRitualCountdown(2), 1000),
      window.setTimeout(() => setRitualCountdown(1), 2000),
    );

    const countdownTimer = window.setTimeout(() => {
      // 2. Phase de démonstration séquentielle
      phaseRef.current = 'showing';
      setPhase('showing');

      let step = 0;
      const playStep = () => {
        if (step >= seq.length) {
          // Démonstration terminée, passage au tour du joueur
          const inputTimer = window.setTimeout(() => {
            setLitId(null);
            setShowingStep(0);
            phaseRef.current = 'input';
            setPhase('input');
          }, 350);
          timeoutsRef.current.push(inputTimer);
          return;
        }

        const elId = seq[step];
        const elMeta = ELEMENTS[elId];
        setShowingStep(step + 1);
        setLitId(elId);
        if (elMeta) playElementTone(elMeta.freq, litDuration / 1000);
        if (navigator.vibrate) navigator.vibrate(22);

        const offTimer = window.setTimeout(() => {
          setLitId(null);
          step++;
          // Intervalle d'extinction net pour bien distinguer 2 éléments identiques consécutifs
          const nextTimer = window.setTimeout(playStep, gap);
          timeoutsRef.current.push(nextTimer);
        }, litDuration);

        timeoutsRef.current.push(offTimer);
      };

      playStep();
    }, 3000);

    timeoutsRef.current.push(countdownTimer);
  };

  useEffect(() => {
    startRound(1, participants);
    return () => clearAllTimeouts();
  }, []);

  const handleElementClick = (elId: number) => {
    if (phaseRef.current !== 'input') return;

    const seq = sequenceRef.current;
    const currentInputs = playerInputsRef.current;
    const stepIdx = currentInputs.length;

    // Protection anti-débordement
    if (stepIdx >= seq.length) return;

    const expected = seq[stepIdx];
    const elMeta = ELEMENTS[elId];

    // Feedback visuel et sonore immédiat
    setLastClickedId(elId);
    window.setTimeout(() => setLastClickedId(null), 180);
    if (elMeta) playElementTone(elMeta.freq, 0.18);

    if (elId === expected) {
      // ✅ ÉLÉMENT CORRECT
      if (navigator.vibrate) navigator.vibrate(15);
      const nextInputs = [...currentInputs, elId];
      // Mise à jour SYNCHRONE immédiate dans la Ref
      playerInputsRef.current = nextInputs;
      setPlayerInputs(nextInputs);

      // Si toute la séquence de la manche est complétée sans faute
      if (nextInputs.length === seq.length) {
        phaseRef.current = 'review';
        setPhase('review');
        playElementTone(659, 0.35);

        const winTimer = window.setTimeout(() => {
          resolveRound(true, participants);
        }, 500);
        timeoutsRef.current.push(winTimer);
      }
    } else {
      // ❌ ERREUR DU JOUEUR
      if (navigator.vibrate) navigator.vibrate([80, 50, 80]);
      playElementTone(140, 0.45);
      phaseRef.current = 'review';
      setPhase('review');
      setErrorInfo({
        clicked: elId,
        expected,
        step: stepIdx + 1,
      });

      const failTimer = window.setTimeout(() => {
        resolveRound(false, participants);
      }, 950);
      timeoutsRef.current.push(failTimer);
    }
  };

  const resolveRound = (playerPassed: boolean, currentParticipants: RitualParticipant[]) => {
    const curRound = roundRef.current;

    // Calcul de la survie pour chaque participant
    const updated = currentParticipants.map((p) => {
      if (!p.alive) return p;
      if (p.isMe) {
        return {
          ...p,
          alive: playerPassed,
          eliminatedRound: playerPassed ? null : curRound,
          roundStatus: playerPassed ? ('success' as const) : ('failed' as const),
        };
      }

      // Pour les bots / adversaires : probabilité de survie qui décroît avec les manches
      // R1: 90%, R2: 78%, R3: 65%, R4: 52%, R5: 39%, R6+: 20%
      const botProb = Math.max(0.15, 0.92 - (curRound - 1) * 0.13);
      const passed = Math.random() < botProb;
      return {
        ...p,
        alive: passed,
        eliminatedRound: passed ? null : curRound,
        roundStatus: passed ? ('success' as const) : ('failed' as const),
      };
    });

    setParticipants(updated);

    const previousSurvivors = currentParticipants.filter((p) => p.alive);
    const newSurvivors = updated.filter((p) => p.alive);

    const timer = window.setTimeout(() => {
      // ======================================================================
      // CAS 1 : UN SEUL ET UNIQUE SURVIVANT (VICTOIRE TOTALE DU CHAMPION !)
      // ======================================================================
      if (newSurvivors.length === 1) {
        const winner = newSurvivors[0];
        phaseRef.current = 'ended';
        setPhase('ended');
        setGameOverOutcome({
          type: 'single_winner',
          winner,
          roundReached: curRound,
        });

        const myScore = winner.isMe
          ? Math.max(120, 100 + curRound * 15)
          : Math.max(25, (curRound - 1) * 20);

        if (winner.isMe) {
          playElementTone(784, 0.5);
        }

        const endTimer = window.setTimeout(() => onFinish(myScore), 5000);
        timeoutsRef.current.push(endTimer);
      }
      // ======================================================================
      // CAS 2 : AUCUN SURVIVANT (ÉGALITÉ PARFAITE ENTRE LES DERNIERS FINALISTES)
      // ======================================================================
      else if (newSurvivors.length === 0) {
        phaseRef.current = 'ended';
        setPhase('ended');
        setGameOverOutcome({
          type: 'tie',
          tiedPlayers: previousSurvivors,
          roundReached: curRound,
        });

        const amITied = previousSurvivors.some((p) => p.isMe);
        const tieScore = amITied
          ? Math.max(100, 85 + curRound * 15)
          : Math.max(25, (curRound - 1) * 20);

        const endTimer = window.setTimeout(() => onFinish(tieScore), 5000);
        timeoutsRef.current.push(endTimer);
      }
      // ======================================================================
      // CAS 3 : PLUSIEURS SURVIVANTS (LE RITUEL CONTINUE TANT QU'IL N'Y A PAS QU'UN SURVIVANT !)
      // ======================================================================
      else {
        const meStillAlive = newSurvivors.some((p) => p.isMe);
        if (meStillAlive) {
          setReviewMessage(`⚔️ ${newSurvivors.length} survivants qualifiés pour la Manche ${curRound + 1} !`);
          const nextTimer = window.setTimeout(() => {
            setReviewMessage('');
            startRound(curRound + 1, updated);
          }, 1800);
          timeoutsRef.current.push(nextTimer);
        } else {
          // Le joueur a été éliminé mais des bots continuent : simuler rapidement le vainqueur
          fastForwardRemainingBots(newSurvivors, curRound + 1, previousSurvivors);
        }
      }
    }, 1200);

    timeoutsRef.current.push(timer);
  };

  const fastForwardRemainingBots = (
    activeBots: RitualParticipant[],
    startR: number,
    lastTied: RitualParticipant[]
  ) => {
    let currentBots = [...activeBots];
    let curR = startR;
    let finalOutcome: GameOverOutcome = { type: 'tie', tiedPlayers: lastTied, roundReached: startR - 1 };

    while (curR <= 20 && currentBots.length > 1) {
      const prob = Math.max(0.12, 0.90 - (curR - 1) * 0.14);
      const surv = currentBots.filter(() => Math.random() < prob);
      if (surv.length === 1) {
        finalOutcome = { type: 'single_winner', winner: surv[0], roundReached: curR };
        break;
      } else if (surv.length === 0) {
        finalOutcome = { type: 'tie', tiedPlayers: currentBots, roundReached: curR };
        break;
      }
      currentBots = surv;
      curR++;
    }

    if (currentBots.length > 1 && finalOutcome.type !== 'single_winner') {
      finalOutcome = { type: 'tie', tiedPlayers: currentBots, roundReached: curR };
    }

    phaseRef.current = 'ended';
    setPhase('ended');
    setGameOverOutcome(finalOutcome);
    const myScore = Math.max(25, (startR - 2) * 20);
    const endTimer = window.setTimeout(() => onFinish(myScore), 5000);
    timeoutsRef.current.push(endTimer);
  };

  // ==========================================================================
  // ÉCRAN DE FIN DE PARTIE (VICTOIRE DU DERNIER SURVIVANT OU ÉGALITÉ)
  // ==========================================================================
  if (phase === 'ended' && gameOverOutcome) {
    if (gameOverOutcome.type === 'tie') {
      const amITied = gameOverOutcome.tiedPlayers.some((p) => p.isMe);
      const finalScore = amITied
        ? Math.max(100, 85 + gameOverOutcome.roundReached * 15)
        : Math.max(25, (gameOverOutcome.roundReached - 1) * 20);

      return (
        <div className="w-full max-w-sm epic-container rounded-3xl p-5 text-center space-y-4 border-2 border-amber-400 shadow-2xl animate-fade-in my-auto">
          <div className="text-5xl animate-bounce">⚖️🔥</div>
          <div>
            <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-[10px] font-black uppercase tracking-widest inline-block mb-1">
              FIN DU RITUEL DU FEU
            </div>
            <h2 className="text-2xl font-black text-[#FFD700] uppercase tracking-wide">
              ÉGALITÉ PARFAITE !
            </h2>
            <p className="text-xs text-gray-300 mt-1">
              Aucun finaliste n'a survécu à la <b className="text-amber-400">Manche {gameOverOutcome.roundReached}</b> ({gameOverOutcome.roundReached + 2} éléments) !
            </p>
          </div>

          <div className="space-y-2">
            {gameOverOutcome.tiedPlayers.map((tp) => (
              <div
                key={tp.id}
                className="p-3 rounded-2xl bg-amber-500/15 border-2 border-amber-400 flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">🤝</span>
                  <span className="text-xl">{tp.avatar}</span>
                  <div className="text-left">
                    <div className="text-sm font-black text-white">{tp.name}</div>
                    <div className="text-[10px] text-amber-300 font-bold">1er Ex-aequo</div>
                  </div>
                </div>
                <div className="px-2.5 py-1 rounded-lg bg-amber-400 text-black text-xs font-black">
                  +{finalScore} pts
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-gray-300 italic">
            {amITied
              ? 'Bénédiction sacrée partagée avec les esprits du feu !'
              : 'Les finalistes se partagent le triomphe.'}
          </p>

          <button
            type="button"
            onClick={() => onFinish(finalScore)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 text-black font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer touch-manipulation"
          >
            VALIDER L'ÉGALITÉ ({finalScore} PTS)
          </button>
        </div>
      );
    }

    // Victoire d'un joueur unique (Le Dernier Survivant !)
    const isWinnerMe = gameOverOutcome.winner.isMe;
    const finalScore = isWinnerMe
      ? Math.max(120, 100 + gameOverOutcome.roundReached * 15)
      : Math.max(25, (gameOverOutcome.roundReached - 1) * 20);

    return (
      <div className="w-full max-w-sm epic-container rounded-3xl p-5 text-center space-y-4 border-2 border-amber-400 shadow-2xl animate-fade-in my-auto">
        <div className="text-5xl animate-bounce">{isWinnerMe ? '👑🌋' : '🏁🔥'}</div>
        <div>
          <div className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[10px] font-black uppercase tracking-widest inline-block mb-1">
            DERNIER SURVIVANT UNIQUE
          </div>
          <h2 className="text-2xl font-black text-[#FFD700] uppercase tracking-wide">
            {isWinnerMe ? 'VICTOIRE SUPRÊME !' : 'RITUEL TERMINÉ !'}
          </h2>
          <p className="text-xs text-gray-300 mt-1">
            <b className="text-amber-400">{gameOverOutcome.winner.name}</b> triomphe en étant le seul debout après{' '}
            <b className="text-emerald-400">{gameOverOutcome.roundReached} manches</b> !
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-black/60 border border-white/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{gameOverOutcome.winner.avatar}</span>
            <div className="text-left">
              <div className="text-sm font-black text-white">{gameOverOutcome.winner.name}</div>
              <div className="text-[10px] text-emerald-400 font-bold">Champion du Feu 👑</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-emerald-400 font-mono font-bold">+{finalScore} pts</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onFinish(finalScore)}
          className={`w-full py-3.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer touch-manipulation ${
            isWinnerMe
              ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-black'
              : 'bg-gradient-to-r from-gray-700 to-gray-800 text-white'
          }`}
        >
          {isWinnerMe ? `RÉCUPÉRER MON FRAGMENT (+${finalScore} PTS)` : `CONTINUER (+${finalScore} PTS)`}
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-md text-center space-y-3.5 my-auto select-none">
      {phase === 'countdown' && <MiniGameCountdown value={ritualCountdown} hint="Repérez les quatre éléments. Regardez la séquence avant de répondre." />}
      {/* 1. En-tête : Manche & Séquence illimitée */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-2xl bg-black/75 border border-[#D4AF37]/60 shadow-lg">
        <div className="flex items-center gap-1.5 text-xs font-black text-amber-400">
          <span>🌋</span>
          <span>Manche {round} (Survie Illimitée)</span>
        </div>
        <div className="text-[10px] text-gray-300 font-bold">
          Séquence : <b className="text-white">{sequence.length || round + 2} éléments</b>
        </div>
      </div>

      {/* 2. Cartes des participants & éliminations en direct */}
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        {participants.map((p) => (
          <div
            key={p.id}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-black flex items-center gap-1.5 transition-all ${
              p.alive
                ? 'bg-black/75 border-[#D4AF37] text-white shadow-md'
                : 'bg-black/40 border-red-900/50 text-gray-500 opacity-60'
            }`}
          >
            <span>{p.avatar}</span>
            <span className="truncate max-w-[75px]">{p.name}</span>
            {p.alive ? (
              <span className="text-emerald-400">
                {p.roundStatus === 'success' ? '✅' : '🔥'}
              </span>
            ) : (
              <span className="text-red-400">💀 R{p.eliminatedRound}</span>
            )}
          </div>
        ))}
      </div>

      {/* 3. Message de consigne & état de la manche */}
      <div className="min-h-[32px] flex items-center justify-center">
        {phase === 'countdown' ? (
          <p className="text-xs text-amber-300 font-black animate-pulse">
            🌋 MANCHE {round} — Mémorisez {round + 2} éléments...
          </p>
        ) : phase === 'showing' ? (
          <p className="text-xs text-amber-300 font-black animate-pulse">
            👀 OBSERVEZ LA SÉQUENCE SACRÉE ({showingStep} / {sequence.length})
          </p>
        ) : phase === 'input' ? (
          <p className="text-xs text-emerald-300 font-black">
            👉 À VOUS ! REPRODUISEZ LA SÉQUENCE ({playerInputs.length} / {sequence.length})
          </p>
        ) : (
          <p className="text-xs text-yellow-300 font-black animate-bounce">
            {reviewMessage ||
              (errorInfo
                ? `❌ Erreur ! Vous avez cliqué ${ELEMENTS[errorInfo.clicked]?.emoji} au lieu de ${ELEMENTS[errorInfo.expected]?.emoji}`
                : '⏳ Jugement des esprits du feu...')}
          </p>
        )}
      </div>

      {/* 4. Puces de progression de la séquence */}
      <div className="flex items-center justify-center gap-1.5 min-h-[32px] flex-wrap max-w-sm mx-auto">
        {sequence.map((elId, idx) => {
          const isCurrentlyLitInDisplay = phase === 'showing' && showingStep === idx + 1;
          const isEntered = phase === 'input' && idx < playerInputs.length;
          const isCurrentTarget = phase === 'input' && idx === playerInputs.length;
          const isErrorDot = errorInfo && idx === errorInfo.step - 1;
          const enteredId = playerInputs[idx];
          const isRoundPassed = phase === 'review' && !errorInfo;

          return (
            <div
              key={idx}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-black border transition-all ${
                isErrorDot
                  ? 'bg-red-600/40 border-red-500 text-red-200 scale-110 shadow-[0_0_12px_rgba(239,68,68,0.85)]'
                  : isRoundPassed || isEntered
                  ? 'bg-emerald-500/30 border-emerald-400 text-white scale-105 shadow-[0_0_10px_rgba(16,185,129,0.8)]'
                  : isCurrentlyLitInDisplay
                  ? 'bg-amber-400/40 border-amber-300 text-white scale-110 shadow-[0_0_14px_rgba(251,191,36,0.9)] animate-pulse'
                  : isCurrentTarget
                  ? 'bg-white/10 border-amber-400/90 text-amber-300 animate-pulse'
                  : 'bg-black/50 border-white/20 text-gray-500'
              }`}
            >
              {isErrorDot
                ? '❌'
                : isRoundPassed || isEntered
                ? ELEMENTS[enteredId ?? elId]?.emoji
                : isCurrentlyLitInDisplay
                ? ELEMENTS[elId]?.emoji
                : idx + 1}
            </div>
          );
        })}
      </div>

      {/* 5. Grille des 4 piédestaux élémentaires */}
      <div className="grid grid-cols-2 gap-3.5 max-w-sm mx-auto w-full">
        {ELEMENTS.map((el) => {
          const isLit = litId === el.id || lastClickedId === el.id;
          const isWrong = errorInfo?.clicked === el.id;
          const isExpectedHint = errorInfo?.expected === el.id;

          return (
            <button
              key={el.id}
              type="button"
              disabled={phase !== 'input'}
              onClick={() => handleElementClick(el.id)}
              style={{
                backgroundColor: isWrong ? '#7F1D1D' : isLit ? el.litBg : el.bg,
                boxShadow: isWrong
                  ? '0 0 28px rgba(239, 68, 68, 0.95)'
                  : isExpectedHint
                  ? '0 0 28px rgba(34, 197, 94, 0.95)'
                  : isLit
                  ? `0 0 28px ${el.glow}`
                  : 'none',
              }}
              className={`h-24 sm:h-28 rounded-2xl border-2 flex flex-col items-center justify-center transition-all select-none touch-manipulation ${
                isWrong
                  ? 'border-red-500 scale-95 text-red-200'
                  : isExpectedHint
                  ? 'border-emerald-400 scale-105 text-white animate-pulse'
                  : isLit
                  ? 'border-white scale-105 text-black font-black brightness-115'
                  : 'border-white/80'
              } ${
                phase === 'input'
                  ? 'text-white active:scale-95 hover:brightness-110 shadow-lg cursor-pointer'
                  : 'text-white opacity-85 cursor-not-allowed'
              }`}
            >
              <span className="text-3xl sm:text-4xl">{el.emoji}</span>
              <span className="text-xs sm:text-sm font-black uppercase mt-1 tracking-wider">
                {el.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 11. BASKET DUEL 1V1 (Tirs au panier avec visée fronde, gravité 900px/s², 30s)
// ============================================================================
interface BasketBall {
  id: number;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  isScored: boolean;
  hasBouncedBackboard: boolean;
  startX: number;
  isDead: boolean;
  opacity: number;
}

interface FloatingScore {
  id: number;
  text: string;
  x: number;
  y: number;
  opacity: number;
  color: string;
}

export interface BasketDuelGameProps {
  onFinish: (score: number) => void;
  challengerName?: string;
  opponentName?: string;
  challengerAvatar?: string;
  opponentAvatar?: string;
  isTvMode?: boolean;
  isSpectator?: boolean;
}

export const BasketDuelGame: React.FC<BasketDuelGameProps> = ({
  onFinish,
  challengerName = 'Challenger',
  opponentName = 'Adversaire',
  challengerAvatar = '🏀',
  opponentAvatar = '🎯',
  isTvMode = false,
  isSpectator = false,
}) => {
  const clock = useMiniGameClock();
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [basketsCount, setBasketsCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lastShotText, setLastShotText] = useState('');
  const [isTimeUp, setIsTimeUp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);
  const dragPosRef = useRef({ x: 0, y: 0 });
  const lastShotTimeRef = useRef(0);
  const scoreRef = useRef(0);
  scoreRef.current = score;

  const ballsRef = useRef<BasketBall[]>([]);
  const floatersRef = useRef<FloatingScore[]>([]);
  const netWaveRef = useRef(0);

  // Constantes de dimensions & physiques calibrées pour un gameplay arcade ultra satisfaisant
  const V_WIDTH = 360;
  const V_HEIGHT = 420;
  const GRAVITY = 920; // 920 px/s²
  const BALL_RADIUS = 15; // 15 px (diamètre 30 px)
  const HOOP_X = 265;
  const HOOP_Y = 140;
  const RIM_RADIUS = 28; // 28 px (diamètre de l'anneau = 56 px, laissant 26 px de passage franc pour un ballon de 30 px)
  const PEG_RADIUS = 3; // Petits arceaux métalliques
  const BACKBOARD_X = 295;
  const FLOOR_Y = 385;
  const SPAWN_X = 90;
  const SPAWN_Y = 320;
  const SHOT_COOLDOWN = 450; // 450ms pour un enchaînement nerveux

  // Synthétiseur audio Web Audio pour des bruitages vivants et dynamiques
  const playSound = (type: 'throw' | 'swish' | 'bank' | 'rim' | 'buzzer') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      if (type === 'throw') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      } else if (type === 'swish') {
        // Double harmonie cristalline de filet
        [523.25, 659.25, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.04);
          gain.gain.setValueAtTime(0.18, now + idx * 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.04);
          osc.stop(now + idx * 0.04 + 0.36);
        });
      } else if (type === 'bank') {
        // Son mat de planche en bois
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.15);
        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (type === 'rim') {
        // Clang métallique d'arceau
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.1);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === 'buzzer') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.62);
      }
    } catch {
      // Audio silencieux si non disponible
    }
  };

  // Chronomètre global de 30 secondes
  useEffect(() => {
    const timer = clock.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clock.clearInterval(timer);
          setIsTimeUp(true);
          playSound('buzzer');
          clock.setTimeout(() => {
            onFinish(scoreRef.current);
          }, 1800);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clock.clearInterval(timer);
  }, [onFinish, clock]);

  // Mode Spectateur / TV : tirs automatiques vers le panier
  useEffect(() => {
    if (!isTvMode && !isSpectator) return;
    if (isTimeUp) return;

    const interval = clock.setInterval(() => {
      const angleDeg = -(52 + Math.random() * 12);
      const angleRad = (angleDeg * Math.PI) / 180;
      const speed = 705 + Math.random() * 50;
      ballsRef.current.push({
        id: Date.now() + Math.random(),
        x: SPAWN_X,
        y: SPAWN_Y,
        px: SPAWN_X,
        py: SPAWN_Y,
        vx: Math.cos(angleRad) * speed,
        vy: Math.sin(angleRad) * speed,
        isScored: false,
        hasBouncedBackboard: false,
        startX: SPAWN_X,
        isDead: false,
        opacity: 1,
      });
      playSound('throw');
    }, 1400);

    return () => clock.clearInterval(interval);
  }, [isTvMode, isSpectator, isTimeUp, clock]);

  // Boucle principale du Canvas (Physique 60 FPS & Rendu)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let lastTime = clock.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Mise à jour du Cooldown (0.45s)
      const elapsedCd = now - lastShotTimeRef.current;
      const currentCdRatio = Math.max(0, 1 - elapsedCd / SHOT_COOLDOWN);

      // 2. Diminution de l'ondulation du filet
      if (netWaveRef.current > 0) {
        netWaveRef.current = Math.max(0, netWaveRef.current - dt * 2.8);
      }

      // 3. Physique des balles en jeu
      const balls = ballsRef.current;
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.isDead) continue;

        b.px = b.x;
        b.py = b.y;

        // Gravité
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Ralentissement & effet d'entraînement dans le filet si marqué
        if (b.isScored && b.y >= HOOP_Y && b.y <= HOOP_Y + 50) {
          b.vx *= 0.35;
          b.x += (HOOP_X - b.x) * 0.25;
          b.vy = Math.min(b.vy, 220);
        }

        // Rebond Sol
        if (b.y + BALL_RADIUS >= FLOOR_Y) {
          b.y = FLOOR_Y - BALL_RADIUS;
          b.vy = -b.vy * 0.62;
          b.vx *= 0.82;
          if (Math.abs(b.vy) < 35) {
            b.opacity -= dt * 1.5;
            if (b.opacity <= 0) b.isDead = true;
          }
        }

        // Rebond Mur Gauche
        if (b.x - BALL_RADIUS <= 0) {
          b.x = BALL_RADIUS;
          b.vx = Math.abs(b.vx) * 0.65;
        } else if (b.x + BALL_RADIUS >= V_WIDTH) {
          b.x = V_WIDTH - BALL_RADIUS;
          b.vx = -Math.abs(b.vx) * 0.65;
        }

        // Rebond Planche de Basket (Backboard à x = BACKBOARD_X, y entre 70 et 175)
        if (b.y >= 70 && b.y <= 175) {
          if (b.x + BALL_RADIUS >= BACKBOARD_X && b.px + BALL_RADIUS < BACKBOARD_X + 6) {
            b.x = BACKBOARD_X - BALL_RADIUS;
            b.vx = -Math.abs(b.vx) * 0.72;
            b.hasBouncedBackboard = true;
            playSound('bank');
          }
        }

        // Rebond Arceaux du panier (Points d'attache avant & arrière)
        const pegL = { x: HOOP_X - RIM_RADIUS, y: HOOP_Y };
        const pegR = { x: HOOP_X + RIM_RADIUS, y: HOOP_Y };
        const pegs = [pegL, pegR];
        const colDist = BALL_RADIUS + PEG_RADIUS; // 18 px

        for (const p of pegs) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const dist = Math.hypot(dx, dy);

          // Si le ballon est à l'extérieur de l'anneau ou sur le bord
          if (dist < colDist && dist > 0) {
            // Ne déclencher le rebond que si le ballon n'est pas en train de swisher proprement au centre
            const isInsideSwish = Math.abs(b.x - HOOP_X) < RIM_RADIUS - 6 && b.vy > 0 && b.y >= HOOP_Y - 4;
            if (!isInsideSwish) {
              const nx = dx / dist;
              const ny = dy / dist;
              b.x = p.x + nx * colDist;
              b.y = p.y + ny * colDist;
              const dot = b.vx * nx + b.vy * ny;
              if (dot < 0) {
                b.vx -= 1.62 * dot * nx;
                b.vy -= 1.62 * dot * ny;
                playSound('rim');
              }
            }
          }
        }

        // Détection de Panier marqué (traverse l'anneau de haut en bas)
        if (!b.isScored) {
          const minX = HOOP_X - RIM_RADIUS + 2;
          const maxX = HOOP_X + RIM_RADIUS - 2;

          if (b.x >= minX && b.x <= maxX && b.px >= minX - 8 && b.px <= maxX + 8) {
            if (b.py <= HOOP_Y + 3 && b.y >= HOOP_Y - 3 && b.vy > 0) {
              b.isScored = true;
              netWaveRef.current = 1.0;
              playSound('swish');

              // Calcul des points (+2 si 3-points longue distance ou rebond planche)
              const isLong = b.startX <= SPAWN_X + 10;
              const isBank = b.hasBouncedBackboard;
              const points = isLong || isBank ? 2 : 1;

              setScore((s) => s + points);
              setBasketsCount((c) => c + 1);
              setCombo((c) => c + 1);

              const badgeText = isBank
                ? '+2 PLANCHE ! 🎯'
                : isLong
                ? '+2 3-POINTS ! 🔥'
                : '+1 SWISH ! ✨';
              setLastShotText(badgeText);

              floatersRef.current.push({
                id: Date.now() + Math.random(),
                text: badgeText,
                x: HOOP_X,
                y: HOOP_Y - 25,
                opacity: 1,
                color: points === 2 ? '#F59E0B' : '#10B981',
              });

              if (navigator.vibrate) {
                navigator.vibrate([25, 45, 25]);
              }
            }
          }
        }
      }

      // Nettoyer les balles mortes
      ballsRef.current = balls.filter((b: BasketBall) => !b.isDead);

      // Mise à jour des textes flottants
      const floaters = floatersRef.current;
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.y -= dt * 40;
        f.opacity -= dt * 1.1;
        if (f.opacity <= 0) {
          floaters.splice(i, 1);
        }
      }

      // 4. RENDU GRAPHIQUE DU TERRAIN & DU PANIER
      ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

      // Sol du terrain de basket
      ctx.fillStyle = '#111814';
      ctx.fillRect(0, FLOOR_Y, V_WIDTH, V_HEIGHT - FLOOR_Y);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, FLOOR_Y);
      ctx.lineTo(V_WIDTH, FLOOR_Y);
      ctx.stroke();

      // Ligne d'arc à 3 points au sol
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(HOOP_X, FLOOR_Y, 195, Math.PI, Math.PI * 1.5, false);
      ctx.stroke();

      // Poteau de soutien du panier
      ctx.strokeStyle = '#2E3531';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(318, FLOOR_Y);
      ctx.lineTo(318, 120);
      ctx.lineTo(BACKBOARD_X, 130);
      ctx.stroke();

      // Planche de basket (Backboard)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(BACKBOARD_X - 1, 70, 6, 105);
      ctx.strokeStyle = '#D9381E';
      ctx.lineWidth = 2;
      ctx.strokeRect(BACKBOARD_X - 1, 110, 5, 40); // Carré intérieur de visée

      // Filet de basket (ondulation dynamique lors d'un panier)
      const wave = netWaveRef.current;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(HOOP_X - RIM_RADIUS, HOOP_Y);
      ctx.quadraticCurveTo(
        HOOP_X - 10 - wave * 10,
        HOOP_Y + 26 + wave * 8,
        HOOP_X - 7,
        HOOP_Y + 48
      );
      ctx.lineTo(HOOP_X + 7, HOOP_Y + 48);
      ctx.quadraticCurveTo(
        HOOP_X + 10 + wave * 10,
        HOOP_Y + 26 + wave * 8,
        HOOP_X + RIM_RADIUS,
        HOOP_Y
      );
      ctx.stroke();

      // Mailles du filet
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1;
      for (let netIdx = 1; netIdx <= 3; netIdx++) {
        const ny = HOOP_Y + netIdx * 11;
        const nw = RIM_RADIUS * (1 - netIdx * 0.22);
        ctx.beginPath();
        ctx.moveTo(HOOP_X - nw, ny);
        ctx.lineTo(HOOP_X + nw, ny);
        ctx.stroke();
      }

      // Arceau de fer (Rim)
      ctx.strokeStyle = '#D9381E';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(HOOP_X, HOOP_Y, RIM_RADIUS, 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 5. RENDU DU LANCEUR & DE LA TRAJECTOIRE EN COURS (Slingshot)
      const isDragging = isDraggingRef.current;
      const canShoot = currentCdRatio <= 0;

      if (isDragging && canShoot) {
        const pullX = SPAWN_X - dragPosRef.current.x; // positif si tiré vers la gauche
        const pullY = dragPosRef.current.y - SPAWN_Y; // positif si tiré vers le bas
        const rawDist = Math.hypot(pullX, pullY);
        const maxPull = 100;
        const pullDist = Math.min(rawDist, maxPull);
        const pullRatio = pullDist / maxPull;

        // Angle de visée naturel : toujours orienté vers le haut-droite
        let angle = Math.atan2(Math.max(12, pullY), Math.max(8, pullX));
        angle = Math.max(0.68, Math.min(1.44, angle)); // entre ~39° et 82°

        const speed = 440 + pullRatio * 380; // 440 à 820 px/s
        const launchVx = speed * Math.cos(angle);
        const launchVy = -speed * Math.sin(angle);

        // Position de la balle retenue dans la fronde
        const holdX = SPAWN_X - pullDist * 0.65 * Math.cos(angle);
        const holdY = SPAWN_Y + pullDist * 0.65 * Math.sin(angle);

        // Bandes élastiques de la fronde tendues jusqu'à la balle
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(SPAWN_X - 18, SPAWN_Y);
        ctx.lineTo(holdX, holdY);
        ctx.lineTo(SPAWN_X + 18, SPAWN_Y);
        ctx.stroke();

        // Trajectoire prédictive en pointillés dorés
        for (let j = 1; j <= 20; j++) {
          const t = j * 0.046;
          const trajX = SPAWN_X + launchVx * t;
          const trajY = SPAWN_Y + launchVy * t + 0.5 * GRAVITY * t * t;
          if (trajY > FLOOR_Y || trajX > V_WIDTH + 15) break;

          ctx.beginPath();
          ctx.arc(trajX, trajY, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 158, 11, ${Math.max(0.18, 1 - j / 22)})`;
          ctx.fill();
        }

        // Balle tenue par le doigt
        drawBasketball(ctx, holdX, holdY, BALL_RADIUS, 1);
      } else {
        // Socle du joueur
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(SPAWN_X, FLOOR_Y - 2, 34, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Piquets de la fronde
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(SPAWN_X - 18, FLOOR_Y);
        ctx.lineTo(SPAWN_X - 18, SPAWN_Y);
        ctx.moveTo(SPAWN_X + 18, FLOOR_Y);
        ctx.lineTo(SPAWN_X + 18, SPAWN_Y);
        ctx.stroke();

        // Bande de repos
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.6)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(SPAWN_X - 18, SPAWN_Y);
        ctx.lineTo(SPAWN_X + 18, SPAWN_Y);
        ctx.stroke();

        // Balle prête au lancer (ou indicateur de recharge)
        if (canShoot) {
          drawBasketball(ctx, SPAWN_X, SPAWN_Y, BALL_RADIUS, 1);
        } else {
          ctx.beginPath();
          ctx.arc(SPAWN_X, SPAWN_Y, BALL_RADIUS, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.fill();
          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(
            SPAWN_X,
            SPAWN_Y,
            BALL_RADIUS + 4,
            -Math.PI / 2,
            -Math.PI / 2 + (1 - currentCdRatio) * Math.PI * 2
          );
          ctx.stroke();
        }
      }

      // 6. Rendu des balles actives en vol / au sol
      for (const b of balls) {
        drawBasketball(ctx, b.x, b.y, BALL_RADIUS, b.opacity);
      }

      // 7. Rendu des textes flottants de scoring
      for (const f of floaters) {
        ctx.font = '900 16px sans-serif';
        ctx.fillStyle = f.color;
        ctx.globalAlpha = Math.max(0, f.opacity);
        ctx.textAlign = 'center';
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      animId = clock.requestAnimationFrame(loop);
    };

    animId = clock.requestAnimationFrame(loop);
    return () => clock.cancelAnimationFrame(animId);
  }, [clock]);

  // Fonction de dessin d'un ballon de basket avec texture et coutures noires
  const drawBasketball = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    opacity = 1
  ) => {
    ctx.save();
    ctx.globalAlpha = opacity;

    // Ombre sous le ballon
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + r + 2, r * 0.75, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sphère orange dégradée
    const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    grad.addColorStop(0, '#FF8A65');
    grad.addColorStop(0.5, '#E65100');
    grad.addColorStop(1, '#BF360C');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4A1204';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Coutures noires du ballon
    ctx.strokeStyle = 'rgba(30, 10, 5, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y); // Ligne horizontale
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r); // Ligne verticale
    ctx.stroke();

    // Courbes latérales
    ctx.beginPath();
    ctx.arc(x - r * 0.8, y, r * 0.75, -Math.PI / 3, Math.PI / 3, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + r * 0.8, y, r * 0.75, (Math.PI * 2) / 3, (Math.PI * 4) / 3, false);
    ctx.stroke();

    ctx.restore();
  };

  // Gestion des événements de visée fronde (Pointer / Touch avec capture d'événement)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = V_WIDTH / rect.width;
    const scaleY = V_HEIGHT / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;

    // Activer si le joueur touche dans la zone de tir ou sur la moitié inférieure/gauche
    if (py > 150 && px < 270) {
      try {
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      } catch {}
      isDraggingRef.current = true;
      dragPosRef.current = { x: px, y: py };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = V_WIDTH / rect.width;
    const scaleY = V_HEIGHT / rect.height;
    dragPosRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      (e.currentTarget as Element).releasePointerCapture(e.pointerId);
    } catch {}

    const now = clock.now();
    if (now - lastShotTimeRef.current < SHOT_COOLDOWN) return;

    const pullX = SPAWN_X - dragPosRef.current.x; // positif vers la gauche
    const pullY = dragPosRef.current.y - SPAWN_Y; // positif vers le bas
    const rawDist = Math.hypot(pullX, pullY);
    if (rawDist < 12) return; // Mouvement négligeable

    const maxPull = 100;
    const pullDist = Math.min(rawDist, maxPull);
    const pullRatio = pullDist / maxPull;

    let angle = Math.atan2(Math.max(12, pullY), Math.max(8, pullX));
    angle = Math.max(0.68, Math.min(1.44, angle));

    const speed = 440 + pullRatio * 380;
    const vx = speed * Math.cos(angle);
    const vy = -speed * Math.sin(angle);

    // Lancer la balle !
    ballsRef.current.push({
      id: Date.now() + Math.random(),
      x: SPAWN_X,
      y: SPAWN_Y,
      px: SPAWN_X,
      py: SPAWN_Y,
      vx,
      vy,
      isScored: false,
      hasBouncedBackboard: false,
      startX: SPAWN_X,
      isDead: false,
      opacity: 1,
    });

    playSound('throw');
    lastShotTimeRef.current = now;
    if (navigator.vibrate) {
      navigator.vibrate(20);
    }
  };

  return (
    <div className="w-full flex flex-col items-center select-none touch-none space-y-3 my-auto">
      {/* HUD Supérieur : Chrono 30s + Score + Paniers */}
      <div className="w-full max-w-md flex items-center justify-between px-2">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/60 border border-white/20 text-xs font-black text-amber-300">
          <span>⏱️ TEMPS :</span>
          <span className="text-base text-white">{timeLeft}s</span>
        </div>

        {lastShotText && (
          <span className="text-xs font-black text-emerald-400 animate-pulse">
            {lastShotText}
          </span>
        )}

        <div className="flex items-center gap-2">
          <div className="px-3 py-1 rounded-xl bg-white/10 border border-white/20 text-xs font-black text-white">
            🏀 {basketsCount}
          </div>
          <div className="px-3.5 py-1 rounded-xl bg-[#1B2B20] border-2 border-emerald-500/60 text-xs font-black text-emerald-300">
            PTS : <span className="text-base text-white">{score}</span>
          </div>
        </div>
      </div>

      {/* Zone Interactive Canvas */}
      <div className="relative w-full max-w-md flex-1 min-h-0 aspect-[360/420] max-h-[72vh] rounded-2xl overflow-hidden border border-white/15 bg-gradient-to-b from-[#121614] via-[#101412] to-[#0A0D0B] shadow-2xl">
        <canvas
          ref={canvasRef}
          width={V_WIDTH}
          height={V_HEIGHT}
          className="w-full h-full cursor-crosshair"
          onPointerDown={isTvMode || isSpectator ? undefined : handlePointerDown}
          onPointerMove={isTvMode || isSpectator ? undefined : handlePointerMove}
          onPointerUp={isTvMode || isSpectator ? undefined : handlePointerUp}
          onPointerCancel={isTvMode || isSpectator ? undefined : handlePointerUp}
        />

        {/* Instructions de tir en filigrane */}
        <div className="absolute bottom-2 left-3 pointer-events-none text-[10px] font-bold text-gray-400 bg-black/50 px-2.5 py-1 rounded-md border border-white/10">
          {isTvMode || isSpectator
            ? '👁️ Mode Spectateur en direct'
            : "🎯 Tirez la balle vers l'arrière / bas et relâchez"}
        </div>

        {/* Écran Fin du temps */}
        {isTimeUp && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center animate-fade-in z-20">
            <div className="text-5xl mb-2 animate-bounce">🏀</div>
            <h3 className="text-2xl font-black text-amber-400 mb-1">
              TEMPS ÉCOULÉ !
            </h3>
            <p className="text-3xl font-black text-white mb-2">
              {score} POINTS
            </p>
            <p className="text-xs text-emerald-400 font-bold">
              {basketsCount} paniers marqués !
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
// ============================================================================
// 10. PONG CLASSIQUE 1v1 (Duel d'Arcade Rétro)
// ============================================================================
interface PongParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface PongDuelGameProps {
  onFinish: (score: number) => void;
  challengerName?: string;
  opponentName?: string;
  challengerAvatar?: string;
  opponentAvatar?: string;
  isTvMode?: boolean;
  isSpectator?: boolean;
}

export const PongDuelGame: React.FC<PongDuelGameProps> = ({
  onFinish,
  challengerName = 'Joueur 1',
  opponentName = 'Joueur 2',
  challengerAvatar = '🏓',
  opponentAvatar = '🤖',
  isTvMode = false,
  isSpectator = false,
}) => {
  const clock = useMiniGameClock();
  const V_WIDTH = 540;
  const V_HEIGHT = 320;
  const PADDLE_WIDTH = 11;
  const PADDLE_HEIGHT = 68;
  const BALL_RADIUS = 7;
  const INITIAL_SPEED = 260;
  const SPEED_INCREASE = 1.10; // +10% de vitesse à chaque frappe de raquette
  const MAX_SPEED = 850; // Vitesse maximale ultra-rapide (plus de 3x la vitesse initiale !)
  const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60° max
  const SCORE_TARGET = 5;
  const RESPAWN_DELAY = 1.2; // 1.2s de répit après un point

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [scoreP1, setScoreP1] = useState(0);
  const [scoreP2, setScoreP2] = useState(0);
  const [gameMode, setGameMode] = useState<'vs_ai' | 'local_2p'>('vs_ai');
  const [rallyDisplay, setRallyDisplay] = useState(0);
  const [speedMultiplierDisplay, setSpeedMultiplierDisplay] = useState(1);
  const [bannerMessage, setBannerMessage] = useState<string>('PRÊT ? PARTEZ !');

  const modeRef = useRef<'vs_ai' | 'local_2p'>('vs_ai');
  modeRef.current = gameMode;

  const scoreRef = useRef<{ p1: number; p2: number }>({ p1: 0, p2: 0 });
  const rallyRef = useRef<number>(0);
  const respawnTimerRef = useRef<number>(RESPAWN_DELAY);
  const serveToRef = useRef<'p1' | 'p2'>('p2');
  const isGameOverRef = useRef<boolean>(false);
  const hasFinishedRef = useRef<boolean>(false);

  // Positions des raquettes
  const p1Ref = useRef<{ y: number; targetY: number }>({
    y: (V_HEIGHT - PADDLE_HEIGHT) / 2,
    targetY: (V_HEIGHT - PADDLE_HEIGHT) / 2,
  });
  const p2Ref = useRef<{ y: number; targetY: number }>({
    y: (V_HEIGHT - PADDLE_HEIGHT) / 2,
    targetY: (V_HEIGHT - PADDLE_HEIGHT) / 2,
  });

  // État de la balle
  const ballRef = useRef<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    speed: number;
    trail: Array<{ x: number; y: number; alpha: number }>;
  }>({
    x: V_WIDTH / 2,
    y: V_HEIGHT / 2,
    vx: INITIAL_SPEED * 0.8,
    vy: INITIAL_SPEED * 0.4,
    speed: INITIAL_SPEED,
    trail: [],
  });

  const particlesRef = useRef<PongParticle[]>([]);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );

  const spawnParticles = (x: number, y: number, color: string, count = 12) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 140 + 40;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        life: 0,
        maxLife: Math.random() * 0.35 + 0.25,
      });
    }
  };

  const serveBall = (to: 'p1' | 'p2') => {
    const angle = (Math.random() * 0.7 - 0.35); // entre -20° et +20°
    const dir = to === 'p1' ? -1 : 1;
    const speed = INITIAL_SPEED;

    ballRef.current.x = V_WIDTH / 2;
    ballRef.current.y = V_HEIGHT / 2;
    ballRef.current.speed = speed;
    ballRef.current.vx = dir * speed * Math.cos(angle);
    ballRef.current.vy = speed * Math.sin(angle);
    ballRef.current.trail = [];
    rallyRef.current = 0;
    setRallyDisplay(0);
    setSpeedMultiplierDisplay(1);
  };

  // Boucle d'animation principale (Canvas 60fps)
  useEffect(() => {
    let animId: number;
    let lastTime = clock.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05); // cap à 50ms
      lastTime = now;

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        // 1. MISE À JOUR DE LA PHYSIQUE
        if (!isGameOverRef.current) {
          // Gestion du délai de réapparition après point
          if (respawnTimerRef.current > 0) {
            respawnTimerRef.current -= dt;
            if (respawnTimerRef.current <= 0) {
              serveBall(serveToRef.current);
              setBannerMessage('');
            }
          } else {
            // Déplacement de la balle avec accélération progressive continue
            const b = ballRef.current;

            // ⚡ Accélération continue pendant l'échange (+18 px/s par seconde)
            if (b.speed < MAX_SPEED) {
              const speedInc = Math.min(MAX_SPEED - b.speed, 20 * dt);
              const factor = (b.speed + speedInc) / b.speed;
              b.speed += speedInc;
              b.vx *= factor;
              b.vy *= factor;
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            // Enregistrement traînée dynamique (plus longue et dense selon la vitesse)
            const maxTrailLen = Math.min(
              16,
              Math.max(6, Math.round(6 + (b.speed - INITIAL_SPEED) / 40))
            );
            b.trail.unshift({ x: b.x, y: b.y, alpha: 0.8 });
            if (b.trail.length > maxTrailLen) b.trail.pop();

            // Rebond Haut / Bas
            if (b.y - BALL_RADIUS <= 0) {
              b.y = BALL_RADIUS;
              b.vy = Math.abs(b.vy);
              const bounceSparks = b.speed > 500 ? 12 : 6;
              const sparkCol = b.speed > 500 ? '#FF5722' : '#D4AF37';
              spawnParticles(b.x, 0, sparkCol, bounceSparks);
              if (navigator.vibrate) navigator.vibrate(10);
            } else if (b.y + BALL_RADIUS >= V_HEIGHT) {
              b.y = V_HEIGHT - BALL_RADIUS;
              b.vy = -Math.abs(b.vy);
              const bounceSparks = b.speed > 500 ? 12 : 6;
              const sparkCol = b.speed > 500 ? '#FF5722' : '#D4AF37';
              spawnParticles(b.x, V_HEIGHT, sparkCol, bounceSparks);
              if (navigator.vibrate) navigator.vibrate(10);
            }

            // 🏓 Collision Raquette Gauche (P1)
            const p1X = 22;
            const p1Y = p1Ref.current.y;
            if (
              b.vx < 0 &&
              b.x - BALL_RADIUS <= p1X + PADDLE_WIDTH &&
              b.x + BALL_RADIUS >= p1X &&
              b.y >= p1Y - BALL_RADIUS &&
              b.y <= p1Y + PADDLE_HEIGHT + BALL_RADIUS
            ) {
              b.x = p1X + PADDLE_WIDTH + BALL_RADIUS;
              const paddleCenter = p1Y + PADDLE_HEIGHT / 2;
              const normOffset = Math.max(
                -1,
                Math.min(1, (b.y - paddleCenter) / (PADDLE_HEIGHT / 2))
              );
              const bounceAngle = normOffset * MAX_BOUNCE_ANGLE;
              b.speed = Math.min(MAX_SPEED, b.speed * SPEED_INCREASE);
              b.vx = Math.abs(b.speed * Math.cos(bounceAngle));
              b.vy = b.speed * Math.sin(bounceAngle);
              rallyRef.current += 1;
              setRallyDisplay(rallyRef.current);
              setSpeedMultiplierDisplay(Math.round((b.speed / INITIAL_SPEED) * 10) / 10);

              const hitSparks = Math.min(20, Math.round(8 + (b.speed - INITIAL_SPEED) / 30));
              const hitCol = b.speed > 550 ? '#FF3D00' : b.speed > 380 ? '#FF9100' : '#4E875F';
              spawnParticles(p1X + PADDLE_WIDTH, b.y, hitCol, hitSparks);
              if (navigator.vibrate) navigator.vibrate(b.speed > 500 ? 25 : 15);
            }

            // 🏓 Collision Raquette Droite (P2)
            const p2X = V_WIDTH - 22 - PADDLE_WIDTH;
            const p2Y = p2Ref.current.y;
            if (
              b.vx > 0 &&
              b.x + BALL_RADIUS >= p2X &&
              b.x - BALL_RADIUS <= p2X + PADDLE_WIDTH &&
              b.y >= p2Y - BALL_RADIUS &&
              b.y <= p2Y + PADDLE_HEIGHT + BALL_RADIUS
            ) {
              b.x = p2X - BALL_RADIUS;
              const paddleCenter = p2Y + PADDLE_HEIGHT / 2;
              const normOffset = Math.max(
                -1,
                Math.min(1, (b.y - paddleCenter) / (PADDLE_HEIGHT / 2))
              );
              const bounceAngle = normOffset * MAX_BOUNCE_ANGLE;
              b.speed = Math.min(MAX_SPEED, b.speed * SPEED_INCREASE);
              b.vx = -Math.abs(b.speed * Math.cos(bounceAngle));
              b.vy = b.speed * Math.sin(bounceAngle);
              rallyRef.current += 1;
              setRallyDisplay(rallyRef.current);
              setSpeedMultiplierDisplay(Math.round((b.speed / INITIAL_SPEED) * 10) / 10);

              const hitSparks = Math.min(20, Math.round(8 + (b.speed - INITIAL_SPEED) / 30));
              const hitCol = b.speed > 550 ? '#FF1744' : b.speed > 380 ? '#FF6D00' : '#D9381E';
              spawnParticles(p2X, b.y, hitCol, hitSparks);
              if (navigator.vibrate) navigator.vibrate(b.speed > 500 ? 25 : 15);
            }

            // 🚨 Point Marqué !
            // Balle sortie à gauche -> Point pour P2
            if (b.x + BALL_RADIUS < 0) {
              scoreRef.current.p2 += 1;
              setScoreP2(scoreRef.current.p2);
              spawnParticles(10, b.y, '#D9381E', 25);
              if (navigator.vibrate) navigator.vibrate([40, 50, 40]);

              if (scoreRef.current.p2 >= SCORE_TARGET) {
                isGameOverRef.current = true;
                setBannerMessage(
                  isTvMode || isSpectator
                    ? `🏆 ${opponentName} GAGNE !`
                    : modeRef.current === 'vs_ai'
                    ? '🤖 DÉFAITE...'
                    : '🏆 JOUEUR 2 GAGNE !'
                );
                clock.setTimeout(() => {
                  if (!hasFinishedRef.current) {
                    hasFinishedRef.current = true;
                    onFinish(scoreRef.current.p1);
                  }
                }, 1000);
              } else {
                setBannerMessage(isTvMode || isSpectator ? `POINT POUR ${opponentName} !` : 'POINT DROITE !');
                respawnTimerRef.current = RESPAWN_DELAY;
                serveToRef.current = 'p1';
                b.x = V_WIDTH / 2;
                b.y = V_HEIGHT / 2;
              }
            }
            // Balle sortie à droite -> Point pour P1
            else if (b.x - BALL_RADIUS > V_WIDTH) {
              scoreRef.current.p1 += 1;
              setScoreP1(scoreRef.current.p1);
              spawnParticles(V_WIDTH - 10, b.y, '#4E875F', 25);
              if (navigator.vibrate) navigator.vibrate([40, 50, 40]);

              if (scoreRef.current.p1 >= SCORE_TARGET) {
                isGameOverRef.current = true;
                setBannerMessage(
                  isTvMode || isSpectator
                    ? `🏆 ${challengerName} GAGNE !`
                    : modeRef.current === 'vs_ai'
                    ? '🔥 VICTOIRE DUEL !'
                    : '🏆 JOUEUR 1 GAGNE !'
                );
                clock.setTimeout(() => {
                  if (!hasFinishedRef.current) {
                    hasFinishedRef.current = true;
                    onFinish(scoreRef.current.p1);
                  }
                }, 1000);
              } else {
                setBannerMessage('POINT GAUCHE !');
                respawnTimerRef.current = RESPAWN_DELAY;
                serveToRef.current = 'p2';
                b.x = V_WIDTH / 2;
                b.y = V_HEIGHT / 2;
              }
            }
          }

          // Déplacement fluide des raquettes
          // P1 : soit IA (en TV / Spectateur), soit suit targetY
          const p1 = p1Ref.current;
          if (isTvMode || isSpectator) {
            const b = ballRef.current;
            let targetY = (V_HEIGHT - PADDLE_HEIGHT) / 2;
            if (b.vx < 0) {
              targetY = b.y - PADDLE_HEIGHT / 2;
            }
            const aiMaxSpeed = Math.min(760, 240 + (b.speed - INITIAL_SPEED) * 0.76);
            const diff = targetY - p1.y;
            p1.y += Math.sign(diff) * Math.min(Math.abs(diff), aiMaxSpeed * dt);
          } else {
            p1.y += (p1.targetY - p1.y) * Math.min(1, 25 * dt);
          }
          p1.y = Math.max(0, Math.min(V_HEIGHT - PADDLE_HEIGHT, p1.y));

          // P2 : soit Local 2P (suit targetY), soit IA intelligente
          const p2 = p2Ref.current;
          if (modeRef.current === 'local_2p' && !isTvMode && !isSpectator) {
            p2.y += (p2.targetY - p2.y) * Math.min(1, 25 * dt);
          } else {
            // 🤖 Logique IA : suit la balle et accélère proportionnellement
            const b = ballRef.current;
            let targetY = (V_HEIGHT - PADDLE_HEIGHT) / 2;
            if (b.vx > 0) {
              // Balle arrive vers l'IA
              targetY = b.y - PADDLE_HEIGHT / 2;
            }
            const aiMaxSpeed = Math.min(760, 240 + (b.speed - INITIAL_SPEED) * 0.76);
            const diff = targetY - p2.y;
            p2.y += Math.sign(diff) * Math.min(Math.abs(diff), aiMaxSpeed * dt);
          }
          p2.y = Math.max(0, Math.min(V_HEIGHT - PADDLE_HEIGHT, p2.y));
        }

        // 2. MISE À JOUR DES PARTICULES
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life += dt;
          if (p.life >= p.maxLife) {
            particlesRef.current.splice(i, 1);
          }
        }

        // 3. RENDU GRAPHIQUE
        ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

        // Terrain sombre chaleureux
        ctx.fillStyle = '#0E1110';
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

        // Lueur centrale tamisée
        const bgGrad = ctx.createRadialGradient(
          V_WIDTH / 2,
          V_HEIGHT / 2,
          30,
          V_WIDTH / 2,
          V_HEIGHT / 2,
          260
        );
        bgGrad.addColorStop(0, 'rgba(212, 175, 55, 0.08)');
        bgGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

        // Bordures supérieure et inférieure
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 3;
        ctx.strokeRect(0, 0, V_WIDTH, V_HEIGHT);

        // Filet central en pointillés d'or
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(V_WIDTH / 2, 0);
        ctx.lineTo(V_WIDTH / 2, V_HEIGHT);
        ctx.stroke();
        ctx.setLineDash([]);

        // Cercle central subtil
        ctx.beginPath();
        ctx.arc(V_WIDTH / 2, V_HEIGHT / 2, 40, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 🏓 Rendu Raquette Gauche (P1 - Vert Émeraude)
        const p1X = 22;
        const p1Y = p1Ref.current.y;
        ctx.fillStyle = '#4E875F';
        ctx.shadowColor = '#6FA37F';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(p1X, p1Y, PADDLE_WIDTH, PADDLE_HEIGHT, 5);
        ctx.fill();
        // Ligne de brillance blanche
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillRect(p1X + 2, p1Y + 4, 2, PADDLE_HEIGHT - 8);

        // 🏓 Rendu Raquette Droite (P2 - Feu / Écarlate)
        const p2X = V_WIDTH - 22 - PADDLE_WIDTH;
        const p2Y = p2Ref.current.y;
        ctx.fillStyle = '#D9381E';
        ctx.shadowColor = '#FF7043';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.roundRect(p2X, p2Y, PADDLE_WIDTH, PADDLE_HEIGHT, 5);
        ctx.fill();
        // Ligne de brillance blanche
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillRect(p2X + PADDLE_WIDTH - 4, p2Y + 4, 2, PADDLE_HEIGHT - 8);

        ctx.shadowBlur = 0; // Reset ombre

        // Traînée lumineuse de la balle avec couleur ardente à haute vitesse
        const b = ballRef.current;
        const isHighSpeed = b.speed > 520;
        const isMedSpeed = b.speed > 370;

        for (let i = 0; i < b.trail.length; i++) {
          const t = b.trail[i];
          const trRatio = 1 - (i + 1) / (b.trail.length + 1);
          ctx.beginPath();
          ctx.arc(t.x, t.y, BALL_RADIUS * trRatio, 0, Math.PI * 2);
          const trailColor = isHighSpeed
            ? `rgba(255, 61, 0, ${0.75 * trRatio})`
            : isMedSpeed
            ? `rgba(255, 145, 0, ${0.6 * trRatio})`
            : `rgba(255, 224, 130, ${0.45 * trRatio})`;
          ctx.fillStyle = trailColor;
          ctx.fill();
        }

        // 🎾 Balle Pong lumineuse (effets visuels dynamiques selon vitesse)
        ctx.shadowColor = isHighSpeed ? '#FF3D00' : isMedSpeed ? '#FF9100' : '#FFE082';
        ctx.shadowBlur = isHighSpeed ? 22 : isMedSpeed ? 16 : 12;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BALL_RADIUS + (isHighSpeed ? 1.5 : 0), 0, Math.PI * 2);
        ctx.fillStyle = isHighSpeed ? '#FFF8E1' : '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = isHighSpeed ? '#FF3D00' : isMedSpeed ? '#FF9100' : '#D4AF37';
        ctx.lineWidth = isHighSpeed ? 2.5 : 1.5;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Rendu des Particules
        for (const p of particlesRef.current) {
          const alpha = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      animId = clock.requestAnimationFrame(loop);
    };

    animId = clock.requestAnimationFrame(loop);
    return () => clock.cancelAnimationFrame(animId);
  }, [onFinish, clock]);

  // Contrôles tactiles & souris (Glissement direct vertical)
  const updatePaddleFromPointer = (clientX: number, clientY: number, targetRef: HTMLCanvasElement) => {
    const rect = targetRef.getBoundingClientRect();
    const scaleX = V_WIDTH / rect.width;
    const scaleY = V_HEIGHT / rect.height;
    const localX = (clientX - rect.left) * scaleX;
    const localY = (clientY - rect.top) * scaleY;

    if (modeRef.current === 'local_2p') {
      // Split Screen : Gauche = P1, Droite = P2
      if (localX < V_WIDTH / 2) {
        p1Ref.current.targetY = localY - PADDLE_HEIGHT / 2;
      } else {
        p2Ref.current.targetY = localY - PADDLE_HEIGHT / 2;
      }
    } else {
      // Mode vs IA : tout l'écran contrôle P1 (très réactif et naturel)
      p1Ref.current.targetY = localY - PADDLE_HEIGHT / 2;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });
    updatePaddleFromPointer(e.clientX, e.clientY, e.currentTarget);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
    });
    updatePaddleFromPointer(e.clientX, e.clientY, e.currentTarget);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore si déjà relâché
    }
  };

  return (
    <div className="w-full flex flex-col items-center select-none touch-none space-y-2.5">
      {/* HUD Supérieur : Sélecteur de Mode + Scoreboard */}
      <div className="w-full flex items-center justify-between px-1">
        {/* Choix Mode : Solo IA ou 2J Local (ou bandeau des 2 joueurs en mode TV / Spectateur) */}
        {isTvMode || isSpectator ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-black/60 border border-white/20 text-xs font-black">
            <span className="text-[#6FA37F]">{challengerAvatar} {challengerName}</span>
            <span className="text-amber-400 font-extrabold">VS</span>
            <span className="text-[#FF7043]">{opponentName} {opponentAvatar}</span>
          </div>
        ) : (
          <div className="flex rounded-xl bg-black/60 p-0.5 border border-[#D4AF37]">
            <button
              type="button"
              onClick={() => setGameMode('vs_ai')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${
                gameMode === 'vs_ai'
                  ? 'bg-[#4E875F] text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              👤 VS 🤖 IA
            </button>
            <button
              type="button"
              onClick={() => setGameMode('local_2p')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${
                gameMode === 'local_2p'
                  ? 'bg-[#B85D19] text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              👤 VS 👤 2J
            </button>
          </div>
        )}

        {/* Indicateur d'échange et de vitesse ardente (Rally & Vitesse) */}
        {rallyDisplay > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-xl bg-black/60 border border-[#D4AF37] text-[11px] font-black animate-pulse">
            <span className="text-[#D4AF37]">
              🔥 {rallyDisplay} {rallyDisplay === 1 ? 'ÉCHANGE' : 'ÉCHANGES'}
            </span>
            <span className="text-gray-400">•</span>
            <span
              className={
                speedMultiplierDisplay >= 2
                  ? 'text-red-400 font-black'
                  : speedMultiplierDisplay >= 1.4
                  ? 'text-orange-400 font-extrabold'
                  : 'text-yellow-300 font-bold'
              }
            >
              ⚡ x{speedMultiplierDisplay.toFixed(1)}
            </span>
          </div>
        )}

        {/* Tableau des Scores */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/70 border border-[#D4AF37]">
          <span className="text-base font-black text-[#6FA37F]">{scoreP1}</span>
          <span className="text-xs font-black text-gray-400">—</span>
          <span className="text-base font-black text-[#FF7043]">{scoreP2}</span>
          <span className="text-[9px] font-black uppercase tracking-wider text-[#D4AF37] ml-1">
            (1ER À {SCORE_TARGET})
          </span>
        </div>
      </div>

      {/* Arène Pong Canvas 16:9 */}
      <div className="relative w-full aspect-[540/320] rounded-2xl overflow-hidden border-2 border-[#D4AF37] shadow-2xl bg-black">
        <canvas
          ref={canvasRef}
          width={V_WIDTH}
          height={V_HEIGHT}
          className="w-full h-full cursor-pointer touch-none"
          onPointerDown={isTvMode || isSpectator ? undefined : handlePointerDown}
          onPointerMove={isTvMode || isSpectator ? undefined : handlePointerMove}
          onPointerUp={isTvMode || isSpectator ? undefined : handlePointerUp}
          onPointerCancel={isTvMode || isSpectator ? undefined : handlePointerUp}
        />

        {/* Bannière d'Annonce Centrale (Point, Prêt, Victoire) */}
        {bannerMessage && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="px-5 py-2 rounded-2xl bg-black/85 border-2 border-[#D4AF37] text-sm font-black text-[#D4AF37] shadow-2xl animate-bounce">
              {bannerMessage}
            </div>
          </div>
        )}

        {/* Guides visuels de touches en bas */}
        <div className="absolute bottom-1.5 inset-x-2 pointer-events-none flex justify-between text-[9px] font-extrabold text-gray-400/80">
          <span>↕️ Glissez pour bouger (P1)</span>
          <span>{gameMode === 'local_2p' ? '↕️ Glissez pour bouger (P2)' : '🤖 Adversaire IA'}</span>
        </div>
      </div>
    </div>
  );
};

// 11. SÉANCE DE TIRS AU BUT 1v1 (Penalty Shootout)
// ============================================================================
interface PenaltyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface PenaltyDuelGameProps {
  challengerName?: string;
  opponentName?: string;
  challengerAvatar?: string;
  opponentAvatar?: string;
  isTvMode?: boolean;
  isSpectator?: boolean;
  onFinish: (score: number) => void;
}

export const PenaltyDuelGame: React.FC<PenaltyDuelGameProps> = ({
  challengerName = 'Joueur 1',
  opponentName = 'Adversaire',
  challengerAvatar = '👤',
  opponentAvatar = '🤖',
  isTvMode = false,
  isSpectator = false,
  onFinish,
}) => {
  const clock = useMiniGameClock();
  const V_WIDTH = 480;
  const V_HEIGHT = 320;
  const TOTAL_ROUNDS = 3; // 3 tirs chacun
  const GOAL_LEFT = 110;
  const GOAL_RIGHT = 370;
  const GOAL_TOP = 65;
  const GOAL_BOTTOM = 185;
  const BALL_START_X = 240;
  const BALL_START_Y = 270;

  type GoalieZone = 'top_left' | 'bottom_left' | 'center' | 'top_right' | 'bottom_right';

  const GOALIE_ZONES: Record<GoalieZone, { x: number; y: number; label: string }> = {
    top_left:     { x: 155, y: 95,  label: '↖️ Haut Gauche' },
    bottom_left:  { x: 155, y: 165, label: '↙️ Bas Gauche' },
    center:       { x: 240, y: 130, label: '⬆️ Au Milieu' },
    top_right:    { x: 325, y: 95,  label: '↗️ Haut Droite' },
    bottom_right: { x: 325, y: 165, label: '↘️ Bas Droite' },
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // État de la partie
  const [gameMode, setGameMode] = useState<'vs_ai' | 'local_2p'>('vs_ai');
  const [round, setRound] = useState(1);
  const [turn, setTurn] = useState<0 | 1>(0); // 0 = P1 tire, P2 au goal ; 1 = P2 tire, P1 au goal
  const [p1History, setP1History] = useState<boolean[]>([]);
  const [p2History, setP2History] = useState<boolean[]>([]);
  const [banner, setBanner] = useState<string>('À VOUS DE TIRER !');
  const [isGameOver, setIsGameOver] = useState(false);
  const [selectedGoalieZone, setSelectedGoalieZone] = useState<GoalieZone | null>(null);
  const selectedGoalieZoneRef = useRef<GoalieZone | null>(null);
  selectedGoalieZoneRef.current = selectedGoalieZone;

  const modeRef = useRef<'vs_ai' | 'local_2p'>('vs_ai');
  modeRef.current = gameMode;

  const p1HistoryRef = useRef<boolean[]>([]);
  p1HistoryRef.current = p1History;
  const p2HistoryRef = useRef<boolean[]>([]);
  p2HistoryRef.current = p2History;

  const roundRef = useRef(1);
  roundRef.current = round;
  const turnRef = useRef<0 | 1>(0);
  turnRef.current = turn;

  // État de tir & gardien
  const isKickingRef = useRef(false);
  const kickProgressRef = useRef(0);
  const kickTargetRef = useRef<{ x: number; y: number }>({ x: 240, y: 120 });
  const goaliePosRef = useRef<{ x: number; y: number; targetX: number; targetY: number }>({
    x: 240,
    y: 170,
    targetX: 240,
    targetY: 170,
  });

  const isAimingRef = useRef(false);
  const aimPosRef = useRef<{ x: number; y: number }>({ x: 240, y: 120 });
  const particlesRef = useRef<PenaltyParticle[]>([]);
  const hasFinishedRef = useRef(false);
  const screenShakeRef = useRef(0);
  const ballSpinRef = useRef(0);
  const netWobbleRef = useRef(0);

  // Déclenche une explosion de particules dorées/vertes ou rouges
  const spawnParticles = (x: number, y: number, color: string, count = 25) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 160 + 40;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: Math.random() * 3 + 2,
        life: 0,
        maxLife: Math.random() * 0.45 + 0.35,
      });
    }
  };

  // Déclenche le tir vers une cible (targetX, targetY)
  const executeShot = (targetX: number, targetY: number, keeperDiveX?: number, keeperDiveY?: number) => {
    if (isKickingRef.current || isGameOver) return;
    isKickingRef.current = true;
    kickProgressRef.current = 0;
    kickTargetRef.current = { x: targetX, y: targetY };

    // Détermination de la réaction du gardien
    const currentIsP1Kicker = turnRef.current === 0;
    let diveX = 240;
    let diveY = 165;

    if (keeperDiveX !== undefined && keeperDiveY !== undefined) {
      diveX = keeperDiveX;
      diveY = keeperDiveY;
    } else if (currentIsP1Kicker && modeRef.current === 'vs_ai') {
      // IA au Goal : choix parmi les 5 zones
      let targetZone: GoalieZone = 'center';
      if (targetX < 200) {
        targetZone = targetY < 130 ? 'top_left' : 'bottom_left';
      } else if (targetX > 280) {
        targetZone = targetY < 130 ? 'top_right' : 'bottom_right';
      } else {
        targetZone = 'center';
      }

      // Proba d'arrêt : 75% au centre, 40% dans les 4 coins
      const isCorner = targetZone !== 'center';
      const willSave = Math.random() < (isCorner ? 0.40 : 0.75);

      if (willSave) {
        diveX = GOALIE_ZONES[targetZone].x + (Math.random() * 12 - 6);
        diveY = GOALIE_ZONES[targetZone].y + (Math.random() * 12 - 6);
      } else {
        const allZones: GoalieZone[] = ['top_left', 'bottom_left', 'center', 'top_right', 'bottom_right'];
        const otherZones = allZones.filter((z) => z !== targetZone);
        const wrongZone = otherZones[Math.floor(Math.random() * otherZones.length)];
        diveX = GOALIE_ZONES[wrongZone].x;
        diveY = GOALIE_ZONES[wrongZone].y;
      }
    } else if (!currentIsP1Kicker && modeRef.current === 'vs_ai') {
      // Joueur humain au but contre l'IA
      if (selectedGoalieZoneRef.current) {
        diveX = GOALIE_ZONES[selectedGoalieZoneRef.current].x;
        diveY = GOALIE_ZONES[selectedGoalieZoneRef.current].y;
      } else {
        diveX = 240;
        diveY = 165;
      }
    } else {
      // 2J local ou par défaut
      if (selectedGoalieZoneRef.current) {
        diveX = GOALIE_ZONES[selectedGoalieZoneRef.current].x;
        diveY = GOALIE_ZONES[selectedGoalieZoneRef.current].y;
      } else {
        diveX = 240;
        diveY = 165;
      }
    }

    goaliePosRef.current.targetX = diveX;
    goaliePosRef.current.targetY = diveY;

    if (navigator.vibrate) navigator.vibrate(25);
  };

  // Lance automatiquement le tir de l'IA quand c'est à son tour de tirer
  useEffect(() => {
    if (isGameOver) return;
    const isAiKicking =
      (turn === 1 && gameMode === 'vs_ai') ||
      ((isTvMode || isSpectator) && !isKickingRef.current);

    if (isAiKicking && !isKickingRef.current) {
      const kicker = turn === 0 ? challengerName : opponentName;
      setBanner(`👟 ${kicker} s'élance pour tirer !`);
      const timer = clock.setTimeout(() => {
        // Choix d'une cible par l'IA (cadre ou coin)
        const targets = [
          { x: 145, y: 95 }, // Lucarne gauche
          { x: 335, y: 95 }, // Lucarne droite
          { x: 155, y: 165 }, // Ras du poteau gauche
          { x: 325, y: 165 }, // Ras du poteau droit
          { x: 240, y: Math.round(80 + Math.random() * 90) }, // Centre (en haut, au milieu ou au ras du sol)
        ];
        const chosen = targets[Math.floor(Math.random() * targets.length)];
        executeShot(chosen.x, chosen.y);
      }, 1200);

      return () => clock.clearTimeout(timer);
    }
  }, [turn, round, gameMode, isGameOver, opponentName, challengerName, isTvMode, isSpectator, clock]);

  // Boucle d'animation principale (Canvas 60fps)
  useEffect(() => {
    let animId: number;
    let lastTime = clock.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        // 1. PHYSIQUE DU TIR
        if (isKickingRef.current) {
          kickProgressRef.current += dt * 1.85; // Durée du tir ~0.55s

          // Le gardien plonge rapidement
          const g = goaliePosRef.current;
          const currentKickTarget = kickTargetRef.current;
          const isMidShot = Math.abs(currentKickTarget.x - 240) <= 50;
          const isMidKeeper = selectedGoalieZoneRef.current === 'center' || Math.abs(g.targetX - 240) < 25;
          if (isMidShot && isMidKeeper) {
            // Ajustement dynamique vers la hauteur du tir au milieu (en haut ou en bas)
            g.targetY = Math.max(GOAL_TOP + 18, Math.min(GOAL_BOTTOM - 10, currentKickTarget.y));
          }
          g.x += (g.targetX - g.x) * Math.min(1, 14 * dt);
          g.y += (g.targetY - g.y) * Math.min(1, 14 * dt);

          if (kickProgressRef.current >= 1) {
            // ARRIVÉE DU BALLON : RÉSULTAT DU TIR
            isKickingRef.current = false;
            const target = kickTargetRef.current;
            const isInsideGoal =
              target.x >= GOAL_LEFT + 6 &&
              target.x <= GOAL_RIGHT - 6 &&
              target.y >= GOAL_TOP + 6 &&
              target.y <= GOAL_BOTTOM;

            // Collision avec les gants du gardien
            const distToGoalie = Math.hypot(target.x - g.x, target.y - g.y);
            let isSaved = distToGoalie < 46;

            // Règle : si le tir est au milieu (en haut, au centre ou en bas),
            // le gardien l'arrête systématiquement s'il a choisi le milieu !
            const isShotInMiddle = Math.abs(target.x - 240) <= 50 && target.y >= GOAL_TOP - 6 && target.y <= GOAL_BOTTOM + 6;
            const isKeeperInMiddle = selectedGoalieZoneRef.current === 'center' || Math.abs(g.targetX - 240) < 25;

            if (isShotInMiddle && isKeeperInMiddle) {
              isSaved = true;
              g.x = target.x;
              g.y = Math.max(GOAL_TOP + 18, Math.min(GOAL_BOTTOM - 12, target.y));
            }

            // Poteau / Barre
            const hitPost =
              Math.abs(target.x - GOAL_LEFT) < 10 ||
              Math.abs(target.x - GOAL_RIGHT) < 10 ||
              Math.abs(target.y - GOAL_TOP) < 10;

            let isGoal = false;
            if (isSaved) {
              setBanner('🧤 ARRÊT DU GARDIEN !');
              spawnParticles(g.x, g.y, '#FF9800', 30);
              spawnParticles(g.x, g.y, '#FFFFFF', 15);
              screenShakeRef.current = 5;
              if (navigator.vibrate) navigator.vibrate(35);
            } else if (isInsideGoal) {
              isGoal = true;
              setBanner('⚽ BUUUUT ! 🔥');
              spawnParticles(target.x, target.y, '#FFD700', 40);
              spawnParticles(target.x, target.y, '#4ADE80', 25);
              spawnParticles(target.x, target.y, '#FFFFFF', 20);
              screenShakeRef.current = 9;
              netWobbleRef.current = 1.0;
              if (navigator.vibrate) navigator.vibrate([70, 40, 70]);
            } else if (hitPost) {
              setBanner('🥅 POTEAU / BARRE !');
              spawnParticles(target.x, target.y, '#EF4444', 30);
              spawnParticles(target.x, target.y, '#FFD700', 15);
              screenShakeRef.current = 7;
              if (navigator.vibrate) navigator.vibrate(80);
            } else {
              setBanner('💨 HORS CADRE !');
              if (navigator.vibrate) navigator.vibrate(25);
            }

            // Enregistrement du tir dans l'historique
            const isP1 = turnRef.current === 0;
            if (isP1) {
              setP1History((prev) => [...prev, isGoal]);
            } else {
              setP2History((prev) => [...prev, isGoal]);
            }

            // Passage au tour suivant après court répit
            clock.setTimeout(() => {
              // Réinitialisation de la position du gardien et du ballon
              goaliePosRef.current = { x: 240, y: 170, targetX: 240, targetY: 170 };
              setSelectedGoalieZone(null);
              selectedGoalieZoneRef.current = null;

              if (turnRef.current === 0) {
                // P1 a tiré -> à P2 de tirer !
                setTurn(1);
                setBanner(
                  modeRef.current === 'vs_ai'
                    ? `🧤 PLONGEZ POUR ARRÊTER LE TIR DE ${opponentName} !`
                    : `👟 AU TOUR DE ${opponentName} DE TIRER !`
                );
              } else {
                // P2 a tiré -> fin de la ronde !
                const nextRound = roundRef.current + 1;
                const newP1Score = p1HistoryRef.current.reduce((a, b) => a + (b ? 1 : 0), 0) + (isP1 && isGoal ? 1 : 0);
                const newP2Score = p2HistoryRef.current.reduce((a, b) => a + (b ? 1 : 0), 0) + (!isP1 && isGoal ? 1 : 0);

                if (nextRound > TOTAL_ROUNDS) {
                  // Vérification de victoire ou mort subite
                  if (newP1Score !== newP2Score) {
                    setIsGameOver(true);
                    const winner = newP1Score > newP2Score ? challengerName : opponentName;
                    setBanner(`🏆 VICTOIRE DE ${winner} (${newP1Score} - ${newP2Score}) !`);
                    clock.setTimeout(() => {
                      if (!hasFinishedRef.current) {
                        hasFinishedRef.current = true;
                        onFinish(newP1Score);
                      }
                    }, 1400);
                    return;
                  } else {
                    // Égalité -> Mort Subite !
                    setRound(nextRound);
                    setTurn(0);
                    setBanner('⚡ MORT SUBITE ! 1 TIR CHACUN !');
                  }
                } else {
                  setRound(nextRound);
                  setTurn(0);
                  setBanner(`👟 RONDE ${nextRound} — À ${challengerName} DE TIRER !`);
                }
              }
            }, 1300);
          }
        }

        // 2. MISE À JOUR DES PARTICULES
        for (let i = particlesRef.current.length - 1; i >= 0; i--) {
          const p = particlesRef.current[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life += dt;
          if (p.life >= p.maxLife) {
            particlesRef.current.splice(i, 1);
          }
        }

        // 3. PHYSIQUE D'ANIMATION (SHAKE, WOBBLE, SPIN)
        if (screenShakeRef.current > 0) {
          screenShakeRef.current = Math.max(0, screenShakeRef.current - dt * 18);
        }
        if (netWobbleRef.current > 0) {
          netWobbleRef.current = Math.max(0, netWobbleRef.current - dt * 2.2);
        }
        if (isKickingRef.current) {
          ballSpinRef.current += dt * 18;
        }

        // 4. RENDU GRAPHIQUE HAUTE FIDÉLITÉ
        ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);
        ctx.save();

        // Secousse d'écran dynamique (Goal / Poteau)
        if (screenShakeRef.current > 0) {
          const s = screenShakeRef.current;
          ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
        }

        // A. Ciel nocturne et ambiance de stade
        const skyGrad = ctx.createLinearGradient(0, 0, 0, 160);
        skyGrad.addColorStop(0, '#040711');
        skyGrad.addColorStop(0.6, '#0B1528');
        skyGrad.addColorStop(1, '#132840');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, V_WIDTH, 175);

        // Pylônes de projecteurs de stade
        ctx.fillStyle = '#1A2333';
        ctx.fillRect(16, 16, 8, 85);
        ctx.fillRect(V_WIDTH - 24, 16, 8, 85);
        ctx.fillStyle = '#FFFAED';
        for (let py = 18; py <= 36; py += 7) {
          ctx.fillRect(13, py, 14, 5);
          ctx.fillRect(V_WIDTH - 27, py, 14, 5);
        }

        // Halos lumineux volumétriques des projecteurs
        const beamL = ctx.createRadialGradient(20, 26, 8, 160, 150, 240);
        beamL.addColorStop(0, 'rgba(255, 248, 220, 0.30)');
        beamL.addColorStop(0.4, 'rgba(255, 245, 200, 0.10)');
        beamL.addColorStop(1, 'transparent');
        ctx.fillStyle = beamL;
        ctx.fillRect(0, 0, V_WIDTH, 260);

        const beamR = ctx.createRadialGradient(V_WIDTH - 20, 26, 8, 320, 150, 240);
        beamR.addColorStop(0, 'rgba(255, 248, 220, 0.30)');
        beamR.addColorStop(0.4, 'rgba(255, 245, 200, 0.10)');
        beamR.addColorStop(1, 'transparent');
        ctx.fillStyle = beamR;
        ctx.fillRect(0, 0, V_WIDTH, 260);

        // Tribunes du public avec supporters animés
        const standTop = 45;
        const standH = 86;
        ctx.fillStyle = '#0B111D';
        ctx.fillRect(0, standTop, V_WIDTH, standH);

        for (let row = 0; row < 5; row++) {
          const yRow = standTop + 8 + row * 15;
          ctx.fillStyle = row % 2 === 0 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.35)';
          ctx.fillRect(0, yRow - 2, V_WIDTH, 13);
          for (let x = 6; x < V_WIDTH; x += 13) {
            const fanIdx = Math.floor((x + row * 19) % 7);
            const fanColors = ['#D9381E', '#4ADE80', '#FBBF24', '#60A5FA', '#E5E7EB', '#FB923C', '#C084FC'];
            ctx.fillStyle = fanColors[fanIdx];
            ctx.fillRect(x + (row % 2) * 6, yRow + 2, 7, 6);
            ctx.fillStyle = '#FED7AA';
            ctx.beginPath();
            ctx.arc(x + (row % 2) * 6 + 3.5, yRow + 1, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Flashs photos aléatoires dans le public
        if (Math.random() < 0.16) {
          const fx = 30 + Math.random() * (V_WIDTH - 60);
          const fy = standTop + 5 + Math.random() * (standH - 15);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.beginPath();
          ctx.arc(fx, fy, Math.random() * 7 + 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Panneaux publicitaires LED animés
        const ledY = 133;
        const ledH = 18;
        ctx.fillStyle = '#060A0E';
        ctx.fillRect(0, ledY, V_WIDTH, ledH);
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0, ledY, V_WIDTH, ledH);
        ctx.fillStyle = '#FBBF24';
        ctx.font = 'bold 9px monospace';
        const ledText = '⚽ EL FUEGO CHAMPIONSHIP 2026 🏆 POCO ARENA STADIUM ⚡ 1V1 PENALTY SHOOTOUT ⚽';
        const textOffset = ((now * 0.04) % 360);
        ctx.fillText(ledText, -textOffset, ledY + 12);
        ctx.fillText(ledText, -textOffset + 480, ledY + 12);

        // B. Pelouse 3D avec perspective profonde
        const pitchTop = 151;
        const turfGrad = ctx.createLinearGradient(0, pitchTop, 0, V_HEIGHT);
        turfGrad.addColorStop(0, '#194A23');
        turfGrad.addColorStop(0.4, '#1E582A');
        turfGrad.addColorStop(1, '#143C1D');
        ctx.fillStyle = turfGrad;
        ctx.fillRect(0, pitchTop, V_WIDTH, V_HEIGHT - pitchTop);

        // Bandes de tonte en perspective
        const lawnStripes = [
          { y: 151, h: 10 },
          { y: 161, h: 14 },
          { y: 175, h: 18 },
          { y: 193, h: 22 },
          { y: 215, h: 26 },
          { y: 241, h: 32 },
          { y: 273, h: 47 },
        ];
        lawnStripes.forEach((stripe, idx) => {
          if (idx % 2 === 1) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
            ctx.fillRect(0, stripe.y, V_WIDTH, stripe.h);
          }
        });

        // Lignes officielles du terrain (Blanc lumineux avec bordure)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(35, GOAL_BOTTOM);
        ctx.lineTo(V_WIDTH - 35, GOAL_BOTTOM);
        ctx.stroke();

        // Zone des 5m50 (Six-yard box)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(GOAL_LEFT - 32, GOAL_BOTTOM, (GOAL_RIGHT - GOAL_LEFT) + 64, 38);

        // Arc de cercle de penalty
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(BALL_START_X, BALL_START_Y - 10, 48, Math.PI * 0.15, Math.PI * 0.85, true);
        ctx.stroke();

        // Point de penalty officiel
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(BALL_START_X, BALL_START_Y + 2, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(BALL_START_X, BALL_START_Y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // C. Cages de Foot en 3D
        const rearDepthX = 14;
        const rearDepthY = 24;
        const REAR_LEFT = GOAL_LEFT + rearDepthX;
        const REAR_RIGHT = GOAL_RIGHT - rearDepthX;
        const REAR_TOP = GOAL_TOP - rearDepthY;
        const REAR_BOTTOM = GOAL_BOTTOM - 8;

        // Ondulation du filet si but marqué
        const wobble = netWobbleRef.current * Math.sin(now * 0.035) * 6;

        // Dégradé d'ombre au fond du filet
        const netShadow = ctx.createLinearGradient(0, REAR_TOP, 0, GOAL_BOTTOM);
        netShadow.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
        netShadow.addColorStop(1, 'rgba(0, 0, 0, 0.15)');
        ctx.fillStyle = netShadow;
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT, GOAL_TOP);
        ctx.lineTo(REAR_LEFT, REAR_TOP);
        ctx.lineTo(REAR_RIGHT, REAR_TOP);
        ctx.lineTo(GOAL_RIGHT, GOAL_TOP);
        ctx.lineTo(GOAL_RIGHT, GOAL_BOTTOM);
        ctx.lineTo(REAR_RIGHT, REAR_BOTTOM);
        ctx.lineTo(REAR_LEFT, REAR_BOTTOM);
        ctx.lineTo(GOAL_LEFT, GOAL_BOTTOM);
        ctx.closePath();
        ctx.fill();

        // Maillage 3D en losanges / nid d'abeille
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = GOAL_LEFT; x <= GOAL_RIGHT; x += 15) {
          const rx = REAR_LEFT + ((x - GOAL_LEFT) / (GOAL_RIGHT - GOAL_LEFT)) * (REAR_RIGHT - REAR_LEFT);
          ctx.moveTo(x, GOAL_TOP);
          ctx.lineTo(rx + wobble, REAR_TOP);
          ctx.lineTo(rx + wobble, REAR_BOTTOM);
          ctx.lineTo(x, GOAL_BOTTOM);
        }
        for (let y = GOAL_TOP; y <= GOAL_BOTTOM; y += 14) {
          const ry = REAR_TOP + ((y - GOAL_TOP) / (GOAL_BOTTOM - GOAL_TOP)) * (REAR_BOTTOM - REAR_TOP);
          ctx.moveTo(GOAL_LEFT, y);
          ctx.lineTo(REAR_LEFT + wobble, ry);
          ctx.lineTo(REAR_RIGHT + wobble, ry);
          ctx.lineTo(GOAL_RIGHT, y);
        }
        ctx.stroke();

        // Poutres arrière de tension
        ctx.strokeStyle = '#4A5568';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT, GOAL_TOP);
        ctx.lineTo(REAR_LEFT, REAR_TOP);
        ctx.lineTo(REAR_LEFT, REAR_BOTTOM);
        ctx.moveTo(GOAL_RIGHT, GOAL_TOP);
        ctx.lineTo(REAR_RIGHT, REAR_TOP);
        ctx.lineTo(REAR_RIGHT, REAR_BOTTOM);
        ctx.moveTo(REAR_LEFT, REAR_TOP);
        ctx.lineTo(REAR_RIGHT, REAR_TOP);
        ctx.stroke();

        // Cibles subtiles dans les 5 zones quand le gardien choisit
        if (turn === 1 && !isGameOver && !isKickingRef.current) {
          const zonesList = [
            { key: 'top_left', x: 155, y: 95 },
            { key: 'bottom_left', x: 155, y: 165 },
            { key: 'center', x: 240, y: 130 },
            { key: 'top_right', x: 325, y: 95 },
            { key: 'bottom_right', x: 325, y: 165 },
          ];
          zonesList.forEach((z) => {
            const isSel = selectedGoalieZone === z.key;
            ctx.strokeStyle = isSel ? '#F59E0B' : 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = isSel ? 2.5 : 1;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(z.x, z.y, isSel ? 18 : 14, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            if (isSel) {
              ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
              ctx.fill();
            }
          });
        }

        // Poteaux principaux avant blancs laqués 3D
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(GOAL_LEFT, GOAL_BOTTOM + 2, 7, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(GOAL_RIGHT, GOAL_BOTTOM + 2, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        const postGradL = ctx.createLinearGradient(GOAL_LEFT - 5, 0, GOAL_LEFT + 5, 0);
        postGradL.addColorStop(0, '#CBD5E1');
        postGradL.addColorStop(0.3, '#FFFFFF');
        postGradL.addColorStop(1, '#94A3B8');
        ctx.strokeStyle = postGradL;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT, GOAL_BOTTOM);
        ctx.lineTo(GOAL_LEFT, GOAL_TOP);
        ctx.stroke();

        const postGradR = ctx.createLinearGradient(GOAL_RIGHT - 5, 0, GOAL_RIGHT + 5, 0);
        postGradR.addColorStop(0, '#CBD5E1');
        postGradR.addColorStop(0.3, '#FFFFFF');
        postGradR.addColorStop(1, '#94A3B8');
        ctx.strokeStyle = postGradR;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(GOAL_RIGHT, GOAL_BOTTOM);
        ctx.lineTo(GOAL_RIGHT, GOAL_TOP);
        ctx.stroke();

        const barGrad = ctx.createLinearGradient(0, GOAL_TOP - 4, 0, GOAL_TOP + 4);
        barGrad.addColorStop(0, '#FFFFFF');
        barGrad.addColorStop(0.5, '#E2E8F0');
        barGrad.addColorStop(1, '#64748B');
        ctx.strokeStyle = barGrad;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT - 2, GOAL_TOP);
        ctx.lineTo(GOAL_RIGHT + 2, GOAL_TOP);
        ctx.stroke();

        // Liseré or de finition El Fuego
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(GOAL_LEFT - 3, GOAL_TOP - 4);
        ctx.lineTo(GOAL_RIGHT + 3, GOAL_TOP - 4);
        ctx.stroke();

        // D. Gardien de But Pro Détaillé
        const g = goaliePosRef.current;
        const isDiving = isKickingRef.current || Math.abs(g.x - 240) > 15 || g.y < 155;
        const idleBounce = isDiving ? 0 : Math.sin(now * 0.007) * 3;
        const tilt = isDiving ? Math.max(-0.45, Math.min(0.45, (g.targetX - 240) * 0.004)) : 0;

        // Ombre dynamique
        const shadowScale = Math.max(0.35, 1 - (170 - g.y) * 0.007);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(g.x, 185, 24 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(g.x, g.y + idleBounce);
        ctx.rotate(tilt);

        // Jambes & Crampons
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-10, -2, 6, 18);
        ctx.fillRect(4, -2, 6, 18);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(-12, 13, 9, 5);
        ctx.fillRect(3, 13, 9, 5);
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(-12, 17, 9, 2);
        ctx.fillRect(3, 17, 9, 2);

        // Short de sport
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(-13, -12, 26, 14, 3);
        ctx.fill();
        ctx.fillStyle = '#D4AF37';
        ctx.fillRect(-13, -2, 26, 2);

        // Maillot pro
        const jerseyColor = turnRef.current === 0 ? '#DC2626' : '#16A34A';
        const jerseyGrad = ctx.createLinearGradient(-15, -34, 15, -12);
        jerseyGrad.addColorStop(0, jerseyColor);
        jerseyGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = jerseyGrad;
        ctx.beginPath();
        ctx.roundRect(-15, -34, 30, 24, 7);
        ctx.fill();
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('1', 0, -20);

        // Tête & visage
        ctx.fillStyle = '#FDBA74';
        ctx.fillRect(-4, -40, 8, 7);
        ctx.fillStyle = '#FED7AA';
        ctx.beginPath();
        ctx.arc(0, -45, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(0, -48, 11, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-11, -49, 22, 3);

        // Gants Pro
        let gloveSpread = 24;
        let gloveY = -26;
        if (isDiving) {
          if (g.y < 125) {
            gloveSpread = 30;
            gloveY = -48;
          } else if (g.y > 150) {
            gloveSpread = 32;
            gloveY = -6;
          } else {
            gloveSpread = 26;
            gloveY = -28;
          }
        }

        ctx.strokeStyle = jerseyColor;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12, -30);
        ctx.lineTo(-gloveSpread, gloveY + 6);
        ctx.moveTo(12, -30);
        ctx.lineTo(gloveSpread, gloveY + 6);
        ctx.stroke();

        // Gant gauche
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(-gloveSpread, gloveY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-gloveSpread + 1, gloveY + 1, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Gant droit
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(gloveSpread, gloveY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(gloveSpread - 1, gloveY + 1, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();

        // E. Viseur / Trajectoire d'aide si en cours de visée
        if (isAimingRef.current && !isKickingRef.current) {
          const aim = aimPosRef.current;
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(BALL_START_X, BALL_START_Y);
          ctx.quadraticCurveTo(
            (BALL_START_X + aim.x) / 2,
            Math.min(BALL_START_Y, aim.y) - 30,
            aim.x,
            aim.y
          );
          ctx.stroke();
          ctx.setLineDash([]);

          const pulse = Math.sin(now * 0.01) * 3;
          ctx.strokeStyle = '#FBBF24';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(aim.x, aim.y, 16 + pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(aim.x, aim.y, 8, 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(aim.x - 22, aim.y);
          ctx.lineTo(aim.x - 10, aim.y);
          ctx.moveTo(aim.x + 10, aim.y);
          ctx.lineTo(aim.x + 22, aim.y);
          ctx.moveTo(aim.x - 22, aim.y);
          ctx.lineTo(aim.x - 10, aim.y);
          ctx.moveTo(aim.x, aim.y - 22);
          ctx.lineTo(aim.x, aim.y - 10);
          ctx.moveTo(aim.x, aim.y + 10);
          ctx.lineTo(aim.x, aim.y + 22);
          ctx.stroke();
        }

        // F. Silhouette du Tireur en premier plan
        const isKicking = isKickingRef.current;
        const kickerKickAngle = isKicking ? Math.min(Math.PI * 0.45, kickProgressRef.current * Math.PI) : 0;
        const kickerColor = turnRef.current === 0 ? '#16A34A' : '#DC2626';

        ctx.save();
        ctx.translate(BALL_START_X - 30, BALL_START_Y + 28);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-10, -12, 6, 18);
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(-12, 4, 9, 5);

        ctx.save();
        ctx.translate(6, -10);
        ctx.rotate(isKicking ? -kickerKickAngle : 0.2);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-3, 0, 6, 18);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-4, 16, 9, 6);
        ctx.restore();

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.roundRect(-14, -24, 26, 14, 4);
        ctx.fill();

        ctx.fillStyle = kickerColor;
        ctx.beginPath();
        ctx.roundRect(-14, -46, 26, 24, 6);
        ctx.fill();
        ctx.strokeStyle = '#D4AF37';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(-1, -54, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // G. Ballon de Football 3D & Traînée
        let ballX = BALL_START_X;
        let ballY = BALL_START_Y;
        let ballRadius = 13;

        if (isKickingRef.current) {
          const t = Math.min(1, kickProgressRef.current);
          const target = kickTargetRef.current;
          ballX = BALL_START_X + (target.x - BALL_START_X) * t;
          const arc = Math.sin(t * Math.PI) * 36;
          ballY = BALL_START_Y + (target.y - BALL_START_Y) * t - arc;
          ballRadius = 14 - t * 6;

          const trailGrad = ctx.createLinearGradient(BALL_START_X, BALL_START_Y, ballX, ballY);
          trailGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
          trailGrad.addColorStop(0.7, 'rgba(251, 191, 36, 0.35)');
          trailGrad.addColorStop(1, 'rgba(255, 255, 255, 0.85)');
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = ballRadius * 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(
            BALL_START_X + (target.x - BALL_START_X) * Math.max(0, t - 0.25),
            BALL_START_Y + (target.y - BALL_START_Y) * Math.max(0, t - 0.25) - Math.sin(Math.max(0, t - 0.25) * Math.PI) * 36
          );
          ctx.lineTo(ballX, ballY);
          ctx.stroke();
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(ballX, ballY + ballRadius * 0.9, ballRadius * 0.9, ballRadius * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(ballX, ballY);
        ctx.rotate(ballSpinRef.current);

        const ballShading = ctx.createRadialGradient(-ballRadius * 0.3, -ballRadius * 0.3, 1, 0, 0, ballRadius);
        ballShading.addColorStop(0, '#FFFFFF');
        ballShading.addColorStop(0.75, '#E2E8F0');
        ballShading.addColorStop(1, '#64748B');
        ctx.fillStyle = ballShading;
        ctx.beginPath();
        ctx.arc(0, 0, ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(0, 0, ballRadius * 0.38, 0, Math.PI * 2);
        ctx.fill();

        for (let a = 0; a < 5; a++) {
          const ang = (a * Math.PI * 2) / 5;
          const px = Math.cos(ang) * (ballRadius * 0.72);
          const py = Math.sin(ang) * (ballRadius * 0.72);
          ctx.fillStyle = a % 2 === 0 ? '#D4AF37' : '#0F172A';
          ctx.beginPath();
          ctx.arc(px, py, ballRadius * 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // H. Particules
        for (const p of particlesRef.current) {
          const alpha = 1 - p.life / p.maxLife;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, alpha);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      animId = clock.requestAnimationFrame(loop);
    };

    animId = clock.requestAnimationFrame(loop);
    return () => clock.cancelAnimationFrame(animId);
  }, [isGameOver, onFinish, challengerName, opponentName, clock]);

  // Gestion des contrôles tactiles (Pointer Drag / Tap)
  const getCanvasPos = (clientX: number, clientY: number, target: HTMLCanvasElement) => {
    const rect = target.getBoundingClientRect();
    const scaleX = V_WIDTH / rect.width;
    const scaleY = V_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isKickingRef.current || isGameOver) return;

    // Si c'est au joueur de tirer
    const isPlayerTurnToShoot =
      turn === 0 || (turn === 1 && gameMode === 'local_2p');

    if (isPlayerTurnToShoot) {
      e.currentTarget.setPointerCapture(e.pointerId);
      const pos = getCanvasPos(e.clientX, e.clientY, e.currentTarget);
      isAimingRef.current = true;
      aimPosRef.current = pos;
    } else if (turn === 1 && gameMode === 'vs_ai') {
      const pos = getCanvasPos(e.clientX, e.clientY, e.currentTarget);
      let targetZone: GoalieZone = 'center';
      if (pos.x < 195) {
        targetZone = pos.y < 130 ? 'top_left' : 'bottom_left';
      } else if (pos.x > 285) {
        targetZone = pos.y < 130 ? 'top_right' : 'bottom_right';
      } else {
        targetZone = 'center';
      }
      handleGoalieDive(targetZone);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isAimingRef.current) return;
    const pos = getCanvasPos(e.clientX, e.clientY, e.currentTarget);
    aimPosRef.current = pos;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isAimingRef.current) return;
    isAimingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    const pos = getCanvasPos(e.clientX, e.clientY, e.currentTarget);
    // Tir vers la position visée !
    executeShot(pos.x, pos.y);
  };

  // Plongeon du gardien vers une des 5 zones (haut gauche, bas gauche, milieu, haut droite, bas droite)
  const handleGoalieDive = (zone: GoalieZone) => {
    if (isGameOver) return;
    setSelectedGoalieZone(zone);
    selectedGoalieZoneRef.current = zone;
    const targetPos = GOALIE_ZONES[zone];
    goaliePosRef.current.targetX = targetPos.x;
    goaliePosRef.current.targetY = targetPos.y;
    if (navigator.vibrate) navigator.vibrate(25);
  };

  const p1Goals = p1History.filter(Boolean).length;
  const p2Goals = p2History.filter(Boolean).length;

  return (
    <div className="w-full flex flex-col items-center select-none touch-none space-y-2.5 my-auto">
      {/* HUD Supérieur : Sélecteur Mode + Scoreboard Tirs au But */}
      <div className="w-full max-w-3xl flex items-center justify-between px-1">
        {/* Choix Mode : Solo IA ou 2J Local (ou bandeau des 2 joueurs en mode TV / Spectateur) */}
        {isTvMode || isSpectator ? (
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-black/60 border border-white/20 text-xs font-black">
            <span className="text-[#6FA37F]">{challengerAvatar} {challengerName}</span>
            <span className="text-amber-400 font-extrabold">VS</span>
            <span className="text-[#FF7043]">{opponentName} {opponentAvatar}</span>
          </div>
        ) : (
          <div className="flex rounded-xl bg-black/60 p-0.5 border border-white/20">
            <button
              type="button"
              onClick={() => setGameMode('vs_ai')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                gameMode === 'vs_ai'
                  ? 'bg-[#4E875F] text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              👤 VS 🤖 IA
            </button>
            <button
              type="button"
              onClick={() => setGameMode('local_2p')}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                gameMode === 'local_2p'
                  ? 'bg-[#B85D19] text-white shadow'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              👤 VS 👤 2J
            </button>
          </div>
        )}

        {/* Ronde actuelle */}
        <div className="text-[11px] font-black uppercase text-amber-300">
          RONDE {round} / {TOTAL_ROUNDS}
        </div>

        {/* Scoreboard des deux tireurs */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-black/75 border border-white/20">
          <span className="text-xs font-black text-[#6FA37F]">
            {challengerAvatar} {p1Goals}
          </span>
          <span className="text-xs font-black text-gray-400">—</span>
          <span className="text-xs font-black text-[#FF7043]">
            {p2Goals} {opponentAvatar}
          </span>
        </div>
      </div>

      {/* Pastilles des Tirs Réussis / Manqués */}
      <div className="w-full max-w-3xl flex items-center justify-between px-2 text-xs font-extrabold">
        {/* Pastilles P1 */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-black text-[#6FA37F] truncate max-w-[90px]">
            {challengerName}
          </span>
          <div className="flex gap-1">
            {Array.from({ length: Math.max(TOTAL_ROUNDS, p1History.length) }).map(
              (_, i) => (
                <span
                  key={i}
                  className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                    p1History[i] === true
                      ? 'bg-green-600 border-white text-white'
                      : p1History[i] === false
                      ? 'bg-red-600 border-white text-white'
                      : 'bg-black/50 border-gray-500 text-gray-500'
                  }`}
                >
                  {p1History[i] === true
                    ? '⚽'
                    : p1History[i] === false
                    ? '✕'
                    : ''}
                </span>
              )
            )}
          </div>
        </div>

        {/* Indicateur de rôle au centre */}
        <div className="text-[10px] font-black uppercase px-2 py-0.5 rounded-lg bg-black/60 border border-white/20 text-amber-300">
          {turn === 0 ? `👟 ${challengerName} tire` : `👟 ${opponentName} tire`}
        </div>

        {/* Pastilles P2 */}
        <div className="flex items-center gap-1.5 justify-end">
          <div className="flex gap-1">
            {Array.from({ length: Math.max(TOTAL_ROUNDS, p2History.length) }).map(
              (_, i) => (
                <span
                  key={i}
                  className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                    p2History[i] === true
                      ? 'bg-green-600 border-white text-white'
                      : p2History[i] === false
                      ? 'bg-red-600 border-white text-white'
                      : 'bg-black/50 border-gray-500 text-gray-500'
                  }`}
                >
                  {p2History[i] === true
                    ? '⚽'
                    : p2History[i] === false
                    ? '✕'
                    : ''}
                </span>
              )
            )}
          </div>
          <span className="text-[11px] font-black text-[#FF7043] truncate max-w-[90px]">
            {opponentName}
          </span>
        </div>
      </div>

      {/* Arène Canvas 16:9 / Tirs au but */}
      <div className="relative w-full max-w-3xl flex-1 min-h-0 aspect-[480/320] max-h-[72vh] rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-black">
        <canvas
          ref={canvasRef}
          width={V_WIDTH}
          height={V_HEIGHT}
          className="w-full h-full cursor-crosshair touch-none"
          onPointerDown={isTvMode || isSpectator ? undefined : handlePointerDown}
          onPointerMove={isTvMode || isSpectator ? undefined : handlePointerMove}
          onPointerUp={isTvMode || isSpectator ? undefined : handlePointerUp}
          onPointerCancel={isTvMode || isSpectator ? undefined : handlePointerUp}
        />

        {/* Bannière de notification centrale style TV */}
        {banner && (
          <div className="absolute top-2.5 inset-x-0 pointer-events-none flex items-center justify-center px-2 z-30">
            <div className={`px-5 py-2 rounded-2xl font-black text-xs md:text-sm shadow-[0_6px_24px_rgba(0,0,0,0.7)] text-center transition-all ${
              banner.includes("BUUUUT")
                ? "bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-black border-2 border-white animate-bounce"
                : banner.includes("ARRÊT")
                ? "bg-gradient-to-r from-orange-600 to-amber-600 text-white border border-amber-300"
                : banner.includes("POTEAU")
                ? "bg-gradient-to-r from-red-600 to-rose-700 text-white border border-red-300"
                : "bg-black/85 border border-white/25 text-amber-300"
            }`}
            >
              {banner}
            </div>
          </div>
        )}

        {/* Panneau de Plongeon du Gardien à 5 Zones (Haut G, Milieu, Haut D, Bas G, Bas D) */}
        {turn === 1 && !isGameOver && !isTvMode && !isSpectator && (
          <div className="absolute bottom-2 inset-x-2 md:inset-x-6 flex flex-col items-center gap-1.5 z-20 pointer-events-auto">
            <div className="text-[10px] font-black uppercase text-amber-300 drop-shadow bg-black/85 px-3 py-0.5 rounded-full border border-amber-400/30">
              🧤 Où plonge le gardien ? (ou touchez les cages)
            </div>

            <div className="w-full max-w-md flex flex-col gap-1.5">
              {/* Ligne 1 : Haut Gauche | Au Milieu | Haut Droite */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleGoalieDive('top_left')}
                  className={`py-2 px-1 rounded-xl border font-black text-xs transition-all active:scale-95 shadow cursor-pointer flex items-center justify-center gap-1 ${
                    selectedGoalieZone === 'top_left'
                      ? 'bg-amber-400 border-white text-black shadow-[0_0_12px_#f59e0b] scale-102 font-extrabold'
                      : 'bg-black/85 border-white/25 text-white hover:bg-black/95'
                  }`}
                >
                  ↖️ Haut Gauche
                </button>

                <button
                  type="button"
                  onClick={() => handleGoalieDive('center')}
                  className={`py-2 px-1 rounded-xl border font-black text-xs transition-all active:scale-95 shadow cursor-pointer flex items-center justify-center gap-1 ${
                    selectedGoalieZone === 'center'
                      ? 'bg-amber-400 border-white text-black shadow-[0_0_12px_#f59e0b] scale-102 font-extrabold'
                      : 'bg-black/85 border-white/25 text-white hover:bg-black/95'
                  }`}
                >
                  ⬆️ Au Milieu
                </button>

                <button
                  type="button"
                  onClick={() => handleGoalieDive('top_right')}
                  className={`py-2 px-1 rounded-xl border font-black text-xs transition-all active:scale-95 shadow cursor-pointer flex items-center justify-center gap-1 ${
                    selectedGoalieZone === 'top_right'
                      ? 'bg-amber-400 border-white text-black shadow-[0_0_12px_#f59e0b] scale-102 font-extrabold'
                      : 'bg-black/85 border-white/25 text-white hover:bg-black/95'
                  }`}
                >
                  ↗️ Haut Droite
                </button>
              </div>

              {/* Ligne 2 : Bas Gauche | Bas Droite */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleGoalieDive('bottom_left')}
                  className={`py-2 px-2 rounded-xl border font-black text-xs transition-all active:scale-95 shadow cursor-pointer flex items-center justify-center gap-1 ${
                    selectedGoalieZone === 'bottom_left'
                      ? 'bg-amber-400 border-white text-black shadow-[0_0_12px_#f59e0b] scale-102 font-extrabold'
                      : 'bg-black/85 border-white/25 text-white hover:bg-black/95'
                  }`}
                >
                  ↙️ Bas Gauche
                </button>

                <button
                  type="button"
                  onClick={() => handleGoalieDive('bottom_right')}
                  className={`py-2 px-2 rounded-xl border font-black text-xs transition-all active:scale-95 shadow cursor-pointer flex items-center justify-center gap-1 ${
                    selectedGoalieZone === 'bottom_right'
                      ? 'bg-amber-400 border-white text-black shadow-[0_0_12px_#f59e0b] scale-102 font-extrabold'
                      : 'bg-black/85 border-white/25 text-white hover:bg-black/95'
                  }`}
                >
                  ↘️ Bas Droite
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Guide visuel tireur */}
        {turn === 0 && !isGameOver && (
          <div className="absolute bottom-1.5 inset-x-2 pointer-events-none text-center text-[10px] font-bold text-gray-300 bg-black/40 py-0.5 rounded-md">
            🎯 Touchez ou glissez vers les cages pour choisir l'angle de tir !
          </div>
        )}
      </div>
    </div>
  );
};
