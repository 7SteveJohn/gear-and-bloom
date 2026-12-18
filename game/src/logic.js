// GEAR & BLOOM — pure game engine. No DOM, no timers: the browser UI and the
// Node balance simulator both drive this same code, so a rule tested in Node
// is the rule the player meets.
//
// The duel: a clockwork gardener defends a brass greenhouse against the Frost
// Warden. Three flowerbed lanes face each other. A mechanical flower planted
// in a lane strikes across it: it must chew through the flower opposite, and
// only an empty opposing bed lets it crack the greenhouse glass behind.
// First greenhouse to fall to 0 life loses.
//
// Keywords (four, always icon + word on the card):
//   thorns    — an attacker that hits this flower takes thorns damage back
//   bloom     — planting this flower mends your greenhouse
//   overwind  — its first attack strikes for double
//   frostbite — planting it freezes the flower opposite for a turn

export const LANES = 3;
export const START_LIFE = 20;
export const MAX_SUN = 8;
export const START_HAND = 5;
export const MAX_HAND = 8;

// Card pools. `art` picks the flower drawing (petal count / hue family) in
// art.js; `kind` is the family word printed under the name.
export const GARDENER_CARDS = [
  { id: 'sprocket-sprout', name: 'Sprocket Sprout', kind: 'Seedling', cost: 1, atk: 2, hp: 1, kw: null, hue: 96, petals: 5, text: 'Small gear, big spring.' },
  { id: 'dew-valve', name: 'Dew Valve', kind: 'Irrigator', cost: 1, atk: 1, hp: 3, kw: 'bloom', hue: 190, petals: 6, text: 'Bloom: mend 2 glass.' },
  { id: 'thorn-ratchet', name: 'Thorn Ratchet', kind: 'Bramble', cost: 2, atk: 2, hp: 3, kw: 'thorns', hue: 330, petals: 7, text: 'Thorns 1: attackers bleed.' },
  { id: 'sun-cog', name: 'Sun Cog', kind: 'Marigold Engine', cost: 2, atk: 3, hp: 2, kw: null, hue: 42, petals: 9, text: 'It ticks toward noon.' },
  { id: 'mist-nozzle', name: 'Mist Nozzle', kind: 'Irrigator', cost: 3, atk: 2, hp: 4, kw: 'frostbite', hue: 205, petals: 6, text: 'Frostbite: freeze opposite.' },
  { id: 'poppy-piston', name: 'Poppy Piston', kind: 'Poppy Engine', cost: 3, atk: 4, hp: 3, kw: 'overwind', hue: 8, petals: 5, text: 'Overwind: first hit ×2.' },
  { id: 'brass-orchid', name: 'Brass Orchid', kind: 'Orchid Engine', cost: 4, atk: 4, hp: 5, kw: 'bloom', hue: 280, petals: 6, text: 'Bloom: mend 3 glass.' },
  { id: 'hedge-warden', name: 'Hedge Warden', kind: 'Bramble', cost: 4, atk: 3, hp: 6, kw: 'thorns', hue: 130, petals: 8, text: 'Thorns 2: attackers bleed.' },
  { id: 'dahlia-dynamo', name: 'Dahlia Dynamo', kind: 'Dahlia Engine', cost: 5, atk: 6, hp: 5, kw: 'overwind', hue: 318, petals: 11, text: 'Overwind: first hit ×2.' },
  { id: 'greenhouse-heart', name: 'Greenhouse Heart', kind: 'Elder Bloom', cost: 6, atk: 7, hp: 8, kw: 'bloom', hue: 24, petals: 12, text: 'Bloom: mend 4 glass.' },
  { id: 'fern-flywheel', name: 'Fern Flywheel', kind: 'Fern Engine', cost: 3, atk: 3, hp: 4, kw: null, hue: 150, petals: 7, text: 'Spun up and steady.' },
  { id: 'tulip-turbine', name: 'Tulip Turbine', kind: 'Tulip Engine', cost: 5, atk: 5, hp: 6, kw: 'thorns', hue: 350, petals: 6, text: 'Thorns 1: attackers bleed.' },
];

