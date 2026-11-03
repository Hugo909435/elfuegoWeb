import assert from 'node:assert/strict';
import { GameEngine, POCO_EFFECTS } from '../src/game/engine';
import { GameState, Player, PocoDelMurteEffectType } from '../src/types/game';

function createMockPlayer(id: string, name: string, position: number, fragmentIds: number[]): Player {
  return {
    id,
    name,
    avatar: 'avatar1',
    color: '#FF0000',
    role: { id: 'role1', name: 'Role 1', description: 'Desc', icon: 'icon', maxUses: 3, cooldown: 1 },
    position,
    lastDirectionPosition: null,
    hasRolledFirstDice: true,
    hasPlayedTurn: false,
    coins: 10,
    fragments: fragmentIds.length,
    fragmentIds: [...fragmentIds],
    cards: [],
    isBlocked: false,
    isBlockedFromFragments: false,
    cursedDice: false,
    blessedDice: false,
    sprintBoost: false,
    nextRollBonus: 0,
    rerollDiceActive: false,
    ritualFireUsed: false,
    roleCooldown: 0,
    turnsPlayedCount: 1,
    isHost: id === 'p1',
    isBot: false,
  };
}

function createMockState(players: Player[], effect: PocoDelMurteEffectType): GameState {
  return {
    gameId: 'test-game',
    status: 'poco_roulette',
    players,
    currentTurnPlayerId: players[0].id,
    turnCount: 1,
    destroyedPositions: [],
    traps: [],
    ritualFirePosition: null,
    activePocoRoulette: {
      triggeredByPlayerId: players[0].id,
      triggeredByPlayerName: players[0].name,
      selectedEffect: effect,
      startedAt: Date.now(),
    },
    boardStats: {
      totalTiles: 88,
      visitedTilesCount: 10,
      collectedFragmentsCount: 0,
      activeTrapsCount: 0,
    },
  };
}

console.log('--- TESTING ALL 5 POCO DEL MUERTE EFFECTS ---');

// TEST 1: apocalypse_toros (Chaque joueur perd 1 fragment au hasard)
{
  console.log('\n[TEST 1] Apocalypse des Toros');
  const p1 = createMockPlayer('p1', 'Alice', 10, [1, 2]);
  const p2 = createMockPlayer('p2', 'Bob', 20, [3]);
  const p3 = createMockPlayer('p3', 'Charlie', 30, []); // 0 fragment
  const state = createMockState([p1, p2, p3], 'apocalypse_toros');

  const nextState = GameEngine.handleResolvePocoRoulette(state);

  const resP1 = nextState.players.find(p => p.id === 'p1')!;
  const resP2 = nextState.players.find(p => p.id === 'p2')!;
  const resP3 = nextState.players.find(p => p.id === 'p3')!;

  assert.equal(resP1.fragmentIds.length, 1, 'P1 should lose 1 fragment (2 -> 1)');
  assert.equal(resP1.fragments, 1, 'P1.fragments counter should equal fragmentIds.length');
  assert.equal(resP2.fragmentIds.length, 0, 'P2 should lose 1 fragment (1 -> 0)');
  assert.equal(resP2.fragments, 0, 'P2.fragments counter should equal 0');
  assert.equal(resP3.fragmentIds.length, 0, 'P3 had 0 fragments, should remain 0');
  assert.equal(resP3.fragments, 0);
  assert.equal(nextState.status, 'playing', 'Game status should return to playing');
  assert.equal(nextState.activePocoRoulette, undefined, 'activePocoRoulette should be cleared');
  console.log('✓ apocalypse_toros verified successfully!');
}

// TEST 2: renversement_destin (Échange circulaire des positions)
{
  console.log('\n[TEST 2] Renversement du Destin');
  const p1 = createMockPlayer('p1', 'Alice', 10, []);
  const p2 = createMockPlayer('p2', 'Bob', 25, []);
  const p3 = createMockPlayer('p3', 'Charlie', 42, []);
  const state = createMockState([p1, p2, p3], 'renversement_destin');

  const nextState = GameEngine.handleResolvePocoRoulette(state);

  const resP1 = nextState.players.find(p => p.id === 'p1')!;
  const resP2 = nextState.players.find(p => p.id === 'p2')!;
  const resP3 = nextState.players.find(p => p.id === 'p3')!;

  // Circular shift: p[i].position = oldPositions[(i + 1) % len]
  assert.equal(resP1.position, 25, 'P1 should get P2 position (25)');
  assert.equal(resP2.position, 42, 'P2 should get P3 position (42)');
  assert.equal(resP3.position, 10, 'P3 should get P1 position (10)');
  assert.equal(resP1.lastDirectionPosition, null, 'lastDirectionPosition should be reset');
  console.log('✓ renversement_destin verified successfully!');
}

