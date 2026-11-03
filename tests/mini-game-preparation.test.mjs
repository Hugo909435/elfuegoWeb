import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { PreparationClock } from '../src/components/minigames/PreparationClock.ts';
import { MINI_GAME_GUIDES } from '../src/game/miniGameGuides.ts';

function fakeBrowser() {
  let now = 5000;
  let nextId = 1;
  const frames = new Map();
  const timers = new Map();
  const host = {
    now: () => now,
    requestFrame: (callback) => { const id = nextId++; frames.set(id, callback); return id; },
    cancelFrame: (id) => frames.delete(id),
    setTimer: (callback, delay) => { const id = nextId++; timers.set(id, { at: now + delay, callback }); return id; },
    clearTimer: (id) => timers.delete(id),
  };
  return {
    clock: new PreparationClock(host),
    frame() {
      const pending = [...frames.values()];
      frames.clear();
      pending.forEach((callback) => callback(now));
    },
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const next = [...timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        const [id, timer] = next;
        now = timer.at;
        timers.delete(id);
        timer.callback();
      }
      now = end;
    },
    pending: () => frames.size + timers.size,
  };
}

test('the actual field draws once, then animation and game time wait for GO', () => {
  const browser = fakeBrowser();
  const seen = [];
  const loop = (time) => { seen.push(time); browser.clock.requestAnimationFrame(loop); };
  browser.clock.requestAnimationFrame(loop);
  browser.frame();
  browser.advance(3000);
  browser.frame();
  assert.deepEqual(seen, [0]);
  assert.equal(browser.clock.now(), 0);
  browser.clock.start();
  browser.advance(16);
  browser.frame();
  assert.deepEqual(seen, [0, 16]);
});

test('a 10-second game keeps its full time after a 3-second preparation', () => {
  const browser = fakeBrowser();
  let timeLeft = 10;
  const interval = browser.clock.setInterval(() => { timeLeft--; }, 1000);
  browser.advance(3000);
  assert.equal(timeLeft, 10);
  browser.clock.start();
  browser.advance(999);
  assert.equal(timeLeft, 10);
  browser.advance(1);
  assert.equal(timeLeft, 9);
  browser.advance(9000);
  assert.equal(timeLeft, 0);
  browser.clock.clearInterval(interval);
  browser.advance(3000);
  assert.equal(timeLeft, 0);
});

test('delayed actions and cancelled actions do not run before or after teardown', () => {
  const browser = fakeBrowser();
  const actions = [];
  const cancelled = browser.clock.setTimeout(() => actions.push('cancelled'), 20);
  browser.clock.clearTimeout(cancelled);
  browser.clock.setTimeout(() => actions.push('shot'), 500);
  browser.advance(6000);
  assert.deepEqual(actions, []);
  browser.clock.start();
  browser.clock.start();
  browser.advance(500);
  assert.deepEqual(actions, ['shot']);
  browser.clock.setTimeout(() => actions.push('late'), 20);
  browser.clock.requestAnimationFrame(() => actions.push('frame'));
  browser.clock.clear();
  browser.advance(100);
  browser.frame();
  assert.deepEqual(actions, ['shot']);
  assert.equal(browser.pending(), 0);
});

test('effect cleanup can be followed by a fresh preview without a stale callback', () => {
  const browser = fakeBrowser();
  const frames = [];
  browser.clock.requestAnimationFrame(() => frames.push('old'));
  browser.clock.clear();
  browser.clock.requestAnimationFrame(() => frames.push('current'));
  browser.frame();
  assert.deepEqual(frames, ['current']);
});

test('every playable mini-game has a goal, three actions, example and preparation hint', () => {
  const types = readFileSync(new URL('../src/types/game.ts', import.meta.url), 'utf8')
    .split('export type MiniGameType =')[1].split(';')[0];
  const gameTypes = [...types.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(Object.keys(MINI_GAME_GUIDES).sort(), gameTypes.sort());
  for (const guide of Object.values(MINI_GAME_GUIDES)) {
    assert.equal(guide.steps.length, 3);
    for (const text of [guide.goal, guide.duration, guide.example, guide.warning, guide.preparation, ...guide.steps]) {
      assert.ok(text.length > 5);
    }
  }
});
