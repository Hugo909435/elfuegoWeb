import { createContext, useContext } from 'react';
import { PreparationClock } from './PreparationClock';

export const GameClockContext = createContext<PreparationClock | null>(null);
const nativeClock = {
  now: () => performance.now(),
  requestAnimationFrame: (callback: FrameRequestCallback) => window.requestAnimationFrame(callback),
  cancelAnimationFrame: (id: number) => window.cancelAnimationFrame(id),
  setTimeout: (callback: () => void, delay = 0) => window.setTimeout(callback, delay),
  clearTimeout: (id: number | undefined) => window.clearTimeout(id),
  setInterval: (callback: () => void, delay = 0) => window.setInterval(callback, delay),
  clearInterval: (id: number | undefined) => window.clearInterval(id),
};
export const useMiniGameClock = () => useContext(GameClockContext) ?? nativeClock;