// TEST 3: vortex_matcho (Téléportation de tous les joueurs sur une même case valide)
{
  console.log('\n[TEST 3] Vortex du Matcho Suprême');
  const p1 = createMockPlayer('p1', 'Alice', 10, []);
  const p2 = createMockPlayer('p2', 'Bob', 20, []);
  const p3 = createMockPlayer('p3', 'Charlie', 30, []);
  const state = createMockState([p1, p2, p3], 'vortex_matcho');

  const nextState = GameEngine.handleResolvePocoRoulette(state);

  const resP1 = nextState.players.find(p => p.id === 'p1')!;
  const resP2 = nextState.players.find(p => p.id === 'p2')!;
  const resP3 = nextState.players.find(p => p.id === 'p3')!;

  assert.equal(resP1.position, resP2.position, 'P1 and P2 should be on the same tile');
  assert.equal(resP2.position, resP3.position, 'P2 and P3 should be on the same tile');
  assert.notEqual(resP1.position, 67, 'Should not teleport to Poco tile 67');
  assert.notEqual(resP1.position, 0, 'Should not teleport to Start tile 0');
  console.log(`✓ vortex_matcho verified successfully! (All teleported to tile ${resP1.position})`);
}

// TEST 4: explosion_cristal (Tous les fragments détruits sauf 1 conservé au hasard)
{
  console.log('\n[TEST 4] Explosion du Cristal El Matcho');
  const p1 = createMockPlayer('p1', 'Alice', 10, [1, 2, 3, 4]);
  const p2 = createMockPlayer('p2', 'Bob', 20, [2, 3]);
  const p3 = createMockPlayer('p3', 'Charlie', 30, [1]);
  const p4 = createMockPlayer('p4', 'David', 40, []);
  const state = createMockState([p1, p2, p3, p4], 'explosion_cristal');

  const nextState = GameEngine.handleResolvePocoRoulette(state);

  const resP1 = nextState.players.find(p => p.id === 'p1')!;
  const resP2 = nextState.players.find(p => p.id === 'p2')!;
  const resP3 = nextState.players.find(p => p.id === 'p3')!;
  const resP4 = nextState.players.find(p => p.id === 'p4')!;

  assert.equal(resP1.fragmentIds.length, 1, 'P1 with 4 fragments should only keep 1');
  assert.equal(resP1.fragments, 1);
  assert.equal(resP2.fragmentIds.length, 1, 'P2 with 2 fragments should only keep 1');
  assert.equal(resP2.fragments, 1);
  assert.equal(resP3.fragmentIds.length, 1, 'P3 with 1 fragment should keep 1');
  assert.equal(resP3.fragments, 1);
  assert.equal(resP4.fragmentIds.length, 0, 'P4 with 0 fragments should keep 0');
  assert.equal(resP4.fragments, 0);
  console.log('✓ explosion_cristal verified successfully!');
}

// TEST 5: dechainement_feu (Échange circulaire des inventaires de fragments)
{
  console.log('\n[TEST 5] Déchaînement des Esprits du Feu');
  const p1 = createMockPlayer('p1', 'Alice', 10, [1]);
  const p2 = createMockPlayer('p2', 'Bob', 20, [2, 3]);
  const p3 = createMockPlayer('p3', 'Charlie', 30, [4]);
  const state = createMockState([p1, p2, p3], 'dechainement_feu');

  const nextState = GameEngine.handleResolvePocoRoulette(state);

  const resP1 = nextState.players.find(p => p.id === 'p1')!;
  const resP2 = nextState.players.find(p => p.id === 'p2')!;
  const resP3 = nextState.players.find(p => p.id === 'p3')!;

  // P1 gets P2's fragments ([2, 3]), P2 gets P3's fragments ([4]), P3 gets P1's fragments ([1])
  assert.deepEqual(resP1.fragmentIds, [2, 3], 'P1 should receive P2 fragments');
  assert.equal(resP1.fragments, 2);
  assert.deepEqual(resP2.fragmentIds, [4], 'P2 should receive P3 fragments');
  assert.equal(resP2.fragments, 1);
  assert.deepEqual(resP3.fragmentIds, [1], 'P3 should receive P1 fragments');
  assert.equal(resP3.fragments, 1);
  console.log('✓ dechainement_feu verified successfully!');
}

console.log('\n=== ALL 5 POCO DEL MUERTE EFFECTS WORK PERFECTLY! ===\n');
