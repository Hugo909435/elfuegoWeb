/** A game can draw its first frame while its timers wait for the start signal. */
export interface ClockHost {
  now: () => number;
  requestFrame: (callback: FrameRequestCallback) => number;
  cancelFrame: (id: number) => void;
  setTimer: (callback: () => void, delay: number) => number;
  clearTimer: (id: number) => void;
}

const browserHost: ClockHost = {
  now: () => performance.now(),
  requestFrame: (callback) => window.requestAnimationFrame(callback),
  cancelFrame: (id) => window.cancelAnimationFrame(id),
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: (id) => window.clearTimeout(id),
};

type GameTimer = { callback: () => void; delay: number; repeat: boolean; nativeId?: number };

export class PreparationClock {
  private startedAt: number | null = null;
  private nextId = 1;
  private firstFrameDrawn = false;
  private frameId: number | null = null;
  private frames = new Map<number, FrameRequestCallback>();
  private timers = new Map<number, GameTimer>();

  private host: ClockHost;

  constructor(host: ClockHost = browserHost) { this.host = host; }

  now = () => this.startedAt === null ? 0 : this.host.now() - this.startedAt;

  start = () => {
    if (this.startedAt !== null) return;
    this.startedAt = this.host.now();
    this.timers.forEach((timer, id) => this.armTimer(id, timer));
    this.scheduleFrame();
  };

  requestAnimationFrame = (callback: FrameRequestCallback) => {
    const id = this.nextId++;
    this.frames.set(id, callback);
    this.scheduleFrame();
    return id;
  };

  cancelAnimationFrame = (id: number) => { this.frames.delete(id); };

  private scheduleFrame() {
    if (this.frameId !== null || this.frames.size === 0) return;
    if (this.startedAt === null && this.firstFrameDrawn) return;
    this.frameId = this.host.requestFrame(() => {
      this.frameId = null;
      this.firstFrameDrawn = true;
      const callbacks = [...this.frames.entries()];
      for (const [id, callback] of callbacks) {
        if (!this.frames.delete(id)) continue;
        callback(this.now());
      }
    });
  }

  private addTimer(callback: () => void, delay: number, repeat: boolean) {
    const id = this.nextId++;
    const timer = { callback, delay: Math.max(0, delay), repeat };
    this.timers.set(id, timer);
    if (this.startedAt !== null) this.armTimer(id, timer);
    return id;
  }

  private armTimer(id: number, timer: GameTimer) {
    timer.nativeId = this.host.setTimer(() => {
      if (!this.timers.has(id)) return;
      if (!timer.repeat) this.timers.delete(id);
      timer.callback();
      if (timer.repeat && this.timers.has(id)) this.armTimer(id, timer);
    }, timer.delay);
  }

  setTimeout = (callback: () => void, delay = 0) => this.addTimer(callback, delay, false);
  setInterval = (callback: () => void, delay = 0) => this.addTimer(callback, delay, true);
  clearTimeout = (id: number | undefined) => {
    if (id === undefined) return;
    const timer = this.timers.get(id);
    if (timer?.nativeId !== undefined) this.host.clearTimer(timer.nativeId);
    this.timers.delete(id);
  };
  clearInterval = this.clearTimeout;

  clear = () => {
    if (this.frameId !== null) this.host.cancelFrame(this.frameId);
    this.frameId = null;
    this.frames.clear();
    this.timers.forEach((_, id) => this.clearTimeout(id));
    this.firstFrameDrawn = false;
  };
}
