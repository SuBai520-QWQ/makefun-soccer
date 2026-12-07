export const WIDTH = 1280;
export const HEIGHT = 800;
export const FIELD = { left: 92, right: 1188, top: 146, bottom: 684, middle: 415, goalHalf: 94 };
export const MATCH_SECONDS = 150;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const distance = (first, second) => Math.hypot(first.x - second.x, first.y - second.y);

function makePlayer(team, number, x, y, keeper = false) {
  return { team, number, x, y, vx: 0, vy: 0, keeper, facing: team === 'blue' ? 1 : -1, kickCooldown: 0, stamina: 1 };
}

function roster(team) {
  const sign = team === 'blue' ? 1 : -1;
  const keeperX = team === 'blue' ? 126 : 1154;
  const baseX = team === 'blue' ? 365 : 915;
  return [
    makePlayer(team, 1, keeperX, FIELD.middle, true),
    makePlayer(team, 4, baseX, FIELD.middle - 112),
    makePlayer(team, 7, baseX + sign * 105, FIELD.middle - 27),
    makePlayer(team, 9, baseX + sign * 175, FIELD.middle + 80),
    makePlayer(team, 11, baseX - sign * 45, FIELD.middle + 150),
  ];
}

function setBallOn(state, player) {
  state.owner = player;
  state.ball.x = player.x + player.facing * 18;
  state.ball.y = player.y + 4;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.drag = 0.38;
  state.ball.kind = 'pass';
}

function setKickoff(state, team = 'blue') {
  state.phase = 'play';
  state.phaseTimer = 0;
  state.owner = null;
  state.ball.x = 640;
  state.ball.y = FIELD.middle;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  const taker = state.teams[team][2];
  taker.x = 620;
  taker.y = FIELD.middle;
  setBallOn(state, taker);
  state.active = team === 'blue' ? taker : state.teams.blue[2];
}

function freshState() {
  const state = {
    screen: 'title', phase: 'kickoff', phaseTimer: 0, matchTime: MATCH_SECONDS, score: { blue: 0, red: 0 },
    teams: { blue: roster('blue'), red: roster('red') },
    ball: { x: 640, y: FIELD.middle, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, drag: 0.38, kind: 'pass' },
    owner: null, active: null, elapsed: 0, crowd: 0, flash: 0, message: '', messageTimer: 0,
    mouse: { x: 1010, y: FIELD.middle }, keys: new Set(), pressed: new Set(), soundOn: true,
    stats: { shots: 0, passes: 0, tackles: 0 }, lastTouch: 'blue', events: [],
  };
  setKickoff(state);
  state.phase = 'kickoff';
  state.phaseTimer = 1.2;
  state.screen = 'title';
  return state;
}

function attackDirection(team) {
  return team === 'blue' ? 1 : -1;
}

function chooseActive(state) {
  const candidates = state.teams.blue.filter((player) => !player.keeper);
  return candidates.reduce((best, player) => distance(player, state.ball) < distance(best, state.ball) ? player : best, candidates[0]);
}

function moveToward(player, x, y, speed, dt) {
  const dx = x - player.x;
  const dy = y - player.y;
  const length = Math.hypot(dx, dy) || 1;
  const desiredX = dx / length * speed;
  const desiredY = dy / length * speed;
  const blend = Math.min(1, dt * 5.5);
  player.vx += (desiredX - player.vx) * blend;
  player.vy += (desiredY - player.vy) * blend;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (Math.abs(player.vx) > 4) player.facing = Math.sign(player.vx);
  player.x = clamp(player.x, FIELD.left + 20, FIELD.right - 20);
  player.y = clamp(player.y, FIELD.top + 18, FIELD.bottom - 18);
}

function say(state, text, seconds = 1.5) {
  state.message = text;
  state.messageTimer = seconds;
}

