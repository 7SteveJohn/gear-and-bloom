// GEAR & BLOOM — browser UI. All rules live in logic.js; this file renders
// the greenhouse, turns clicks and keys into engine moves, and animates the
// Frost Warden's turn one plant and one strike at a time.

import {
  newGame, playCard, attack, endTurn, canPlay, canAttack, greedyPlay,
  GARDENER_CARDS, WARDEN_CARDS, START_LIFE,
} from './logic.js';
import { flowerSvg, gearSvg, keywordIcon, KEYWORD_LABEL, portraitSvg } from './art.js';
import * as sfx from './audio.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');

const DIFFICULTY = {
  sprout: { noise: 0.45, wardenLife: 18, label: 'Sprout' },
  standard: { noise: 0.12, wardenLife: 20, label: 'Standard' },
  winter: { noise: 0, wardenLife: 22, label: 'Winter' },
};

let state = null;
let difficulty = 'standard';
let selected = -1; // hand index chosen to plant
let busy = false; // AI turn or animation in flight
let stats = { planted: 0, damage: 0, strikes: 0 };
let bannerTimer = 0;

// ---------- stage scaling ----------
function fit() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fit);
fit();

// Decorative gears in the corners and behind the title.
$('decor-gears').innerHTML = [
  gearSvg({ size: 240 }).replace('<svg', '<svg style="left:-90px;top:-90px"'),
  gearSvg({ size: 170, cls: 'rev' }).replace('<svg', '<svg class="rev" style="right:-60px;top:120px"'),
  gearSvg({ size: 200 }).replace('<svg', '<svg style="right:-80px;bottom:-90px"'),
  gearSvg({ size: 130, cls: 'rev' }).replace('<svg', '<svg class="rev" style="left:60px;bottom:-55px"'),
].join('');
document.querySelector('.title-gears').innerHTML = [
  gearSvg({ size: 300 }).replace('<svg', '<svg style="left:120px;top:36px;opacity:.55"'),
  gearSvg({ size: 210 }).replace('<svg', '<svg style="right:150px;top:80px;opacity:.5"'),
  gearSvg({ size: 150 }).replace('<svg', '<svg style="left:300px;bottom:60px;opacity:.45"'),
  gearSvg({ size: 180 }).replace('<svg', '<svg style="right:300px;bottom:44px;opacity:.45"'),
].join('');

// ---------- rendering ----------

function sunPips(side) {
  let pips = '';
  for (let i = 0; i < side.sunMax; i++) {
    pips += `<span class="${i < side.sun ? '' : 'spent'}">☀</span>`;
  }
  return pips || '<span class="spent">☀</span>';
}

function plaqueHtml(who) {
  const side = state[who];
  const isFoe = who === 'warden';
  return `${portraitSvg(who, 62)}
    <div><div class="who">${isFoe ? 'Frost Warden' : 'You · Gardener'}</div>
    <div class="sub">${isFoe ? 'keeper of the winter glass' : 'keeper of the brass greenhouse'}</div></div>
    <div class="life">${Math.max(0, side.life)}<small>GLASS</small></div>`;
}

function counterHtml(who) {
  const side = state[who];
  return `<div class="sun">${sunPips(side)} <b>${side.sun}/${side.sunMax}</b></div>
    <div class="deck">Deck ${side.deck.length} · Hand ${side.hand.length}</div>`;
}

function tokenHtml(flower, who, lane) {
  const card = flower.card;
  const ready = who === 'player' && canAttack(state, 'player', lane) && !busy;
  const tag = flower.frozen > 0 ? ''
    : !flower.ready && !flower.attacked && state.active === who ? '<span class="state-tag">⚙ WINDING</span>'
    : flower.wound ? '<span class="state-tag">⚡ OVERWOUND</span>' : '';
  return `<div class="token ${who === 'warden' ? 'foe' : ''} ${ready ? 'ready' : ''} ${flower.frozen > 0 ? 'frozen' : ''} ${!flower.ready && !flower.attacked ? 'winding' : ''}"
      data-who="${who}" data-lane="${lane}" data-uid="${flower.uid}" title="${card.name} — ${card.text}">
    ${tag}
    <div class="t-name">${card.name}</div>
    <div class="t-art">${flowerSvg(card, { frost: who === 'warden', size: 92 })}</div>
    <span class="badge atk" title="Attack">⚔${flower.atk}</span>
    <span class="badge hp ${flower.hp < flower.maxHp ? 'hurt-hp' : ''}" title="Health">♥${flower.hp}</span>
  </div>`;
}

