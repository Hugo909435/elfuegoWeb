import React, { useEffect, useState } from 'react';
import type { MiniGameType } from '../../types/game';
import { PreparationClock } from './PreparationClock';
import { GameClockContext } from './useMiniGameClock';

// These games already count down over their own playing field (after setup, if needed).
const NATIVE_COUNTDOWNS: MiniGameType[] = [
  'perfect_stop', 'memory_ritual', 'push_battle', 'tank_battle',
  'road_drift_duel', 'sprint', 'colorhunt',
];

export const MiniGameCountdown: React.FC<{
  value: number | 'GO';
  hint?: string;
}> = ({ value, hint }) => (
  <div className="absolute inset-x-0 top-3 z-40 pointer-events-none flex items-center justify-center gap-2 text-center px-3 max-w-xl mx-auto"
    role="status" aria-live="polite" aria-atomic="true" data-game-countdown={value}>
    <div className="rounded-full border-2 border-amber-300/90 bg-[#101410]/85 w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center shadow-2xl">
      <span className={`font-black tabular-nums ${value === 'GO' ? 'text-3xl text-emerald-300' : 'text-5xl text-amber-300'}`}>
        {value === 'GO' ? 'GO !' : value}
      </span>
    </div>
    <div className="max-w-sm min-w-0 rounded-xl bg-[#101410]/90 border border-white/20 px-4 py-2 shadow-lg">
      <p className="text-[10px] sm:text-xs font-black uppercase tracking-wide text-white">
        {value === 'GO' ? 'À vous de jouer !' : 'Repérez le terrain et vos commandes'}
      </p>
      {hint && value !== 'GO' && <p className="mt-1 text-xs leading-relaxed text-gray-200">{hint}</p>}
    </div>
  </div>
);

const PreparedGame: React.FC<{ children: React.ReactNode; hint: string }> = ({ children, hint }) => {
  const [clock] = useState(() => new PreparationClock());
  const [countdown, setCountdown] = useState<number | 'GO' | null>(3);
  const preparing = typeof countdown === 'number';

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setCountdown(2), 1000),
      window.setTimeout(() => setCountdown(1), 2000),
      window.setTimeout(() => { clock.start(); setCountdown('GO'); }, 3000),
      window.setTimeout(() => setCountdown(null), 3650),
    ];
    return () => { timers.forEach(window.clearTimeout); clock.clear(); };
  }, [clock]);

  useEffect(() => {
    if (!preparing) return;
    // Some canvas games listen on window instead of their DOM controls.
    const blockGameKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'Escape') return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener('keydown', blockGameKey, true);
    window.addEventListener('keyup', blockGameKey, true);
    return () => {
      window.removeEventListener('keydown', blockGameKey, true);
      window.removeEventListener('keyup', blockGameKey, true);
    };
  }, [preparing]);

  return (
    <GameClockContext.Provider value={clock}>
      <div className="relative w-full h-full min-h-0 flex flex-col items-center justify-center" data-game-preparing={preparing}>
        <div className="w-full h-full min-h-0 flex flex-col items-center justify-center" inert={preparing}>
          {children}
        </div>
        {countdown !== null && <MiniGameCountdown value={countdown} hint={hint} />}
      </div>
    </GameClockContext.Provider>
  );
};

export const MiniGameStage: React.FC<{
  type: MiniGameType;
  hint: string;
  children: React.ReactNode;
}> = ({ type, hint, children }) => NATIVE_COUNTDOWNS.includes(type)
  ? <>{children}</>
  : <PreparedGame hint={hint}>{children}</PreparedGame>;
