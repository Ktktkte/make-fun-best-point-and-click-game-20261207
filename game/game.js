// game.js — "Mira and the Clockwork Lighthouse"
// A complete point-and-click adventure in one painted canvas scene.
// Mira, the young lighthouse keeper, must light the great lamp before the
// storm ship reaches the rocks. 180-second storm timer = lose state.
// Puzzle flow: Oil Flask on the lamp -> Brass Key on the mechanism ->
// pull the lever (mechanism again) -> lamp lights -> WIN.
// All art is drawn in canvas code (gradients and shapes). No image files.

(function () {
  'use strict';

  var W = 1280, H = 720;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var statusEl = document.getElementById('status');

  // ---------- game state ----------
  var state = {
    screen: 'title', // title | play | win | lose
    timeLeft: 180,
    lampOiled: false,
    gearsUnlocked: false,
    gearsWound: false,
    lampLit: false,
    selected: null, // 'key' | 'oil' | null
    dialogue: 'Mira: The storm ship is coming. Light the lamp before it hits the rocks!',
    hover: null, // hotspot id under the cursor
    beamAngle: 0,
    lampGlow: 0,
    rain: [],
    shipX: 1080,
    miraBob: 0,
    flashes: 0,
    hintCount: 0,
    startedAt: 0,
    lastTick: 0
  };

  var INVENTORY = [
    { id: 'key', name: 'Brass Key', x: 470, y: 646, w: 150, h: 52 },
    { id: 'oil', name: 'Oil Flask', x: 660, y: 646, w: 150, h: 52 }
  ];

  // Hotspot rects in canvas coordinates (1280x720).
  var HOTSPOTS = [
    { id: 'lamp', label: 'The Great Lamp', x: 545, y: 150, w: 190, h: 210,
      hint: 'The great lamp, cold and dark. It needs oil before it can burn.' },
    { id: 'gears', label: 'Clockwork Mechanism', x: 880, y: 330, w: 170, h: 170,
      hint: 'Brass gears, locked tight. The keyhole is shaped like a tiny anchor.' },
    { id: 'chart', label: 'Sea Chart', x: 150, y: 180, w: 170, h: 130,
      hint: 'The old chart reads: "Oil first, then wind the gears, then light it."' },
    { id: 'mira', label: 'Mira', x: 400, y: 380, w: 110, h: 230,
      hint: '' }
  ];

  var MIRA_LINES = [
    'Mira: Oil first, then the gears, then the flame. Father wrote it on the chart.',
    'Mira: The ship is out there in the dark. We cannot let it hit the rocks.',
    'Mira: The gears only turn for the Brass Key. The lamp only burns with oil.',
    'Mira: Hurry — every wave pushes that ship closer to the rocks.'
  ];

  function setDialogue(text) {
    state.dialogue = text;
    if (statusEl) statusEl.textContent = text;
  }

  function fmtTime(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // ---------- canvas helpers ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function circle(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.closePath();
  }

  function text(str, x, y, size, color, align, font) {
    ctx.fillStyle = color;
    ctx.font = (font || 'bold ') + size + 'px Georgia, "Times New Roman", serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function wrapText(str, x, y, maxW, size, color, align) {
    var words = str.split(' ');
    var lines = [''];
    var li = 0;
    ctx.font = size + 'px Georgia, "Times New Roman", serif';
    for (var i = 0; i < words.length; i++) {
      var test = lines[li] === '' ? words[i] : lines[li] + ' ' + words[i];
      if (ctx.measureText(test).width > maxW && lines[li] !== '') { lines.push(words[i]); li++; }
      else lines[li] = test;
    }
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    for (var j = 0; j < lines.length; j++) ctx.fillText(lines[j], x, y + j * (size + 6));
    return lines.length;
  }

  // ---------- scene painting ----------
  function drawSkyAndSea(t) {
    var sky = ctx.createLinearGradient(0, 0, 0, 420);
    sky.addColorStop(0, '#241a3d');
    sky.addColorStop(0.55, '#4b2a52');
    sky.addColorStop(1, '#8a4a3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 420);

    // Low sun sinking into the storm.
    var sun = ctx.createRadialGradient(1010, 330, 8, 1010, 330, 150);
    sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
    sun.addColorStop(0.4, 'rgba(255, 150, 80, 0.55)');
    sun.addColorStop(1, 'rgba(255, 120, 60, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(830, 150, 360, 360);
    ctx.fillStyle = '#ffd682';
    circle(1010, 330, 34);
    ctx.fill();

    // Clouds.
    ctx.fillStyle = 'rgba(30, 18, 48, 0.85)';
    var clouds = [[120, 90, 150], [420, 60, 190], [760, 110, 170], [1080, 70, 160]];
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      ctx.beginPath();
      ctx.ellipse(c[0] + Math.sin(t / 2600 + i) * 12, c[1], c[2], 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sea.
    var sea = ctx.createLinearGradient(0, 420, 0, 620);
    sea.addColorStop(0, '#274b63');
    sea.addColorStop(1, '#101c33');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 420, W, 200);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    for (var w = 0; w < 7; w++) {
      var wy = 440 + w * 24;
      ctx.beginPath();
      for (var x = 0; x <= W; x += 16) {
        var yy = wy + Math.sin(x / 90 + t / 700 + w * 1.7) * 5;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    // The storm ship, inching toward the rocks.
    var sx = state.shipX, sy = 452 + Math.sin(t / 500) * 4;
    ctx.fillStyle = '#1a1226';
    ctx.beginPath();
    ctx.moveTo(sx - 42, sy); ctx.lineTo(sx + 42, sy); ctx.lineTo(sx + 30, sy + 16); ctx.lineTo(sx - 30, sy + 16);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(sx - 4, sy - 52, 6, 54);
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 52); ctx.lineTo(sx + 34, sy - 34); ctx.lineTo(sx, sy - 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b';
    circle(sx + 18, sy - 46, 4); ctx.fill();

    // Rocks at the right edge.
    ctx.fillStyle = '#0d0a18';
    ctx.beginPath();
    ctx.moveTo(1180, 620); ctx.lineTo(1220, 500); ctx.lineTo(1260, 560); ctx.lineTo(1280, 520);
    ctx.lineTo(1280, 620); ctx.closePath(); ctx.fill();

    // Rain streaks.
    ctx.strokeStyle = 'rgba(200, 220, 255, 0.25)';
    ctx.lineWidth = 1;
    for (var r = 0; r < state.rain.length; r++) {
      var drop = state.rain[r];
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 4, drop.y + 14);
      ctx.stroke();
    }
  }

  function drawLampRoom() {
    // Stone floor and back wall of the lamp room.
    ctx.fillStyle = '#3a2f28';
    ctx.fillRect(0, 600, W, 120);
    ctx.fillStyle = '#2e2620';
    for (var fx = 0; fx < W; fx += 90) ctx.fillRect(fx, 600, 2, 120);
    var wall = ctx.createLinearGradient(0, 0, 0, 620);
    wall.addColorStop(0, 'rgba(20, 14, 32, 0)');
    wall.addColorStop(1, 'rgba(20, 14, 32, 0.55)');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, 620);

    // Arched window frame on the left, showing the storm outside.
    ctx.fillStyle = '#241a30';
    rr(90, 120, 260, 300, 60);
    ctx.fill();
    ctx.strokeStyle = '#6b5636';
    ctx.lineWidth = 10;
    rr(90, 120, 260, 300, 60);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(220, 120); ctx.lineTo(220, 420); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(90, 270); ctx.lineTo(350, 270); ctx.stroke();

    // Sea chart pinned on the wall.
    ctx.save();
    ctx.translate(150, 180);
    ctx.rotate(-0.03);
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(0, 0, 170, 130);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 162, 122);
    ctx.strokeStyle = '#5a7a9a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 100); ctx.quadraticCurveTo(60, 60, 90, 90); ctx.quadraticCurveTo(120, 115, 158, 80);
    ctx.stroke();
    ctx.fillStyle = '#a33327';
    ctx.beginPath(); ctx.moveTo(128, 30); ctx.lineTo(138, 48); ctx.lineTo(120, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2f28';
    text('CHART', 85, 22, 15, '#3a2f28', 'center');
    ctx.fillStyle = '#7a5a2a';
    circle(40, 105, 5); ctx.fill();
    ctx.restore();

    // Brass gear mechanism on the right wall.
    drawGears(965, 415);

    // The great lamp: brass base, glass dome, Fresnel lens.
    var lx = 640, ly = 300;
    ctx.fillStyle = '#6b5636';
    ctx.fillRect(lx - 95, 350, 190, 26);
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(lx - 70, 330, 140, 24);
    // Glass dome.
    var glass = ctx.createLinearGradient(lx - 70, 170, lx + 70, 330);
    glass.addColorStop(0, 'rgba(190, 230, 255, 0.35)');
    glass.addColorStop(1, 'rgba(120, 170, 220, 0.25)');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(lx - 78, 330);
    ctx.quadraticCurveTo(lx - 78, 180, lx, 165);
    ctx.quadraticCurveTo(lx + 78, 180, lx + 78, 330);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Fresnel lens rings.
    ctx.strokeStyle = 'rgba(255, 240, 190, 0.5)';
    ctx.lineWidth = 2;
    for (var ring = 0; ring < 4; ring++) {
      ctx.beginPath();
      ctx.ellipse(lx, 255, 52 - ring * 9, 62 - ring * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Lamp flame / glow.
    var glowR = 40 + state.lampGlow * 90;
    if (state.lampGlow > 0.02) {
      var glow = ctx.createRadialGradient(lx, 255, 4, lx, 255, glowR);
      glow.addColorStop(0, 'rgba(255, 240, 170, 0.95)');
      glow.addColorStop(0.4, 'rgba(255, 190, 90, 0.55)');
      glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = glow;
      circle(lx, 255, glowR);
      ctx.fill();
      // Sweeping beam.
      var beamLen = 620;
      var bx = lx + Math.cos(state.beamAngle) * beamLen;
      var by = 255 + Math.sin(state.beamAngle) * beamLen * 0.35;
      var beam = ctx.createLinearGradient(lx, 255, bx, by);
      beam.addColorStop(0, 'rgba(255, 230, 150, 0.5)');
      beam.addColorStop(1, 'rgba(255, 230, 150, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx, 235); ctx.lineTo(bx, by - 46); ctx.lineTo(bx, by + 46); ctx.lineTo(lx, 275);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = state.lampLit ? '#ffe9a8' : (state.lampOiled ? '#7a5a2a' : '#4a3a28');
    circle(lx, 255, 26); ctx.fill();
    ctx.fillStyle = '#2e2620';
    circle(lx, 255, 14); ctx.fill();
    if (state.lampLit) {
      ctx.fillStyle = '#fff6cf';
      circle(lx, 255, 8); ctx.fill();
    }
    // Oil sheen on the lamp once oiled.
    if (state.lampOiled && !state.lampLit) {
      ctx.fillStyle = 'rgba(120, 90, 200, 0.35)';
      ctx.beginPath(); ctx.ellipse(lx, 300, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawGears(cx, cy) {
    // Wooden panel.
    ctx.fillStyle = '#4a3423';
    rr(cx - 90, cy - 85, 180, 170, 10);
    ctx.fill();
    ctx.strokeStyle = '#6b5636';
    ctx.lineWidth = 4;
    rr(cx - 90, cy - 85, 180, 170, 10);
    ctx.stroke();
    // Two brass gears, rotating in opposite directions.
    drawGear(cx - 32, cy - 28, 34, state.gearsWound ? 0.6 : 0.15, '#c9a227');
    drawGear(cx + 34, cy + 22, 26, state.gearsWound ? -0.9 : -0.1, '#a8871f');
    drawGear(cx + 30, cy - 46, 16, state.gearsWound ? 1.4 : 0.3, '#d4af37');
    // Keyhole / lever.
    ctx.fillStyle = '#2e2620';
    circle(cx - 32, cy - 28, 8); ctx.fill();
    if (state.gearsUnlocked) {
      ctx.fillStyle = '#ffd700';
      circle(cx - 32, cy - 28, 4); ctx.fill();
    }
    // Lever.
    ctx.strokeStyle = state.gearsUnlocked ? '#d4af37' : '#5a4a32';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx + 62, cy + 62);
    ctx.lineTo(cx + 62 + (state.gearsWound ? -26 : 26), cy + 62 - (state.gearsWound ? 30 : 10));
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    circle(cx + 62 + (state.gearsWound ? -26 : 26), cy + 62 - (state.gearsWound ? 30 : 10), 9);
    ctx.fill();
    text(state.gearsWound ? 'WOUND' : (state.gearsUnlocked ? 'PULL THE LEVER' : 'LOCKED'), cx, cy + 78, 13, '#e8d9b0', 'center');
  }

  function drawGear(x, y, r, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (var i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -r - 8, 8, 12);
    }
    circle(0, 0, r); ctx.fill();
    ctx.fillStyle = '#3a2f28';
    circle(0, 0, r * 0.4); ctx.fill();
    ctx.restore();
  }

  function drawMira(t) {
    var x = 455, y = 610;
    var bob = Math.sin(t / 450) * 3;
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 42, 8, 0, 0, Math.PI * 2); ctx.fill();
    // Dress (teal, reads by silhouette).
    ctx.fillStyle = '#2a7a6e';
    ctx.beginPath();
    ctx.moveTo(x - 34, y); ctx.lineTo(x - 16, y - 108 + bob); ctx.lineTo(x + 16, y - 108 + bob); ctx.lineTo(x + 34, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd682';
    ctx.fillRect(x - 34, y - 6, 68, 6);
    // Apron.
    ctx.fillStyle = '#e8d9b0';
    ctx.beginPath();
    ctx.moveTo(x - 20, y - 100 + bob); ctx.lineTo(x + 20, y - 100 + bob); ctx.lineTo(x + 14, y - 20); ctx.lineTo(x - 14, y - 20);
    ctx.closePath(); ctx.fill();
    // Head and hair.
    ctx.fillStyle = '#f2c9a0';
    circle(x, y - 138 + bob, 22); ctx.fill();
    ctx.fillStyle = '#5a2e1e';
    ctx.beginPath();
    ctx.arc(x, y - 142 + bob, 23, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x - 23, y - 142 + bob, 8, 34);
    ctx.fillRect(x + 15, y - 142 + bob, 8, 34);
    // Eyes and smile.
    ctx.fillStyle = '#1a1226';
    circle(x - 8, y - 138 + bob, 2.5); ctx.fill();
    circle(x + 8, y - 138 + bob, 2.5); ctx.fill();
    ctx.strokeStyle = '#1a1226';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 130 + bob, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // Arms: one pointing at the lamp.
    ctx.strokeStyle = '#2a7a6e';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x + 14, y - 100 + bob); ctx.lineTo(x + 52, y - 128 + bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 14, y - 100 + bob); ctx.lineTo(x - 30, y - 70 + bob); ctx.stroke();
    // Brass key ring on her belt.
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 3;
    circle(x + 24, y - 46, 7); ctx.stroke();
  }

  // ---------- HUD: hotspots, dialogue, inventory, timer ----------
  function drawHotspotHints() {
    for (var i = 0; i < HOTSPOTS.length; i++) {
      var h = HOTSPOTS[i];
      var isHover = state.hover === h.id;
      if (isHover) {
        ctx.strokeStyle = 'rgba(255, 215, 130, 0.95)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        rr(h.x - 6, h.y - 6, h.w + 12, h.h + 12, 14);
        ctx.stroke();
        ctx.setLineDash([]);
        var label = h.label + (h.id === 'gears' && state.gearsUnlocked && !state.gearsWound ? ' — pull the lever!' : '');
        var lw = ctx.measureText(label).width + 24;
        ctx.fillStyle = 'rgba(20, 14, 32, 0.92)';
        rr(h.x + h.w / 2 - lw / 2, h.y - 34, lw, 26, 8);
        ctx.fill();
        text(label, h.x + h.w / 2, h.y - 20, 14, '#ffd682', 'center');
      } else {
        // Soft shimmer so every hotspot reads as usable even without hover.
        var pulse = 0.35 + Math.sin(Date.now() / 600 + i * 2) * 0.15;
        ctx.strokeStyle = 'rgba(255, 215, 130, ' + pulse.toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 8]);
        rr(h.x, h.y, h.w, h.h, 12);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255, 215, 130, 0.9)';
        circle(h.x + h.w - 8, h.y + 8, 5); ctx.fill();
        ctx.fillStyle = '#1a1226';
        text('?', h.x + h.w - 8, h.y + 9, 11, '#1a1226', 'center');
      }
    }
  }

  function drawDialogue() {
    ctx.fillStyle = 'rgba(16, 10, 26, 0.88)';
    rr(24, 556, 1232, 64, 12);
    ctx.fill();
    ctx.strokeStyle = '#6b5636';
    ctx.lineWidth = 2;
    rr(24, 556, 1232, 64, 12);
    ctx.stroke();
    wrapText(state.dialogue, 44, 588, 1180, 19, '#f2e6c8');
  }

  function drawInventory() {
    ctx.fillStyle = 'rgba(16, 10, 26, 0.92)';
    rr(24, 632, 1232, 76, 12);
    ctx.fill();
    ctx.strokeStyle = '#6b5636';
    ctx.lineWidth = 2;
    rr(24, 632, 1232, 76, 12);
    ctx.stroke();
    text('INVENTORY', 44, 648, 13, '#8a7a5a');
    for (var i = 0; i < INVENTORY.length; i++) {
      var it = INVENTORY[i];
      var sel = state.selected === it.id;
      ctx.fillStyle = sel ? '#3d2f1e' : '#241a30';
      rr(it.x, it.y, it.w, it.h, 10);
      ctx.fill();
      ctx.strokeStyle = sel ? '#ffd682' : '#6b5636';
      ctx.lineWidth = sel ? 3 : 2;
      rr(it.x, it.y, it.w, it.h, 10);
      ctx.stroke();
      if (it.id === 'key') drawKeyIcon(it.x + 26, it.y + 26);
      else drawFlaskIcon(it.x + 26, it.y + 26);
      text(it.name, it.x + 52, it.y + 27, 16, sel ? '#ffd682' : '#f2e6c8');
      if (sel) text('SELECTED', it.x + it.w - 8, it.y + 12, 10, '#ffd682', 'right');
    }
    // Mute + restart buttons.
    drawSmallButton(1150, 646, 52, 'MUTE', window.LighthouseAudio.isMuted());
    text('1 / 2 select item   •   M mute   •   R restart', 1130, 692, 13, '#8a7a5a', 'right');
  }

  function drawSmallButton(x, y, w, label, active) {
    ctx.fillStyle = active ? '#5a3a1e' : '#241a30';
    rr(x, y, w, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#6b5636';
    ctx.lineWidth = 2;
    rr(x, y, w, 26, 8);
    ctx.stroke();
    if (label) text(label, x + w / 2, y + 14, 12, '#f2e6c8', 'center');
  }

  function drawKeyIcon(x, y) {
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    circle(x - 6, y, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2, y); ctx.lineTo(x + 16, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 12, y); ctx.lineTo(x + 12, y + 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 16, y); ctx.lineTo(x + 16, y + 7); ctx.stroke();
  }

  function drawFlaskIcon(x, y) {
    ctx.fillStyle = '#7a9a3a';
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 12); ctx.lineTo(x + 4, y - 12); ctx.lineTo(x + 4, y - 4);
    ctx.lineTo(x + 10, y + 8); ctx.lineTo(x - 10, y + 8); ctx.lineTo(x - 4, y - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(x - 6, y - 16, 12, 5);
  }

  function drawTimer(t) {
    var urgent = state.timeLeft <= 30;
    ctx.fillStyle = 'rgba(16, 10, 26, 0.88)';
    rr(1020, 16, 236, 52, 12);
    ctx.fill();
    ctx.strokeStyle = urgent ? '#c0392b' : '#6b5636';
    ctx.lineWidth = 2;
    rr(1020, 16, 236, 52, 12);
    ctx.stroke();
    text('STORM: ' + fmtTime(state.timeLeft), 1138, 42, 22, urgent ? '#ff7a5a' : '#f2e6c8', 'center');
    if (urgent && state.screen === 'play') {
      var flash = 0.5 + Math.sin(t / 200) * 0.5;
      ctx.fillStyle = 'rgba(192, 57, 43, ' + (flash * 0.12).toFixed(2) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawTitle() {
    ctx.fillStyle = 'rgba(12, 8, 22, 0.72)';
    ctx.fillRect(0, 0, W, H);
    text('MIRA AND THE', 640, 190, 34, '#ffd682', 'center');
    text('CLOCKWORK LIGHTHOUSE', 640, 250, 56, '#ffe9a8', 'center');
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(340, 300); ctx.lineTo(940, 300); ctx.stroke();
    wrapText('The storm ship is coming. Oil the lamp, wind the gears, and light the great lamp before it reaches the rocks.', 640, 350, 760, 20, '#f2e6c8', 'center');
    // Begin button.
    ctx.fillStyle = '#c9a227';
    rr(540, 430, 200, 64, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    rr(540, 430, 200, 64, 14);
    ctx.stroke();
    text('BEGIN', 640, 463, 28, '#1a1226', 'center');
    text('Click the hotspots. Use your inventory. Beat the 180-second storm.', 640, 512, 16, '#cbb98a', 'center');
    text('A point-and-click adventure — keyboard: 1 / 2 select item, M mute, R restart', 640, 540, 14, '#8a7a5a', 'center');
  }

  function drawEndScreen(win) {
    ctx.fillStyle = win ? 'rgba(10, 26, 14, 0.78)' : 'rgba(26, 10, 14, 0.78)';
    ctx.fillRect(0, 0, W, H);
    if (win) {
      text('THE LAMP IS LIT!', 640, 240, 54, '#ffe9a8', 'center');
      wrapText('The beam sweeps the storm and the ship turns away from the rocks. Mira did it — the lighthouse keeps its watch.', 640, 320, 760, 20, '#f2e6c8', 'center');
      text('Time to spare: ' + fmtTime(state.timeLeft), 640, 390, 20, '#ffd682', 'center');
    } else {
      text('THE STORM WON', 640, 240, 54, '#ff7a5a', 'center');
      wrapText('The lamp stayed dark and the ship struck the rocks. Mira wipes the rain from her eyes and tries again.', 640, 320, 760, 20, '#f2e6c8', 'center');
      text('The chart holds the answer: oil first, then the gears, then the flame.', 640, 390, 20, '#ffd682', 'center');
    }
    ctx.fillStyle = '#c9a227';
    rr(540, 440, 200, 64, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 3;
    rr(540, 440, 200, 64, 14);
    ctx.stroke();
    text('PLAY AGAIN', 640, 473, 24, '#1a1226', 'center');
  }

  // ---------- interaction ----------
  function pointIn(r, x, y) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function canvasPos(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height)
    };
  }

  function hotspotAt(x, y) {
    for (var i = 0; i < HOTSPOTS.length; i++) {
      if (pointIn(HOTSPOTS[i], x, y)) return HOTSPOTS[i];
    }
    return null;
  }

  function useItemOn(itemId, hot) {
    if (hot.id === 'lamp' && itemId === 'oil') {
      if (state.lampOiled) { setDialogue('Mira: The lamp is already oiled and ready. Now the gears!'); return; }
      state.lampOiled = true;
      window.LighthouseAudio.play('pour');
      setDialogue('Mira: Oil glugs into the lamp. Now wind the clockwork gears — they need the Brass Key.');
      state.selected = null;
      return;
    }
    if (hot.id === 'gears' && itemId === 'key') {
      if (state.gearsUnlocked) { setDialogue('Mira: The gears are already unlocked. Pull the lever!'); return; }
      state.gearsUnlocked = true;
      window.LighthouseAudio.play('clank');
      setDialogue('Mira: Click! The key turns and the gears wake up. Now pull the lever!');
      state.selected = null;
      return;
    }
    if (hot.id === 'lamp' && itemId === 'key') {
      window.LighthouseAudio.play('error');
      setDialogue('Mira: The key does not fit the lamp. The key belongs to the clockwork gears.');
      return;
    }
    if (hot.id === 'gears' && itemId === 'oil') {
      window.LighthouseAudio.play('error');
      setDialogue('Mira: Oil on the gears? No — the gears want the Brass Key. The lamp drinks the oil.');
      return;
    }
    window.LighthouseAudio.play('error');
    setDialogue('Mira: That does nothing here. Read the chart — it tells the order.');
  }

  function clickHotspot(hot) {
    if (hot.id === 'chart') {
      window.LighthouseAudio.play('click');
      setDialogue('The old chart reads: "Oil first, then wind the gears, then light it." — Father\'s handwriting.');
      return;
    }
    if (hot.id === 'mira') {
      state.hintCount++;
      window.LighthouseAudio.play('select');
      setDialogue(MIRA_LINES[state.hintCount % MIRA_LINES.length]);
      return;
    }
    if (hot.id === 'lamp') {
      if (state.selected) { useItemOn(state.selected, hot); return; }
      if (!state.lampOiled) {
        window.LighthouseAudio.play('click');
        setDialogue('Mira: The lamp is dry as bone. It needs the Oil Flask first.');
        return;
      }
      if (!state.gearsWound) {
        window.LighthouseAudio.play('click');
        setDialogue('Mira: The lamp is oiled, but the lens is still. Wind the gears first, then I can light it.');
        return;
      }
      state.lampLit = true;
      state.lampGlow = 1;
      window.LighthouseAudio.play('fanfare');
      window.LighthouseAudio.stopRumble();
      setDialogue('Mira: The lamp catches! The beam is alive — the ship will see us!');
      setTimeout(function () { winGame(); }, 900);
      return;
    }
    if (hot.id === 'gears') {
      if (state.selected) { useItemOn(state.selected, hot); return; }
      if (!state.gearsUnlocked) {
        window.LighthouseAudio.play('click');
        setDialogue('Mira: The gears are locked tight. The Brass Key should fit that little anchor keyhole.');
        return;
      }
      if (!state.gearsWound) {
        state.gearsWound = true;
        window.LighthouseAudio.play('gear');
        setDialogue('Mira: The lever pulls down and the gears grind to life! Now light the lamp!');
        return;
      }
      window.LighthouseAudio.play('gear');
      setDialogue('Mira: The gears hum and turn. The lamp is ready — light it!');
      return;
    }
  }

  function winGame() {
    if (state.screen !== 'play') return;
    state.screen = 'win';
    window.LighthouseAudio.play('chime');
  }

  function loseGame() {
    if (state.screen !== 'play') return;
    state.screen = 'lose';
    window.LighthouseAudio.stopRumble();
    window.LighthouseAudio.play('sad');
    window.LighthouseAudio.play('thunder');
  }

  function restart() {
    state.screen = 'play';
    state.timeLeft = 180;
    state.lampOiled = false;
    state.gearsUnlocked = false;
    state.gearsWound = false;
    state.lampLit = false;
    state.selected = null;
    state.lampGlow = 0;
    state.beamAngle = 0;
    state.shipX = 1080;
    state.hintCount = 0;
    state.startedAt = performance.now();
    state.lastTick = performance.now();
    setDialogue('Mira: The storm ship is coming. Light the lamp before it hits the rocks!');
    window.LighthouseAudio.startRumble();
  }

  canvas.addEventListener('mousemove', function (e) {
    if (state.screen !== 'play') { state.hover = null; canvas.style.cursor = 'default'; return; }
    var p = canvasPos(e);
    var hot = hotspotAt(p.x, p.y);
    state.hover = hot ? hot.id : null;
    var overInv = false;
    for (var i = 0; i < INVENTORY.length; i++) if (pointIn(INVENTORY[i], p.x, p.y)) overInv = true;
    canvas.style.cursor = (hot || overInv) ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', function (e) {
    window.LighthouseAudio.unlock();
    var p = canvasPos(e);
    // Mute button (top-left of the inventory bar area, drawn at 1150,646).
    if (state.screen === 'play' && p.x >= 1150 && p.x <= 1202 && p.y >= 646 && p.y <= 672) {
      var m = !window.LighthouseAudio.isMuted();
      window.LighthouseAudio.setMuted(m);
      setDialogue(m ? 'Mira: (sound muted — press M to hear the storm again.)' : 'Mira: The storm rumbles back. Good, I like hearing it.');
      return;
    }
    if (state.screen === 'title') {
      if (p.x >= 540 && p.x <= 740 && p.y >= 430 && p.y <= 494) {
        window.LighthouseAudio.play('select');
        restart();
      }
      return;
    }
    if (state.screen === 'win' || state.screen === 'lose') {
      if (p.x >= 540 && p.x <= 740 && p.y >= 440 && p.y <= 504) {
        window.LighthouseAudio.play('select');
        restart();
      }
      return;
    }
    // Inventory selection.
    for (var i = 0; i < INVENTORY.length; i++) {
      if (pointIn(INVENTORY[i], p.x, p.y)) {
        var id = INVENTORY[i].id;
        state.selected = state.selected === id ? null : id;
        window.LighthouseAudio.play('select');
        if (state.selected) {
          setDialogue(id === 'key'
            ? 'Mira: Brass Key in hand. It fits the clockwork mechanism, I am sure of it.'
            : 'Mira: Oil Flask in hand. The lamp drinks first, the chart says so.');
        }
        return;
      }
    }
    var hot = hotspotAt(p.x, p.y);
    if (hot) clickHotspot(hot);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === '1') {
      state.selected = state.selected === 'key' ? null : 'key';
      window.LighthouseAudio.play('select');
    } else if (e.key === '2') {
      state.selected = state.selected === 'oil' ? null : 'oil';
      window.LighthouseAudio.play('select');
    } else if (e.key === 'm' || e.key === 'M') {
      window.LighthouseAudio.setMuted(!window.LighthouseAudio.isMuted());
    } else if (e.key === 'r' || e.key === 'R') {
      if (state.screen !== 'title') restart();
    } else if (e.key === 'Enter' && state.screen === 'title') {
      restart();
    }
  });

  // ---------- screenshot states (?shot=start|play|end) ----------
  function applyShot(shot) {
    if (shot === 'start') {
      state.screen = 'title';
      state.timeLeft = 180;
      state.lampGlow = 0.35;
      setDialogue('Mira: The storm ship is coming. Light the lamp before it hits the rocks!');
    } else if (shot === 'play') {
      state.screen = 'play';
      state.timeLeft = 132;
      state.lampOiled = true;
      state.gearsUnlocked = false;
      state.selected = 'key';
      state.hover = 'gears';
      setDialogue('Mira: Oil glugs into the lamp. Now wind the clockwork gears — they need the Brass Key.');
    } else if (shot === 'end') {
      state.screen = 'win';
      state.timeLeft = 47;
      state.lampOiled = true;
      state.gearsUnlocked = true;
      state.gearsWound = true;
      state.lampLit = true;
      state.lampGlow = 1;
      state.beamAngle = -0.35;
      state.shipX = 700;
      setDialogue('Mira: The lamp catches! The beam is alive — the ship will see us!');
    }
  }

  // ---------- main loop ----------
  function frame(now) {
    var t = now;
    if (state.screen === 'play') {
      var dt = (now - state.lastTick) / 1000;
      state.lastTick = now;
      if (dt > 0 && dt < 2) {
        state.timeLeft -= dt;
        if (state.timeLeft <= 0) { state.timeLeft = 0; loseGame(); }
      }
      state.shipX = Math.max(700, 1080 - (180 - state.timeLeft) * 2.1);
      if (Math.random() < 0.02) window.LighthouseAudio.play('thunder');
    }
    if (state.lampLit) {
      state.beamAngle += 0.004;
      if (state.beamAngle > 0.5) state.beamAngle = -0.6;
      state.lampGlow = Math.min(1, state.lampGlow + 0.02);
    }
    // Rain.
    if (state.rain.length < 60) {
      state.rain.push({ x: Math.random() * W, y: Math.random() * H });
    }
    for (var i = 0; i < state.rain.length; i++) {
      state.rain[i].y += 9;
      state.rain[i].x -= 2;
      if (state.rain[i].y > H) { state.rain[i].y = -10; state.rain[i].x = Math.random() * (W + 100); }
    }

    drawSkyAndSea(t);
    drawLampRoom();
    drawMira(t);
    if (state.screen === 'play') {
      drawHotspotHints();
      drawDialogue();
      drawInventory();
      drawTimer(t);
    }
    if (state.screen === 'title') {
      drawDialogue();
      drawInventory();
      drawTitle();
    }
    if (state.screen === 'win') drawEndScreen(true);
    if (state.screen === 'lose') drawEndScreen(false);
    requestAnimationFrame(frame);
  }

  // ---------- boot ----------
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot) applyShot(shot);
  else state.screen = 'title';
  state.lastTick = performance.now();
  state.startedAt = performance.now();
  requestAnimationFrame(frame);

  window.LighthouseGame = {
    get playing() { return state.screen === 'play'; },
    state: state,
    restart: restart
  };
})();