function bedHtml(who, lane) {
  const flower = state[who].board[lane];
  const targetable = who === 'player' && selected >= 0 && canPlay(state, 'player', selected, lane) && !busy;
  const label = flower ? '' : `<span class="bed-label">${who === 'player' ? 'flowerbed' : 'frost bed'} ${'QWE'[lane]}</span>`;
  return `<div class="bed ${who === 'warden' ? 'foe-bed' : ''} ${targetable ? 'targetable' : ''}"
      data-who="${who}" data-lane="${lane}">${flower ? tokenHtml(flower, who, lane) : ''}${label}</div>`;
}

function cardHtml(card, index) {
  const playable = state.active === 'player' && !busy && !state.over && card.cost <= state.player.sun;
  const n = state.player.hand.length;
  const rot = n > 1 ? (index - (n - 1) / 2) * 4.2 : 0;
  const lift = n > 1 ? Math.abs(index - (n - 1) / 2) * 5 : 0;
  const head = `background:linear-gradient(120deg, hsl(${card.hue} 62% 40%), hsl(${card.hue} 72% 54%))`;
  return `<div class="card ${playable ? 'playable' : 'unaffordable'} ${index === selected ? 'selected' : ''}"
      data-index="${index}" style="transform:rotate(${rot}deg) translateY(${lift}px)" title="${card.name} — ${card.text}">
    <span class="c-cost">${card.cost}</span>
    <div class="c-head" style="${head}"><div class="c-name">${card.name}</div>
      <div class="c-kind">${card.kind}</div></div>
    <div class="c-art">${flowerSvg(card, { size: 86 })}</div>
    ${card.kw ? `<div class="c-kw">${keywordIcon(card.kw)} ${KEYWORD_LABEL[card.kw]}</div>`
      : `<div class="c-kw" style="visibility:hidden">·</div>`}
    <div class="c-text">${card.text}</div>
    <span class="badge atk" title="Attack">⚔${card.atk}</span>
    <span class="badge hp" title="Health">♥${card.hp}</span>
  </div>`;
}

function render() {
  if (!state) return;
  $('warden-plaque').innerHTML = plaqueHtml('warden');
  $('player-plaque').innerHTML = plaqueHtml('player');
  $('warden-counter').innerHTML = counterHtml('warden');
  $('player-counter').innerHTML = counterHtml('player');

  const foeN = state.warden.hand.length;
  $('foe-hand').innerHTML = state.warden.hand.map((_, i) => {
    const rot = foeN > 1 ? (i - (foeN - 1) / 2) * 5 : 0;
    return `<div class="card-back" style="transform:rotate(${rot}deg)"></div>`;
  }).join('');

  $('foe-row').innerHTML = [0, 1, 2].map((lane) => bedHtml('warden', lane)).join('');
  $('player-row').innerHTML = [0, 1, 2].map((lane) => bedHtml('player', lane)).join('');
  $('hand').innerHTML = state.player.hand.map(cardHtml).join('');

  const endBtn = $('end-turn');
  const myTurn = state.active === 'player' && !busy && !state.over;
  endBtn.disabled = !myTurn;
  endBtn.textContent = state.over ? 'Duel over'
    : busy ? '❄ Warden’s turn…' : 'End Turn ⏭';
  const anyMove = myTurn && (
    state.player.hand.some((c) => c.cost <= state.player.sun && state.player.board.includes(null)) ||
    [0, 1, 2].some((lane) => canAttack(state, 'player', lane)));
  endBtn.classList.toggle('pulse', myTurn && !anyMove);
  $('hint').innerHTML = state.over ? 'The duel is decided.'
    : busy ? 'The Frost Warden is<br>winding her gears…'
    : selected >= 0 ? 'Now click a glowing<br>flowerbed to plant.'
    : 'Pick a card, then a flowerbed.<br>Click a glowing flower to strike.';
}