function kick(state, dx, dy, power, kind) {
  if (!state.owner) return false;
  const kicker = state.owner;
  const length = Math.hypot(dx, dy) || 1;
  state.owner = null;
  state.ball.x = kicker.x + dx / length * 22;
  state.ball.y = kicker.y + dy / length * 22;
  state.ball.vx = dx / length * power;
  state.ball.vy = dy / length * power;
  state.ball.vz = kind === 'shot' ? 245 : 68;
  state.ball.z = 0;
  state.ball.drag = kind === 'shot' ? 0.58 : 0.38;
  state.ball.kind = kind;
  state.ball.spin = (Math.random() - 0.5) * 2;
  state.lastTouch = kicker.team;
  kicker.kickCooldown = 0.28;
  kicker.stamina = Math.max(0.2, kicker.stamina - 0.035);
  if (kind === 'shot') {
    state.stats.shots += 1;
    state.events.push({ type: 'shot' });
    say(state, 'HAVE A GO!', 0.9);
  } else {
    state.stats.passes += 1;
    state.events.push({ type: 'pass' });
  }
  return true;
}

function shoot(state) {
  const player = state.owner;
  if (!player || player.team !== 'blue') return;
  const targetY = clamp(state.mouse.y, FIELD.middle - FIELD.goalHalf + 14, FIELD.middle + FIELD.goalHalf - 14);
  const dx = FIELD.right + 18 - player.x;
  const dy = targetY - player.y;
  const power = 720 + (1 - player.stamina) * 35;
  kick(state, dx, dy, power, 'shot');
}

function pass(state) {
  const player = state.owner;
  if (!player || player.team !== 'blue') return;
  const mates = state.teams.blue.filter((candidate) => candidate !== player && !candidate.keeper);
  let target = mates[0];
  let best = Infinity;
  for (const mate of mates) {
    const score = Math.hypot(mate.x - state.mouse.x, mate.y - state.mouse.y) + (mate.x - player.x) * -0.08;
    if (score < best) { best = score; target = mate; }
  }
  const dx = target.x - player.x + target.vx * 0.25;
  const dy = target.y - player.y + target.vy * 0.25;
  kick(state, dx, dy, 385, 'pass');
}

function opponentAction(state, player, dt) {
  player.kickCooldown = Math.max(0, player.kickCooldown - dt);
  if (player.keeper) {
    const defendingX = player.team === 'blue' ? FIELD.left + 28 : FIELD.right - 28;
    const interceptY = state.owner && state.owner.team !== player.team ? state.owner.y : state.ball.y;
    moveToward(player, defendingX, clamp(interceptY, FIELD.middle - 70, FIELD.middle + 70), 145, dt);
    const goalSide = player.team === 'blue' ? state.ball.x < FIELD.left + 100 : state.ball.x > FIELD.right - 100;
    const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);
    if (!state.owner && distance(player, state.ball) < 35 && goalSide && ballSpeed < 260) setBallOn(state, player);
    return;
  }
  if (state.owner === player) {
    const goalX = player.team === 'blue' ? FIELD.right + 60 : FIELD.left - 60;
    const goalGap = Math.abs(goalX - player.x);
    const inLane = Math.abs(player.y - FIELD.middle) < 165;
    if (goalGap < 335 && inLane && player.kickCooldown === 0) {
      kick(state, goalX - player.x, FIELD.middle + (Math.random() - 0.5) * 105 - player.y, 520, 'shot');
    } else if (player.team === 'red' && player.kickCooldown === 0 && Math.random() < dt * 0.8) {
      kick(state, goalX - player.x, FIELD.middle - player.y, 360, 'pass');
    } else {
      moveToward(player, goalX - attackDirection(player.team) * 95, FIELD.middle + Math.sin(state.elapsed * 1.4 + player.number) * 70, 110, dt);
    }
    return;
  }
  let targetX;
  let targetY;
  if (state.owner && state.owner.team !== player.team) {
    targetX = state.owner.x;
    targetY = state.owner.y;
  } else {
    const home = player.team === 'blue' ? 410 : 870;
    const slot = player.number * 41;
    targetX = home + (player.team === 'blue' ? 1 : -1) * clamp((state.ball.x - FIELD.middle) * 0.28, -120, 120);
    targetY = FIELD.middle + Math.sin(state.elapsed * 0.75 + slot) * 82 + (player.number % 2 ? -35 : 35);
  }
  moveToward(player, targetX, targetY, state.owner?.team !== player.team ? 182 : 132, dt);
  if (!state.owner && distance(player, state.ball) < 28 && Math.abs(state.ball.vx) < 210) setBallOn(state, player);
}

