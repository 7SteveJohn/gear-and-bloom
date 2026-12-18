// Engine tests: every keyword, the lane rule, fatigue, and the balance band
// the design promises (greedy mirror ≈ even, half-random player ≈ 41%).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newGame, playCard, attack, endTurn, canAttack, simulate,
  GARDENER_CARDS, WARDEN_CARDS, START_LIFE,
} from '../game/src/logic.js';

const byId = (pool, id) => pool.find((c) => c.id === id);

// Put a chosen card in hand with enough sun, then plant it through the rules.
function plant(state, who, cardId, lane) {
  const pool = who === 'player' ? GARDENER_CARDS : WARDEN_CARDS;
  state[who].hand.unshift(byId(pool, cardId));
  state[who].sun = 8;
  state.active = who;
  const event = playCard(state, who, 0, lane);
  assert.ok(event, `${cardId} should plant in lane ${lane}`);
  return event;
}

test('a fresh match: 20 glass, five cards, one sunlight, player to move', () => {
  const s = newGame(42);
  assert.equal(s.player.life, START_LIFE);
  assert.equal(s.warden.life, START_LIFE);
  assert.equal(s.player.hand.length, 5);
  assert.equal(s.warden.hand.length, 5);
  assert.equal(s.player.sun, 1);
  assert.equal(s.active, 'player');
  assert.equal(s.player.deck.length, 19);
});

test('planting pays sunlight and the flower winds up for a turn', () => {
  const s = newGame(3);
  plant(s, 'player', 'sun-cog', 1);
  assert.equal(s.player.sun, 6); // 8 - cost 2
  assert.equal(canAttack(s, 'player', 1), false);
  endTurn(s, 'player');
  endTurn(s, 'warden');
  assert.equal(canAttack(s, 'player', 1), true);
  assert.equal(s.player.sunMax, 2);
});

test('a strike must chew through the flower opposite before the glass', () => {
  const s = newGame(5);
  plant(s, 'warden', 'rime-sprout', 0); // 2/1
  plant(s, 'player', 'sun-cog', 0); // 3/2
  s.player.board[0].ready = true;
  s.active = 'player';
  const event = attack(s, 'player', 0);
  assert.equal(event.face, false);
  assert.equal(event.killed, true);
  assert.equal(s.warden.life, START_LIFE);
  assert.equal(s.warden.board[0], null);
});

test('an empty opposing bed lets the strike crack glass', () => {
  const s = newGame(5);
  plant(s, 'player', 'sun-cog', 2);
  s.player.board[2].ready = true;
  s.active = 'player';
  const event = attack(s, 'player', 2);
  assert.equal(event.face, true);
  assert.equal(s.warden.life, START_LIFE - 3);
});

test('overwind doubles only the first strike', () => {
  const s = newGame(9);
  plant(s, 'player', 'poppy-piston', 0); // 4 atk, overwind
  s.active = 'player';
  s.player.board[0].ready = true;
  assert.equal(attack(s, 'player', 0).damage, 8);
  endTurn(s, 'player'); endTurn(s, 'warden');
  assert.equal(attack(s, 'player', 0).damage, 4);
});

test('thorns bite the attacker back', () => {
  const s = newGame(9);
  plant(s, 'warden', 'winter-hedge', 1); // thorns 2, 3/6
  plant(s, 'player', 'sun-cog', 1); // 3/2
  s.player.board[1].ready = true;
  s.active = 'player';
  const event = attack(s, 'player', 1);
  assert.equal(event.thorns, 2);
  assert.equal(s.player.board[1], null); // 2 hp - 2 thorns: shredded
  assert.equal(s.warden.board[1].hp, 3);
});

test('bloom mends glass on planting, capped at full', () => {
  const s = newGame(11);
  s.player.life = 15;
  const event = plant(s, 'player', 'brass-orchid', 0); // bloom 3
  assert.equal(event.healed, 3);
  assert.equal(s.player.life, 18);
  s.player.life = 19;
  const second = plant(s, 'player', 'dew-valve', 1); // bloom 2, capped
  assert.equal(second.healed, 1);
  assert.equal(s.player.life, 20);
});

test('frostbite freezes the flower opposite for its next turn', () => {
  const s = newGame(13);
  plant(s, 'warden', 'blizzard-dynamo', 2);
  const event = plant(s, 'player', 'mist-nozzle', 2);
  assert.equal(event.froze, true);
  assert.equal(s.warden.board[2].frozen, 1);
  endTurn(s, 'player'); // warden turn starts frozen
  assert.equal(canAttack(s, 'warden', 2), false);
  endTurn(s, 'warden'); endTurn(s, 'player'); // warden's following turn
  assert.equal(canAttack(s, 'warden', 2), true);
});

test('illegal moves are refused, not half-applied', () => {
  const s = newGame(17);
  s.player.hand.unshift(byId(GARDENER_CARDS, 'greenhouse-heart')); // cost 6
  s.player.sun = 3;
  assert.equal(playCard(s, 'player', 0, 0), null);
  assert.equal(s.player.board[0], null);
  assert.equal(attack(s, 'player', 0), null);
  assert.equal(endTurn(s, 'warden'), false);
});

test('lethal glass damage ends the match', () => {
  const s = newGame(19);
  plant(s, 'player', 'dahlia-dynamo', 0);
  s.player.board[0].ready = true;
  s.player.board[0].wound = false;
  s.warden.life = 6;
  s.active = 'player';
  attack(s, 'player', 0);
  assert.equal(s.over, 'player');
});

test('an empty deck fatigues for growing damage', () => {
  const s = newGame(23);
  s.player.deck = [];
  endTurn(s, 'player');
  endTurn(s, 'warden'); // player draws from nothing: fatigue 1
  assert.equal(s.player.life, START_LIFE - 1);
  endTurn(s, 'player');
  endTurn(s, 'warden'); // fatigue 2
  assert.equal(s.player.life, START_LIFE - 3);
});

test('balance: greedy mirror is near-even, half-random player is the underdog', () => {
  const N = 300;
  let mirror = 0;
  let noisy = 0;
  for (let seed = 1; seed <= N; seed++) {
    if (simulate(seed) === 'player') mirror++;
    if (simulate(seed, { playerNoise: 0.5 }) === 'player') noisy++;
  }
  const mirrorRate = mirror / N;
  const noisyRate = noisy / N;
  assert.ok(mirrorRate > 0.42 && mirrorRate < 0.6, `mirror ${mirrorRate}`);
  assert.ok(noisyRate > 0.3 && noisyRate < 0.52, `noisy ${noisyRate}`);
});