// ---------- feedback ----------

function banner(text, ms = 1900) {
  const el = $('banner');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function floaterAt(el, text, cls = '') {
  if (!el) return;
  const stageRect = stage.getBoundingClientRect();
  const rect = el.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const div = document.createElement('div');
  div.className = `floater ${cls}`;
  div.textContent = text;
  div.style.left = `${(rect.left + rect.width / 2 - stageRect.left) / scale}px`;
  div.style.top = `${(rect.top + rect.height / 2 - stageRect.top) / scale}px`;
  $('floaters').appendChild(div);
  setTimeout(() => div.remove(), 1100);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const bedEl = (who, lane) => document.querySelector(`.bed[data-who="${who}"][data-lane="${lane}"]`);
const plaqueEl = (who) => $(who === 'warden' ? 'warden-plaque' : 'player-plaque');

// ---------- moves with animation ----------

async function animatePlay(who, event) {
  sfx.playPlant();
  if (event.healed > 0) sfx.playBloom();
  if (event.froze) sfx.playFrost();
  render();
  const token = document.querySelector(`.token[data-uid="${state[who].board[event.lane]?.uid}"]`);
  if (token) token.classList.add('planted');
  if (event.healed > 0) floaterAt(plaqueEl(who), `+${event.healed} ♥`, 'heal');
  if (event.froze) floaterAt(bedEl(who === 'player' ? 'warden' : 'player', event.lane), '❄ FROZEN');
  banner(`${who === 'player' ? 'You plant' : 'Warden plants'} ${event.card.name}.`);
  await sleep(520);
}

async function animateAttack(who, lane) {
  const token = document.querySelector(`.token[data-who="${who}"][data-lane="${lane}"]`);
  if (token) token.classList.add('striking');
  const wound = state[who].board[lane]?.wound;
  sfx.playAttack(wound);
  await sleep(300);
  const event = attack(state, who, lane);
  if (!event) { render(); return null; }
  if (who === 'player') { stats.strikes += 1; if (event.face) stats.damage += event.damage; }
  render();
  const foe = who === 'player' ? 'warden' : 'player';
  if (event.face) {
    sfx.playGlass();
    plaqueEl(foe).classList.add('hurt');
    floaterAt(plaqueEl(foe), `−${event.damage} 💥`, 'face');
    banner(`${event.doubled ? 'Overwind! ' : ''}Glass cracks for ${event.damage}!`);
  } else {
    floaterAt(bedEl(foe, lane), `−${event.damage}`);
    if (event.killed) { sfx.playDeath(); floaterAt(bedEl(foe, lane), '✿ shredded'); }
    if (event.thorns > 0) floaterAt(bedEl(who, lane), `thorns −${event.thorns}`);
    banner(event.killed ? 'A flower is shredded!' : `Strike lands for ${event.damage}.`);
  }
  await sleep(560);
  render();
  return event;
}

function checkEnd() {
  if (!state.over) return false;
  busy = true;
  render();
  setTimeout(showEnd, 850);
  return true;
}

function showEnd() {
  $('banner').classList.remove('show');
  const won = state.over === 'player';
  const draw = state.over === 'draw';
  const end = $('end-screen');
  end.classList.toggle('frost', !won);
  $('end-title').textContent = draw ? 'BOTH GLASS FALLS' : won ? 'VICTORY' : 'DEFEAT';
  $('end-text').textContent = draw
    ? 'Both greenhouses shatter in the same breath. The garden keeps its secrets.'
    : won
      ? 'Sunrise pours through the Warden’s broken panes. Every gear in your greenhouse blooms at once. 🌼'
      : 'Frost flowers climb your glass until the last pane sighs and gives. The Warden keeps her winter — this time. ❄';
  $('end-stats').textContent =
    `${DIFFICULTY[difficulty].label} · ${Math.ceil(state.turn / 2)} rounds · ` +
    `${stats.planted} flowers planted · ${stats.strikes} strikes · ${stats.damage} glass damage dealt`;
  end.classList.remove('hidden');
  if (won) sfx.playVictory(); else sfx.playDefeat();
}

// ---------- turn flow ----------

async function playerPlant(handIndex, lane) {
  if (busy || state.over) return;
  const event = playCard(state, 'player', handIndex, lane);
  if (!event) { sfx.playDenied(); return; }
  selected = -1;
  stats.planted += 1;
  busy = true;
  await animatePlay('player', event);
  busy = false;
  render();
}

async function playerStrike(lane) {
  if (busy || state.over || !canAttack(state, 'player', lane)) return;
  selected = -1;
  busy = true;
  render();
  await animateAttack('player', lane);
  busy = false;
  if (!checkEnd()) render();
}

async function wardenTurn() {
  busy = true;
  selected = -1;
  render();
  banner('❄ The Frost Warden winds her gears…', 1500);
  await sleep(750);
  const rng = Math.random;
  let guard = 0;
  while (!state.over && guard++ < 8) {
    const event = greedyPlay(state, 'warden', rng, DIFFICULTY[difficulty].noise);
    if (!event) break;
    await animatePlay('warden', event);
    await sleep(240);
  }
  for (let lane = 0; lane < 3 && !state.over; lane++) {
    if (canAttack(state, 'warden', lane)) {
      await animateAttack('warden', lane);
      await sleep(200);
    }
  }
  if (checkEnd()) return;
  endTurn(state, 'warden');
  busy = false;
  sfx.playTurn();
  sfx.playDraw();
  banner(`☀ Your turn — sunlight ${state.player.sunMax}.`);
  render();
}

function startMatch(seed = Math.floor(Math.random() * 1e9)) {
  state = newGame(seed);
  state.warden.life = DIFFICULTY[difficulty].wardenLife;
  selected = -1;
  busy = false;
  stats = { planted: 0, damage: 0, strikes: 0 };
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  render();
  banner('☀ Your move, gardener. Plant something brave.', 2400);
}

// ---------- input ----------

$('hand').addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (!card || busy || state.over || state.active !== 'player') return;
  const index = Number(card.dataset.index);
  if (state.player.hand[index].cost > state.player.sun) {
    sfx.playDenied();
    banner('Not enough sunlight for that card yet. ☀');
    return;
  }
  selected = selected === index ? -1 : index;
  sfx.playDraw();
  render();
});