function userMovement(state, dt) {
  if (!state.active) state.active = chooseActive(state);
  const player = state.active;
  const horizontal = Number(state.keys.has('ArrowRight') || state.keys.has('KeyD')) - Number(state.keys.has('ArrowLeft') || state.keys.has('KeyA'));
  const vertical = Number(state.keys.has('ArrowDown') || state.keys.has('KeyS')) - Number(state.keys.has('ArrowUp') || state.keys.has('KeyW'));
  const magnitude = Math.hypot(horizontal, vertical);
  if (magnitude) {
    const pace = state.keys.has('ShiftLeft') || state.keys.has('ShiftRight') ? 265 : 212;
    player.vx += (horizontal / magnitude * pace - player.vx) * Math.min(1, dt * 9);
    player.vy += (vertical / magnitude * pace - player.vy) * Math.min(1, dt * 9);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.facing = horizontal ? Math.sign(horizontal) : player.facing;
    player.stamina = Math.max(0.25, player.stamina - dt * (state.keys.has('ShiftLeft') ? 0.1 : 0.018));
  } else {
    player.vx *= Math.pow(0.035, dt);
    player.vy *= Math.pow(0.035, dt);
    player.stamina = Math.min(1, player.stamina + dt * 0.045);
  }
  player.x = clamp(player.x, FIELD.left + 20, FIELD.right - 20);
  player.y = clamp(player.y, FIELD.top + 18, FIELD.bottom - 18);
}

function scoreGoal(state, side) {
  const scoringTeam = side === 'right' ? 'blue' : 'red';
  state.score[scoringTeam] += 1;
  state.lastScoringTeam = scoringTeam;
  state.phase = 'goal';
  state.phaseTimer = 2.8;
  state.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.x = side === 'right' ? FIELD.right + 15 : FIELD.left - 15;
  state.ball.y = FIELD.middle;
  state.flash = 1;
  state.events.push({ type: 'goal', team: scoringTeam });
  say(state, scoringTeam === 'blue' ? 'GOAL!  SUNDAY LEAGUE!' : 'THE REDS HIT BACK!', 2.5);
}