export const WARDEN_CARDS = [
  { id: 'rime-sprout', name: 'Rime Sprout', kind: 'Frost Seedling', cost: 1, atk: 2, hp: 1, kw: null, hue: 205, petals: 5, text: 'Cold takes root.' },
  { id: 'sleet-valve', name: 'Sleet Valve', kind: 'Frost Irrigator', cost: 1, atk: 1, hp: 3, kw: 'bloom', hue: 215, petals: 6, text: 'Bloom: mend 2 glass.' },
  { id: 'icicle-ratchet', name: 'Icicle Ratchet', kind: 'Frost Bramble', cost: 2, atk: 2, hp: 3, kw: 'thorns', hue: 195, petals: 7, text: 'Thorns 1: attackers bleed.' },
  { id: 'pale-cog', name: 'Pale Cog', kind: 'Winter Engine', cost: 2, atk: 3, hp: 2, kw: null, hue: 230, petals: 9, text: 'It ticks toward midnight.' },
  { id: 'hail-nozzle', name: 'Hail Nozzle', kind: 'Frost Irrigator', cost: 3, atk: 2, hp: 4, kw: 'frostbite', hue: 200, petals: 6, text: 'Frostbite: freeze opposite.' },
  { id: 'frost-piston', name: 'Frost Piston', kind: 'Winter Poppy', cost: 3, atk: 4, hp: 3, kw: 'overwind', hue: 250, petals: 5, text: 'Overwind: first hit ×2.' },
  { id: 'glass-orchid', name: 'Glass Orchid', kind: 'Frost Orchid', cost: 4, atk: 4, hp: 5, kw: 'bloom', hue: 265, petals: 6, text: 'Bloom: mend 3 glass.' },
  { id: 'winter-hedge', name: 'Winter Hedge', kind: 'Frost Bramble', cost: 4, atk: 3, hp: 6, kw: 'thorns', hue: 175, petals: 8, text: 'Thorns 2: attackers bleed.' },
  { id: 'blizzard-dynamo', name: 'Blizzard Dynamo', kind: 'Storm Engine', cost: 5, atk: 6, hp: 5, kw: 'overwind', hue: 220, petals: 11, text: 'Overwind: first hit ×2.' },
  { id: 'warden-heart', name: 'Warden Heart', kind: 'Elder Frost', cost: 6, atk: 7, hp: 8, kw: 'bloom', hue: 240, petals: 12, text: 'Bloom: mend 4 glass.' },
  { id: 'snow-fern', name: 'Snow Fern', kind: 'Frost Fern', cost: 3, atk: 3, hp: 4, kw: null, hue: 185, petals: 7, text: 'Still, and waiting.' },
  { id: 'ice-tulip', name: 'Ice Tulip', kind: 'Frost Tulip', cost: 5, atk: 5, hp: 6, kw: 'thorns', hue: 210, petals: 6, text: 'Thorns 1: attackers bleed.' },
];

const BLOOM_HEAL = { 1: 2, 4: 3, 6: 4 };
const THORNS_DMG = { 2: 1, 4: 2, 5: 1 };

export function keywordValue(card) {
  if (card.kw === 'bloom') return BLOOM_HEAL[card.cost] ?? 2;
  if (card.kw === 'thorns') return THORNS_DMG[card.cost] ?? 1;
  return 0;
}

// Deterministic RNG (mulberry32) so seeds reproduce a match exactly — the
// screenshot states and the balance sims both rely on that.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDeck(pool, rng) {
  // Two copies of each of the 12 designs = 24 cards, shuffled.
  const deck = [];
  for (const card of pool) deck.push(card, card);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let uidCounter = 1;

function makeSide(pool, rng) {
  const deck = buildDeck(pool, rng);
  return {
    life: START_LIFE,
    sun: 0,
    sunMax: 0,
    deck,
    hand: deck.splice(0, START_HAND),
    board: [null, null, null],
    fatigue: 0,
  };
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    turn: 0, // counts half-turns; even = gardener to move after startTurn
    active: 'player',
    over: null, // 'player' | 'warden' | 'draw'
    player: makeSide(GARDENER_CARDS, rng),
    warden: makeSide(WARDEN_CARDS, rng),
    log: [],
  };
  startTurn(state, 'player');
  return state;
}

export function other(who) { return who === 'player' ? 'warden' : 'player'; }

function draw(state, who) {
  const side = state[who];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.life -= side.fatigue;
    state.log.push({ type: 'fatigue', who, amount: side.fatigue });
    checkOver(state);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length < MAX_HAND) side.hand.push(card);
  return card;
}

export function startTurn(state, who) {
  state.active = who;
  state.turn += 1;
  const side = state[who];
  side.sunMax = Math.min(MAX_SUN, side.sunMax + 1);
  side.sun = side.sunMax;
  for (const flower of side.board) {
    if (!flower) continue;
    flower.ready = flower.frozen > 0 ? false : true;
    if (flower.frozen > 0) flower.frozen -= 1;
    flower.attacked = false;
  }
  // The very first turn of the match does not draw: both hands start at five.
  if (state.turn > 1) draw(state, who);
  state.log.push({ type: 'turn', who, sunMax: side.sunMax });
}

export function canPlay(state, who, handIndex, lane) {
  const side = state[who];
  const card = side.hand[handIndex];
  return Boolean(
    !state.over && state.active === who && card &&
    lane >= 0 && lane < LANES && !side.board[lane] && side.sun >= card.cost,
  );
}