$('board').addEventListener('click', (e) => {
  if (busy || state.over || state.active !== 'player') return;
  const bed = e.target.closest('.bed');
  if (!bed) return;
  const lane = Number(bed.dataset.lane);
  if (bed.dataset.who === 'player') {
    if (selected >= 0 && canPlay(state, 'player', selected, lane)) playerPlant(selected, lane);
    else if (canAttack(state, 'player', lane)) playerStrike(lane);
    else if (state.player.board[lane]) {
      banner(state.player.board[lane].frozen > 0
        ? 'That flower is frozen solid this turn. ❄'
        : 'That flower is still winding up — it strikes next turn. ⚙');
    }
  } else if (canAttack(state, 'player', lane)) {
    playerStrike(lane);
  }
});

$('end-turn').addEventListener('click', () => {
  if (busy || state.over || state.active !== 'player') return;
  endTurn(state, 'player');
  sfx.playTurn();
  wardenTurn();
});

document.querySelectorAll('.difficulty button').forEach((btn) => {
  btn.addEventListener('click', () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll('.difficulty button').forEach((b) =>
      b.classList.toggle('chosen', b === btn));
    sfx.playDraw();
  });
});

$('play-btn').addEventListener('click', () => { sfx.playBloom(); startMatch(); });
$('again-btn').addEventListener('click', () => { sfx.playBloom(); startMatch(); });
$('title-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
});
$('help-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
$('help-close').addEventListener('click', () => $('help-screen').classList.add('hidden'));
$('mute-btn').addEventListener('click', toggleMute);

function toggleMute() {
  sfx.setMuted(!sfx.isMuted());
  $('mute-btn').textContent = sfx.isMuted() ? '✕' : '♪';
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'm') { toggleMute(); return; }
  if (key === 'h') { $('help-screen').classList.toggle('hidden'); return; }
  if (!$('title-screen').classList.contains('hidden')) {
    if (key === 'enter' || key === ' ') { e.preventDefault(); startMatch(); }
    return;
  }
  if (!$('end-screen').classList.contains('hidden')) {
    if (key === 'r' || key === 'enter') startMatch();
    return;
  }
  if (key === 'r') { startMatch(); return; }
  if (busy || state.over || state.active !== 'player') return;
  if (key === ' ') { e.preventDefault(); $('end-turn').click(); return; }
  const num = Number(key);
  if (num >= 1 && num <= state.player.hand.length) {
    const index = num - 1;
    if (state.player.hand[index].cost <= state.player.sun) {
      selected = selected === index ? -1 : index;
      render();
    } else sfx.playDenied();
    return;
  }
  const lane = 'qwe'.indexOf(key);
  if (lane >= 0) {
    if (selected >= 0 && canPlay(state, 'player', selected, lane)) playerPlant(selected, lane);
    else if (canAttack(state, 'player', lane)) playerStrike(lane);
  }
});