function updateBall(state, dt) {
  const ball = state.ball;
  if (state.owner) {
    const player = state.owner;
    const speed = Math.hypot(player.vx, player.vy);
    const direction = speed > 7 ? Math.atan2(player.vy, player.vx) : (player.facing > 0 ? 0 : Math.PI);
    ball.x = player.x + Math.cos(direction) * 19;
    ball.y = player.y + Math.sin(direction) * 16 + 2;
    ball.z = 0;
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.vz -= 560 * dt;
  if (ball.z < 0) { ball.z = 0; ball.vz *= -0.25; }
  const drag = Math.pow(ball.drag, dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (Math.abs(ball.vx) < 7) ball.vx = 0;
  if (Math.abs(ball.vy) < 7) ball.vy = 0;
  if (ball.x > FIELD.right && Math.abs(ball.y - FIELD.middle) < FIELD.goalHalf) { scoreGoal(state, 'right'); return; }
  if (ball.x < FIELD.left && Math.abs(ball.y - FIELD.middle) < FIELD.goalHalf) { scoreGoal(state, 'left'); return; }
  if (ball.x < FIELD.left - 8 || ball.x > FIELD.right + 8 || ball.y < FIELD.top || ball.y > FIELD.bottom) {
    state.owner = null;
    ball.x = clamp(ball.x, FIELD.left + 35, FIELD.right - 35);
    ball.y = clamp(ball.y, FIELD.top + 26, FIELD.bottom - 26);
    ball.vx *= -0.38;
    ball.vy *= -0.38;
  }
  const all = [...state.teams.blue, ...state.teams.red];
  const nearest = all.reduce((best, player) => distance(player, ball) < distance(best, ball) ? player : best, all[0]);
  const catchSpeed = ball.kind === 'shot' ? 220 : 340;
  if (distance(nearest, ball) < (nearest.keeper ? 30 : 22) && Math.hypot(ball.vx, ball.vy) < catchSpeed) {
    setBallOn(state, nearest);
    if (nearest.team === 'blue') state.active = nearest;
  }
}

export function createMatch() {
  const state = freshState();
  function start() {
    if (state.screen === 'final') reset();
    state.screen = 'play';
    state.phase = 'kickoff';
    state.phaseTimer = 0.8;
    state.matchTime = MATCH_SECONDS;
    state.elapsed = 0;
    state.score = { blue: 0, red: 0 };
    setKickoff(state);
    state.phase = 'kickoff';
    state.phaseTimer = 0.8;
    say(state, 'KICK OFF!', 1.2);
  }
  function reset() {
    const fresh = freshState();
    Object.assign(state, fresh);
  }
  function advance(dt) {
    if (state.screen !== 'play') { state.elapsed += dt; state.pressed.clear(); return; }
    state.elapsed += dt;
    state.matchTime = Math.max(0, state.matchTime - dt);
    state.flash = Math.max(0, state.flash - dt * 0.75);
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    if (state.phase === 'goal' || state.phase === 'kickoff') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) setKickoff(state, state.lastScoringTeam === 'blue' ? 'red' : 'blue');
      state.pressed.clear();
      return;
    }
    if (state.matchTime <= 0) {
      state.screen = 'final';
      state.phase = 'final';
      state.events.push({ type: 'whistle' });
      say(state, state.score.blue > state.score.red ? 'FULL TIME — YOU WIN!' : state.score.blue < state.score.red ? 'FULL TIME — SO CLOSE!' : 'FULL TIME — LEVEL PEGGING!', 1000);
      return;
    }
    if (state.pressed.has('Space') && state.owner === state.active) shoot(state);
    if (state.pressed.has('KeyX') && state.owner === state.active) pass(state);
    if (state.pressed.has('Tab')) state.active = chooseActive(state);
    userMovement(state, dt);
    for (const player of state.teams.blue) {
      if (player !== state.active) opponentAction(state, player, dt);
      else player.kickCooldown = Math.max(0, player.kickCooldown - dt);
    }
    for (const player of state.teams.red) opponentAction(state, player, dt);
    const all = [...state.teams.blue, ...state.teams.red];
    for (const player of all) {
      for (const other of all) {
        if (other === player || other.team === player.team) continue;
        const gap = distance(player, other);
        if (gap > 0 && gap < 22) {
          const pressure = state.owner === other && other.team !== player.team;
          player.x += (player.x - other.x) / gap * 2.5;
          player.y += (player.y - other.y) / gap * 2.5;
          if (pressure && state.owner && Math.random() < dt * 0.9) {
            setBallOn(state, player);
            state.stats.tackles += 1;
          }
        }
      }
    }
    updateBall(state, dt);
    state.active = state.teams.blue.includes(state.owner) ? state.owner : chooseActive(state);
    state.pressed.clear();
  }
  function update(rawDt) {
    const accelerated = new URLSearchParams(location.search).has('qa');
    let remaining = Math.min(0.05, Math.max(0, rawDt)) * (accelerated ? 10 : 1);
    while (remaining > 0) {
      const dt = Math.min(1 / 60, remaining);
      advance(dt);
      remaining -= dt;
    }
  }
  function setupShot(name) {
    if (!name) return;
    state.screen = name === 'final' ? 'final' : 'play';
    state.phase = name === 'goal' ? 'goal' : name === 'kickoff' ? 'kickoff' : 'play';
    state.phaseTimer = name === 'goal' ? 2 : name === 'kickoff' ? 0.8 : 0;
    state.matchTime = name === 'final' ? 0 : name === 'goal' ? 92 : name === 'attack' ? 71 : MATCH_SECONDS;
    state.score = name === 'goal' ? { blue: 2, red: 1 } : name === 'final' ? { blue: 3, red: 2 } : { blue: 0, red: 0 };
    setKickoff(state);
    state.phase = name === 'goal' ? 'goal' : name === 'final' ? 'final' : name === 'kickoff' ? 'kickoff' : 'play';
    state.owner = state.teams.blue[2];
    state.owner.x = name === 'attack' ? 972 : name === 'goal' ? 1010 : 620;
    state.owner.y = name === 'attack' ? FIELD.middle - 28 : FIELD.middle + 12;
    state.active = state.owner;
    if (name === 'kickoff' || name === 'attack') setBallOn(state, state.owner);
    if (name === 'goal') {
      state.ball.x = FIELD.right + 12;
      state.ball.y = FIELD.middle;
      state.owner = null;
      state.message = 'GOAL!  SUNDAY LEAGUE!';
      state.messageTimer = 2;
    }
    if (name === 'final') {
      state.ball.x = FIELD.middle;
      state.ball.y = FIELD.middle;
      state.owner = null;
      state.message = 'FULL TIME — YOU WIN!';
      state.messageTimer = 30;
    }
  }
  return { state, start, reset, update, setupShot };
}
