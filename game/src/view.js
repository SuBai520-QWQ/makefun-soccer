import { FIELD, HEIGHT, WIDTH } from './match.js';

const palette = {
  ink: '#132126', paper: '#f4f0df', muted: '#aab7ad', mint: '#a9e5bf',
  blue: '#59c8ff', blueDark: '#176a9b', red: '#ff756b', redDark: '#9d393d', gold: '#ffcf68',
};

function rounded(context, x, y, width, height, radius, fill) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
}

function drawStadium(context, elapsed) {
  context.fillStyle = '#101d21';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = context.createRadialGradient(640, 385, 80, 640, 385, 690);
  glow.addColorStop(0, '#253c3a');
  glow.addColorStop(1, '#101d21');
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  for (let index = 0; index < 54; index += 1) {
    const x = 28 + (index * 139) % 1224;
    const y = 103 + Math.sin(index * 12.3 + elapsed * 0.7) * 3;
    context.fillStyle = index % 4 === 0 ? '#f5d891aa' : '#eaf8ed55';
    context.beginPath();
    context.arc(x, y, index % 4 === 0 ? 2.2 : 1.3, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = '#d5e7ca';
  context.font = '700 11px system-ui, sans-serif';
  context.textAlign = 'center';
  context.letterSpacing = '3px';
  context.fillText('THE MEADOW  •  FLOODLIGHT FRIENDLY', 640, 126);
  context.letterSpacing = '0px';
}

function drawGoal(context, x, centerY, opensRight) {
  const width = 35;
  const top = centerY - FIELD.goalHalf;
  const bottom = centerY + FIELD.goalHalf;
  const goalX = opensRight ? x + width : x - width;
  context.fillStyle = '#d8efe7';
  context.globalAlpha = 0.19;
  context.fillRect(Math.min(x, goalX), top, width, bottom - top);
  context.globalAlpha = 1;
  context.strokeStyle = '#e5eee3';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(goalX, top);
  context.lineTo(x, top);
  context.lineTo(x, bottom);
  context.lineTo(goalX, bottom);
  context.stroke();
  context.strokeStyle = '#e2eadc66';
  context.lineWidth = 1;
  for (let row = top + 13; row < bottom; row += 15) {
    context.beginPath(); context.moveTo(Math.min(x, goalX), row); context.lineTo(Math.max(x, goalX), row); context.stroke();
  }
  for (let col = Math.min(x, goalX) + 9; col < Math.max(x, goalX); col += 10) {
    context.beginPath(); context.moveTo(col, top); context.lineTo(col, bottom); context.stroke();
  }
}

function drawPitch(context) {
  const { left, right, top, bottom, middle } = FIELD;
  const width = right - left;
  const height = bottom - top;
  context.save();
  context.shadowColor = '#0009';
  context.shadowBlur = 24;
  context.shadowOffsetY = 11;
  rounded(context, left - 12, top - 12, width + 24, height + 24, 16, '#d5e9d8');
  context.restore();
  context.save();
  context.beginPath();
  context.roundRect(left, top, width, height, 7);
  context.clip();
  const stripe = width / 10;
  for (let index = 0; index < 10; index += 1) {
    context.fillStyle = index % 2 === 0 ? '#559c69' : '#4e9162';
    context.fillRect(left + index * stripe, top, stripe + 1, height);
  }
  context.fillStyle = '#ffffff09';
  for (let row = 0; row < 38; row += 1) {
    context.fillRect(left, top + row * 14, width, 1);
  }
  context.restore();
  context.strokeStyle = '#f3f3dccc';
  context.lineWidth = 2.4;
  context.lineCap = 'round';
  context.beginPath();
  context.roundRect(left, top, width, height, 7);
  context.stroke();
  context.beginPath();
  context.moveTo(middle, top + 2); context.lineTo(middle, bottom - 2); context.stroke();
  context.beginPath();
  context.arc(middle, (top + bottom) / 2, 78, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = '#f3f3dccc';
  context.beginPath(); context.arc(middle, (top + bottom) / 2, 4, 0, Math.PI * 2); context.fill();
  for (const x of [left, right]) {
    const direction = x === left ? 1 : -1;
    context.beginPath();
    context.moveTo(x, middle - 150); context.lineTo(x + direction * 145, middle - 150);
    context.lineTo(x + direction * 145, middle + 150); context.lineTo(x, middle + 150);
    context.stroke();
    context.beginPath(); context.arc(x + direction * 94, middle, 3, 0, Math.PI * 2); context.fill();
    context.beginPath();
    context.arc(x + direction * 145, middle, 60, x === left ? -0.91 : Math.PI - 0.91, x === left ? 0.91 : Math.PI + 0.91);
    context.stroke();
  }
  drawGoal(context, left, middle, false);
  drawGoal(context, right, middle, true);
}

function drawPlayer(context, player, active, elapsed) {
  const blue = player.team === 'blue';
  const jersey = blue ? palette.blue : palette.red;
  const trim = blue ? palette.blueDark : palette.redDark;
  const movement = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(elapsed * 13 + player.number) * Math.min(3, movement / 55);
  context.save();
  context.translate(player.x, player.y);
  context.fillStyle = '#0d28214f';
  context.beginPath(); context.ellipse(2, 12, player.keeper ? 17 : 16, 8, 0, 0, Math.PI * 2); context.fill();
  if (active) {
    context.strokeStyle = '#ffe18b';
    context.lineWidth = 2.5;
    context.beginPath(); context.ellipse(0, 3, 22, 19, 0, 0, Math.PI * 2); context.stroke();
    context.fillStyle = '#ffe18b';
    context.beginPath(); context.moveTo(0, -30); context.lineTo(-5, -38); context.lineTo(5, -38); context.closePath(); context.fill();
  }
  context.strokeStyle = '#17262b';
  context.lineWidth = 5;
  context.lineCap = 'round';
  context.beginPath(); context.moveTo(-5, 7); context.lineTo(-7 + stride, 16); context.moveTo(5, 7); context.lineTo(7 - stride, 16); context.stroke();
  context.fillStyle = trim;
  context.beginPath(); context.ellipse(0, 0, player.keeper ? 15 : 13.5, 15, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = jersey;
  context.beginPath(); context.ellipse(0, -2, player.keeper ? 13 : 12, 14, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#fff4d9';
  context.font = '800 10px system-ui, sans-serif';
  context.textAlign = 'center'; context.textBaseline = 'middle';
  context.fillText(String(player.number), 0, -2);
  context.fillStyle = '#e9bc91';
  context.beginPath(); context.arc(0, -17, player.keeper ? 8.5 : 8, 0, Math.PI * 2); context.fill();
  context.fillStyle = '#51362d';
  context.beginPath(); context.arc(0, -19, 8, Math.PI, Math.PI * 2); context.fill();
  context.restore();
}

function drawBall(context, ball, elapsed) {
  context.save();
  context.fillStyle = '#10231d77';
  context.beginPath(); context.ellipse(ball.x + 3, ball.y + 7, 9 + ball.z * 0.012, 4.5, 0, 0, Math.PI * 2); context.fill();
  context.translate(ball.x, ball.y - ball.z);
  context.rotate(elapsed * 4);
  context.fillStyle = '#fffdf2';
  context.strokeStyle = '#26353a';
  context.lineWidth = 1.5;
  context.beginPath(); context.arc(0, 0, 8, 0, Math.PI * 2); context.fill(); context.stroke();
  context.fillStyle = '#27333a';
  context.beginPath(); context.arc(0, 0, 2.7, 0, Math.PI * 2); context.fill();
  for (let index = 0; index < 5; index += 1) {
    const angle = index * Math.PI * 0.4 + 0.4;
    context.beginPath(); context.arc(Math.cos(angle) * 5, Math.sin(angle) * 5, 1.5, 0, Math.PI * 2); context.fill();
  }
  context.restore();
}

function drawScoreboard(context, state) {
  rounded(context, 425, 24, 430, 72, 18, '#0b171bdc');
  rounded(context, 438, 34, 167, 50, 12, '#1e668a');
  rounded(context, 675, 34, 167, 50, 12, '#9b3e42');
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#dff4ff';
  context.font = '800 12px system-ui, sans-serif';
  context.fillText('MEADOW FC', 480, 49);
  context.fillStyle = '#ffe7e2';
  context.fillText('RIVER REDS', 795, 49);
  context.fillStyle = '#fffdf4';
  context.font = '900 27px ui-monospace, monospace';
  context.fillText(String(state.score.blue), 560, 61);
  context.fillText(String(state.score.red), 722, 61);
  context.fillStyle = '#fff5d1';
  context.font = '800 19px ui-monospace, monospace';
  context.fillText(`${String(Math.floor(state.matchTime / 60)).padStart(2, '0')}:${String(Math.floor(state.matchTime % 60)).padStart(2, '0')}`, 640, 60);
  rounded(context, 554, 100, 172, 25, 11, '#f1d17c');
  context.fillStyle = '#243234';
  context.font = '800 10px system-ui, sans-serif';
  context.fillText(state.screen === 'final' ? 'FULL TIME' : state.phase === 'goal' ? 'GOAL CELEBRATION' : state.phase === 'kickoff' ? 'KICK OFF' : 'SUNDAY LEAGUE  •  5-A-SIDE', 640, 113);
}

function drawControls(context, state) {
  const controls = [
    ['W A S D', 'MOVE'], ['SPACE', 'SHOOT'], ['X', 'PASS'], ['SHIFT', 'SPRINT'], ['TAB', 'SWITCH'],
  ];
  let x = 370;
  for (const [key, label] of controls) {
    rounded(context, x, 727, 104, 42, 11, '#15262bdf');
    context.fillStyle = '#f3d28a';
    context.textAlign = 'center'; context.textBaseline = 'middle';
    context.font = '800 11px system-ui, sans-serif'; context.fillText(key, x + 52, 740);
    context.fillStyle = '#b9c8bd';
    context.font = '700 8px system-ui, sans-serif'; context.fillText(label, x + 52, 757);
    x += 110;
  }
  rounded(context, 1095, 727, 136, 42, 11, '#15262bdf');
  context.fillStyle = '#bac9bf'; context.font = '700 9px system-ui, sans-serif';
  context.fillText('MOUSE AIM  •  CLICK PASS', 1163, 748);
  if (state.active) {
    rounded(context, 48, 727, 232, 42, 11, '#15262bdf');
    context.textAlign = 'left';
    context.fillStyle = '#b8c7bd'; context.font = '700 9px system-ui, sans-serif';
    context.fillText('SPRINT ENERGY', 62, 741);
    rounded(context, 62, 750, 202, 6, 3, '#34494a');
    rounded(context, 62, 750, 202 * state.active.stamina, 6, 3, '#f3d28a');
  }
}

function drawOverlay(context, state) {
  if (state.screen === 'play' && state.messageTimer <= 0) return;
  if (state.screen === 'play' && state.phase !== 'goal') return;
  context.fillStyle = '#07121578';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  rounded(context, 330, 254, 620, 292, 28, '#102126f2');
  context.strokeStyle = '#d8c58588'; context.lineWidth = 1.5;
  context.beginPath(); context.roundRect(342, 266, 596, 268, 21); context.stroke();
  context.textAlign = 'center'; context.textBaseline = 'middle';
  context.fillStyle = '#f0d18a'; context.font = '800 11px system-ui, sans-serif';
  context.letterSpacing = '4px';
  context.fillText(state.screen === 'title' ? 'A LITTLE LOCAL DERBY' : state.screen === 'final' ? 'THE WHISTLE HAS GONE' : 'THE MEADOW ERUPTS', 640, 301);
  context.letterSpacing = '0px';
  context.fillStyle = '#fff8e7'; context.font = '900 47px Georgia, serif';
  const headline = state.screen === 'title' ? 'Sunday League' : state.screen === 'final' ? 'Full Time' : state.message || 'GOAL!';
  context.fillText(headline, 640, 365);
  context.fillStyle = '#bdd0c2'; context.font = '500 15px system-ui, sans-serif';
  if (state.screen === 'title') {
    context.fillText('Five-a-side, floodlights on, bragging rights up for grabs.', 640, 405);
    context.fillText('Take the ball, find a pocket, and make the old stand sing.', 640, 430);
  } else if (state.screen === 'final') {
    context.font = '800 26px ui-monospace, monospace'; context.fillStyle = '#f6e2a5';
    context.fillText(`MEADOW FC  ${state.score.blue}  —  ${state.score.red}  RIVER REDS`, 640, 421);
    context.font = '500 14px system-ui, sans-serif'; context.fillStyle = '#bdd0c2';
    context.fillText('A proper match. Fancy one more?', 640, 454);
  }
  rounded(context, 515, 475, 250, 48, 15, '#f0d18a');
  context.fillStyle = '#1a2b2c'; context.font = '900 13px system-ui, sans-serif';
  context.fillText(state.screen === 'title' ? 'KICK OFF  ·  ENTER' : 'PLAY AGAIN  ·  ENTER', 640, 499);
  if (state.screen === 'title') {
    context.fillStyle = '#d2dfd4'; context.font = '700 10px system-ui, sans-serif';
    context.fillText('WASD / ARROWS MOVE     SPACE SHOOTS     X PASSES     SHIFT SPRINTS', 640, 572);
    context.fillText('MOUSE AIMS • CLICK TO PASS • TAB SWITCHES PLAYER', 640, 592);
  }
}

export function createView(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  function render(state) {
    drawStadium(context, state.elapsed);
    drawScoreboard(context, state);
    drawPitch(context);
    drawPlayers(context, state);
    drawBall(context, state.ball, state.elapsed);
    drawControls(context, state);
    if (state.messageTimer > 0 && state.screen === 'play' && state.phase !== 'goal') {
      context.textAlign = 'center'; context.textBaseline = 'middle';
      rounded(context, 530, 163, 220, 33, 14, '#12282bdc');
      context.fillStyle = '#ffe09a'; context.font = '900 13px system-ui, sans-serif';
      context.fillText(state.message, 640, 180);
    }
    drawOverlay(context, state);
    if (state.flash > 0) {
      context.fillStyle = `rgba(255, 229, 154, ${state.flash * 0.17})`;
      context.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }
  function drawPlayers(context2, state) {
    for (const player of [...state.teams.blue, ...state.teams.red].sort((first, second) => first.y - second.y)) {
      drawPlayer(context2, player, player === state.active && state.screen === 'play', state.elapsed);
    }
  }
  return { render };
}