// ---------- screenshot states ----------
// ?shot=title|play|win|lose&seed=N stages a real position through the engine
// (cards planted with playCard, the final blow struck with attack) so the
// cover shots are honest renders of the game's own code.

function byId(pool, id) { return pool.find((c) => c.id === id); }

function stageMidgame(seed) {
  state = newGame(seed);
  difficulty = 'standard';
  const p = state.player;
  const w = state.warden;
  p.hand = ['poppy-piston', 'sun-cog', 'brass-orchid', 'thorn-ratchet', 'mist-nozzle']
    .map((id) => byId(GARDENER_CARDS, id));
  w.hand = ['rime-sprout', 'pale-cog', 'glass-orchid', 'hail-nozzle']
    .map((id) => byId(WARDEN_CARDS, id));
  p.sunMax = 6; p.sun = 5;
  w.sunMax = 6; w.sun = 2;
  // Plant a board worth photographing, through the real rules.
  const plant = (who, cardId, lane) => {
    const pool = who === 'player' ? GARDENER_CARDS : WARDEN_CARDS;
    state[who].hand.unshift(byId(pool, cardId));
    state.active = who;
    state[who].sun = 8;
    playCard(state, who, 0, lane);
  };
  plant('warden', 'blizzard-dynamo', 0);
  plant('warden', 'winter-hedge', 1);
  plant('warden', 'ice-tulip', 2);
  plant('player', 'dahlia-dynamo', 0);
  plant('player', 'hedge-warden', 1);
  state.active = 'player';
  p.sun = 5;
  // Mid-duel wear: the dynamos have traded blows, glass is cracked both ways.
  // The player's third bed stands empty and glowing, orchid in hand chosen.
  p.board[0].hp = 3; p.board[0].ready = true; p.board[0].wound = false;
  p.board[1].ready = true;
  w.board[0].hp = 2; w.board[0].wound = false;
  w.board[1].hp = 4;
  p.life = 17;
  w.life = 14;
  state.turn = 13; // round seven of the duel
  selected = 2; // Brass Orchid chosen, beds glow
  busy = false;
  stats = { planted: 5, damage: 6, strikes: 4 };
  $('title-screen').classList.add('hidden');
  render();
}

function stageEnd(seed, won) {
  stageMidgame(seed);
  selected = -1;
  if (won) {
    state.warden.board[0] = null; // the blizzard dynamo fell last turn
    state.player.board[0].ready = true;
    state.warden.life = 5;
    attack(state, 'player', 0); // Dahlia Dynamo cracks the last glass
  } else {
    state.active = 'warden';
    state.warden.board[2].ready = true;
    state.warden.board[2].wound = false;
    state.player.life = 5;
    attack(state, 'warden', 2); // Ice Tulip strikes through the empty bed
  }
  busy = true;
  render();
  showEnd();
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;
if (shot === 'play') stageMidgame(seed);
else if (shot === 'win') stageEnd(seed, true);
else if (shot === 'lose') stageEnd(seed, false);
else {
  // Title screen over a fresh, quiet board.
  state = newGame(seed);
  render();
}