// Plant a card. Returns an event describing what happened, or null if illegal.
export function playCard(state, who, handIndex, lane) {
  if (!canPlay(state, who, handIndex, lane)) return null;
  const side = state[who];
  const foe = state[other(who)];
  const [card] = side.hand.splice(handIndex, 1);
  side.sun -= card.cost;
  const flower = {
    uid: uidCounter++, card, atk: card.atk, hp: card.hp, maxHp: card.hp,
    ready: false, attacked: false, frozen: 0, wound: card.kw === 'overwind',
  };
  side.board[lane] = flower;
  const event = { type: 'play', who, lane, card, healed: 0, froze: false };
  if (card.kw === 'bloom') {
    const heal = Math.min(keywordValue(card), START_LIFE - side.life);
    side.life += heal;
    event.healed = heal;
  }
  if (card.kw === 'frostbite' && foe.board[lane]) {
    foe.board[lane].frozen = 1;
    foe.board[lane].ready = false;
    event.froze = true;
  }
  state.log.push(event);
  return event;
}

export function canAttack(state, who, lane) {
  const flower = state[who].board[lane];
  return Boolean(!state.over && state.active === who && flower && flower.ready && !flower.attacked);
}

// Strike across a lane. Hits the opposing flower if one stands there,
// otherwise the greenhouse glass. Thorns bite back; overwind doubles once.
export function attack(state, who, lane) {
  if (!canAttack(state, who, lane)) return null;
  const side = state[who];
  const foe = state[other(who)];
  const flower = side.board[lane];
  flower.attacked = true;
  flower.ready = false;
  const doubled = flower.wound;
  flower.wound = false;
  const damage = flower.atk * (doubled ? 2 : 1);
  const target = foe.board[lane];
  const event = { type: 'attack', who, lane, damage, doubled, killed: false, thorns: 0, face: !target };
  if (target) {
    target.hp -= damage;
    if (target.card.kw === 'thorns') {
      event.thorns = keywordValue(target.card);
      flower.hp -= event.thorns;
    }
    if (target.hp <= 0) { foe.board[lane] = null; event.killed = true; }
  } else {
    foe.life -= damage;
  }
  if (flower.hp <= 0) side.board[lane] = null;
  state.log.push(event);
  checkOver(state);
  return event;
}

function checkOver(state) {
  if (state.over) return;
  const p = state.player.life <= 0;
  const w = state.warden.life <= 0;
  if (p && w) state.over = 'draw';
  else if (w) state.over = 'player';
  else if (p) state.over = 'warden';
}

export function endTurn(state, who) {
  if (state.over || state.active !== who) return false;
  startTurn(state, other(who));
  return true;
}

// ---- Opponent / simulator policies -------------------------------------
// One greedy brain serves the Frost Warden in the browser and both seats in
// the balance simulator. It is deliberately readable, not optimal: plant the
// most expensive affordable card into the lane where it helps most, then
// strike with everything ready. A human who plans trades beats it; a human
// who only races the glass loses to it. `noise` (0..1) makes it sometimes
// pick a random legal move instead — the simulator uses that to model a
// weaker player.

function laneScore(state, who, card, lane) {
  const foe = state[other(who)].board[lane];
  const mine = state[who].board[lane];
  if (mine) return -Infinity;
  let score = card.atk * 2 + card.hp;
  if (!foe) score += 6; // open lane: next turn this cracks glass
  else if (card.atk >= foe.hp) score += 5; // trades up into a kill
  if (card.kw === 'frostbite' && foe && foe.atk >= 3) score += 4;
  if (card.kw === 'bloom' && state[who].life <= 12) score += 3;
  if (card.kw === 'thorns' && foe) score += 2;
  return score;
}

export function greedyPlay(state, who, rng = Math.random, noise = 0) {
  const side = state[who];
  const options = [];
  side.hand.forEach((card, handIndex) => {
    if (card.cost > side.sun) return;
    for (let lane = 0; lane < LANES; lane++) {
      if (!side.board[lane]) options.push({ handIndex, lane, score: laneScore(state, who, card, lane) + card.cost * 1.5 });
    }
  });
  if (options.length === 0) return null;
  options.sort((a, b) => b.score - a.score);
  const pick = rng() < noise
    ? options[Math.floor(rng() * options.length)]
    : options[0];
  return playCard(state, who, pick.handIndex, pick.lane);
}

export function greedyAttacks(state, who) {
  const events = [];
  for (let lane = 0; lane < LANES; lane++) {
    const event = attack(state, who, lane);
    if (event) events.push(event);
    if (state.over) break;
  }
  return events;
}

// Play a whole turn for `who` with the greedy brain. Used by the simulator;
// the browser animates the same steps one at a time instead.
export function takeGreedyTurn(state, who, rng = Math.random, noise = 0) {
  let guard = 0;
  while (!state.over && greedyPlay(state, who, rng, noise) && guard++ < 10) { /* plant */ }
  greedyAttacks(state, who);
  if (!state.over) endTurn(state, who);
}

// Full match between two greedy brains. Returns 'player' | 'warden' | 'draw'.
export function simulate(seed, { playerNoise = 0, wardenNoise = 0 } = {}) {
  const state = newGame(seed);
  const rng = makeRng(seed * 7919 + 13);
  let guard = 0;
  while (!state.over && guard++ < 200) {
    const who = state.active;
    takeGreedyTurn(state, who, rng, who === 'player' ? playerNoise : wardenNoise);
  }
  return state.over ?? 'draw';
}
