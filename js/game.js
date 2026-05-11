/* =============================================
   CHIBUGBOG — game.js
   Game: BUGBOG KAINAN — 2D Clicking Battle
   
   Concept:
   - Player vs AI bot compete to eat food items
   - Food pieces fly across the canvas
   - Player clicks their food; AI auto-clicks its own
   - 30-second timer
   - Whoever eats more food wins
   - Filipino fiesta theme throughout
   ============================================= */

(function () {
  'use strict';

  /* ── Constants ──────────────────────────────── */
  const GAME_DURATION  = 30;        // seconds
  const FOOD_INTERVAL  = 700;       // ms between food spawns
  const AI_SPEED_BASE  = 1000;      // ms AI base click delay
  const CANVAS_W       = 800;
  const CANVAS_H       = 480;

  const FOODS = [
    { emoji: '🍚', label: 'Kanin',    points: 1 },
    { emoji: '🍖', label: 'Lechon',   points: 3 },
    { emoji: '🦐', label: 'Sugpo',    points: 2 },
    { emoji: '🐟', label: 'Bangus',   points: 2 },
    { emoji: '🥩', label: 'Bagnet',   points: 3 },
    { emoji: '🍗', label: 'Manok',    points: 2 },
    { emoji: '🥘', label: 'Kare-kare',points: 4 },
    { emoji: '🍳', label: 'Itlog',    points: 1 },
  ];

  const PALETTE = {
    bg:           '#0d0702',
    surface:      '#1a0e05',
    surfaceHi:    '#2a1505',
    gold:         '#e8a020',
    cream:        '#f5e6c8',
    brownLight:   '#c4956a',
    brownMid:     '#a07850',
    playerSide:   '#3a6e1a',   // deep green for player
    aiBotSide:    '#6e1a1a',   // deep red for bot
    playerAccent: '#6dbb30',
    aiAccent:     '#e84040',
    divider:      'rgba(232,160,32,0.4)',
  };

  /* ── State ─────────────────────────────────── */
  let state = 'idle';   // 'idle' | 'playing' | 'gameover'
  let timeLeft    = GAME_DURATION;
  let playerScore = 0;
  let aiScore     = 0;
  let foodItems   = [];
  let particles   = [];
  let floatTexts  = [];
  let lastTime    = 0;
  let timerAccum  = 0;
  let foodAccum   = 0;
  let aiAccum     = 0;
  let aiSpeed     = AI_SPEED_BASE;
  let foodIdCounter = 0;

  /* ── Canvas setup ───────────────────────────── */
  const canvas = document.getElementById('gameCanvas');
  const ctx    = canvas.getContext('2d');

  function resizeCanvas() {
    const wrapper = document.getElementById('game-wrapper');
    const maxW    = Math.min(wrapper.clientWidth, CANVAS_W);
    const scale   = maxW / CANVAS_W;
    canvas.width  = CANVAS_W;
    canvas.height = CANVAS_H;
    canvas.style.width  = maxW + 'px';
    canvas.style.height = (CANVAS_H * scale) + 'px';
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  /* ── Input ──────────────────────────────────── */
  canvas.addEventListener('click', onCanvasClick);
  canvas.addEventListener('touchstart', function (e) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect  = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const cx = (touch.clientX - rect.left) * scaleX;
    const cy = (touch.clientY - rect.top)  * scaleY;
    handleInput(cx, cy);
  }, { passive: false });

  function onCanvasClick(e) {
    const rect   = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top)  * scaleY;
    handleInput(cx, cy);
  }

  function handleInput(cx, cy) {
    if (state === 'idle' || state === 'gameover') {
      startGame();
      return;
    }
    if (state !== 'playing') return;

    // Player can only click LEFT half
    if (cx > CANVAS_W / 2) return;

    // Check if a food item in the player half was clicked
    let hit = false;
    for (let i = foodItems.length - 1; i >= 0; i--) {
      const f = foodItems[i];
      if (f.side !== 'player') continue;
      const dist = Math.hypot(cx - f.x, cy - f.y);
      if (dist <= f.radius + 10) {
        collectFood(f, i, 'player');
        hit = true;
        break;
      }
    }
    if (!hit) {
      // Miss effect
      spawnMissEffect(cx, cy);
    }
  }

  /* ── Game lifecycle ─────────────────────────── */
  function startGame() {
    state       = 'playing';
    timeLeft    = GAME_DURATION;
    playerScore = 0;
    aiScore     = 0;
    foodItems   = [];
    particles   = [];
    floatTexts  = [];
    timerAccum  = 0;
    foodAccum   = 0;
    aiAccum     = 0;
    aiSpeed     = AI_SPEED_BASE;
    lastTime    = performance.now();
    requestAnimationFrame(gameLoop);
  }

  function endGame() {
    state = 'gameover';
  }

  /* ── Main loop ──────────────────────────────── */
  function gameLoop(now) {
    if (state !== 'playing') {
      drawScreen();
      return;
    }

    const dt = now - lastTime;
    lastTime = now;

    update(dt);
    drawScreen();

    requestAnimationFrame(gameLoop);
  }

  function update(dt) {
    // Timer
    timerAccum += dt;
    if (timerAccum >= 1000) {
      timerAccum -= 1000;
      timeLeft--;
      // AI gets faster as time progresses
      aiSpeed = Math.max(350, AI_SPEED_BASE - (GAME_DURATION - timeLeft) * 30);
      if (timeLeft <= 0) {
        timeLeft = 0;
        endGame();
        return;
      }
    }

    // Spawn food
    foodAccum += dt;
    if (foodAccum >= FOOD_INTERVAL) {
      foodAccum -= FOOD_INTERVAL;
      spawnFood();
    }

    // AI auto-clicks
    aiAccum += dt;
    if (aiAccum >= aiSpeed) {
      aiAccum -= aiSpeed;
      aiClickFood();
    }

    // Update food positions (gentle bob)
    const t = performance.now() / 1000;
    foodItems.forEach(f => {
      f.bobOffset = Math.sin(t * 2 + f.phase) * 5;
    });

    // Age out food
    for (let i = foodItems.length - 1; i >= 0; i--) {
      foodItems[i].age += dt;
      if (foodItems[i].age > 4000) {
        foodItems.splice(i, 1);
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x  += p.vx * dt / 1000;
      p.y  += p.vy * dt / 1000;
      p.vy += 200 * dt / 1000; // gravity
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Update float texts
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y    -= 60 * dt / 1000;
      ft.life -= dt;
      ft.alpha = ft.life / ft.maxLife;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
  }

  /* ── Food spawning ──────────────────────────── */
  function spawnFood() {
    const food    = FOODS[Math.floor(Math.random() * FOODS.length)];
    const side    = Math.random() < 0.5 ? 'player' : 'ai';
    const halfW   = CANVAS_W / 2;
    const margin  = 60;
    const radius  = 30 + Math.random() * 14;

    let x, y;
    if (side === 'player') {
      x = margin + Math.random() * (halfW - margin * 2);
    } else {
      x = halfW + margin + Math.random() * (halfW - margin * 2);
    }
    y = 110 + Math.random() * (CANVAS_H - 180);

    foodItems.push({
      id:     foodIdCounter++,
      emoji:  food.emoji,
      label:  food.label,
      points: food.points,
      side,
      x, y,
      radius,
      phase:  Math.random() * Math.PI * 2,
      bobOffset: 0,
      age:    0,
      opacity: 1,
    });
  }

  /* ── Collecting food ────────────────────────── */
  function collectFood(f, index, who) {
    // Burst particles
    const color = who === 'player' ? PALETTE.playerAccent : PALETTE.aiAccent;
    for (let i = 0; i < 10; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 120;
      particles.push({
        x: f.x, y: f.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        color,
        radius: 3 + Math.random() * 4,
        life: 500 + Math.random() * 300,
      });
    }

    // Float text
    const label = who === 'player' ? `+${f.points} Ulam!` : `-${f.points}`;
    floatTexts.push({
      x: f.x, y: f.y - f.radius,
      text: label,
      color: who === 'player' ? PALETTE.playerAccent : PALETTE.aiAccent,
      life: 900,
      maxLife: 900,
      alpha: 1,
    });

    // Score
    if (who === 'player') playerScore += f.points;
    else                   aiScore    += f.points;

    foodItems.splice(index, 1);
  }

  /* ── AI logic ───────────────────────────────── */
  function aiClickFood() {
    const aiFoods = foodItems.filter(f => f.side === 'ai');
    if (!aiFoods.length) return;
    // AI picks a random food item on its side
    const pick = aiFoods[Math.floor(Math.random() * aiFoods.length)];
    const idx  = foodItems.indexOf(pick);
    if (idx !== -1) collectFood(pick, idx, 'ai');
  }

  /* ── Miss effect ────────────────────────────── */
  function spawnMissEffect(x, y) {
    floatTexts.push({
      x, y,
      text: 'Miss!',
      color: 'rgba(200,80,80,0.8)',
      life: 600,
      maxLife: 600,
      alpha: 1,
    });
  }

  /* ── Drawing ────────────────────────────────── */
  function drawScreen() {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (state === 'idle') {
      drawIdleScreen();
    } else if (state === 'playing') {
      drawPlayingScreen();
    } else if (state === 'gameover') {
      drawGameOverScreen();
    }
  }

  /* ── Idle screen ─────────────────────────────── */
  function drawIdleScreen() {
    // Background
    const bg = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    bg.addColorStop(0, '#0d0702');
    bg.addColorStop(1, '#1a0e05');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Banana leaf divider style
    drawDividerLine();

    // Title
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 56px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUGBOG KAINAN', CANVAS_W / 2, 160);

    ctx.fillStyle = PALETTE.brownLight;
    ctx.font = 'italic 18px "Lora", serif';
    ctx.fillText('Out-click the bot. Out-eat the competition.', CANVAS_W / 2, 200);

    // Rules
    ctx.fillStyle = PALETTE.brownMid;
    ctx.font = '15px "Barlow Condensed", sans-serif';
    ctx.letterSpacing = '0.05em';
    ctx.fillText('CLICK THE FOOD ON YOUR SIDE (LEFT) AS FAST AS POSSIBLE', CANVAS_W / 2, 250);
    ctx.fillText('THE AI DEFENDS THE RIGHT SIDE — WHOEVER EATS MORE IN 30s WINS', CANVAS_W / 2, 275);

    // Left / Right labels
    drawSideLabels();

    // Play button
    drawButton(CANVAS_W / 2, 360, 200, 54, 'TAP TO START', PALETTE.gold, '#0d0702');

    // Decorative food emojis
    ctx.font = '40px serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = 0.3;
    const deco = ['🍚','🍖','🦐','🐟','🥩','🥘'];
    deco.forEach((em, i) => {
      const angle = (i / deco.length) * Math.PI * 2 + (performance.now() / 8000);
      const rx = CANVAS_W / 2 + Math.cos(angle) * 180;
      const ry = CANVAS_H / 2 + Math.sin(angle) * 80 + 20;
      ctx.fillText(em, rx, ry);
    });
    ctx.globalAlpha = 1;
  }

  /* ── Playing screen ──────────────────────────── */
  function drawPlayingScreen() {
    // Background halves
    const leftBg = ctx.createLinearGradient(0, 0, CANVAS_W / 2, 0);
    leftBg.addColorStop(0, '#0d1a08');
    leftBg.addColorStop(1, '#131f0a');
    ctx.fillStyle = leftBg;
    ctx.fillRect(0, 0, CANVAS_W / 2, CANVAS_H);

    const rightBg = ctx.createLinearGradient(CANVAS_W / 2, 0, CANVAS_W, 0);
    rightBg.addColorStop(0, '#1a0808');
    rightBg.addColorStop(1, '#0d0505');
    ctx.fillStyle = rightBg;
    ctx.fillRect(CANVAS_W / 2, 0, CANVAS_W / 2, CANVAS_H);

    // Divider
    drawDividerLine();

    // HUD
    drawHUD();

    // Side labels
    drawSideLabels();

    // Food items
    foodItems.forEach(f => drawFood(f));

    // Particles
    particles.forEach(p => drawParticle(p));

    // Float texts
    floatTexts.forEach(ft => drawFloatText(ft));
  }

  /* ── Game over screen ──────────────────────────── */
  function drawGameOverScreen() {
    // Background
    ctx.fillStyle = '#0d0702';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Overlay gradient
    const overlay = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 0, CANVAS_W / 2, CANVAS_H / 2, 400);
    overlay.addColorStop(0, 'rgba(42,21,5,0.9)');
    overlay.addColorStop(1, 'rgba(13,7,2,0.98)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    drawDividerLine();

    // Result
    const playerWon = playerScore > aiScore;
    const tie       = playerScore === aiScore;

    let headline, sub, color;
    if (tie) {
      headline = "PATAS! IT\'S A TIE!";
      sub      = "Sabay kumain — walang panalo, walang talo.";
      color    = PALETTE.gold;
    } else if (playerWon) {
      headline = "NANALO KA! 🎉";
      sub      = "Certified Chibugbog Champion. Order mo na ang Boodle Fight!";
      color    = PALETTE.playerAccent;
    } else {
      headline = "NATALO KA 😤";
      sub      = "The bot out-ate you. Order Lechon Paksiw and try again.";
      color    = PALETTE.aiAccent;
    }

    ctx.fillStyle = color;
    ctx.font = 'bold 58px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(headline, CANVAS_W / 2, 140);

    ctx.fillStyle = PALETTE.brownLight;
    ctx.font = 'italic 17px "Lora", serif';
    ctx.fillText(sub, CANVAS_W / 2, 180);

    // Scores
    drawScoreBox(CANVAS_W / 4,     CANVAS_H / 2 - 20, playerScore, 'IKAW', PALETTE.playerAccent, playerWon && !tie);
    drawScoreBox(CANVAS_W * 3 / 4, CANVAS_H / 2 - 20, aiScore,    'BOT',  PALETTE.aiAccent,     !playerWon && !tie);

    // VS text
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 28px "Bebas Neue", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', CANVAS_W / 2, CANVAS_H / 2 + 10);

    // Replay button
    drawButton(CANVAS_W / 2, CANVAS_H - 80, 220, 52, 'LARO ULIT!', PALETTE.gold, '#0d0702');

    ctx.fillStyle = PALETTE.brownMid;
    ctx.font = '13px "Barlow Condensed", sans-serif';
    ctx.fillText('TAP ANYWHERE TO PLAY AGAIN', CANVAS_W / 2, CANVAS_H - 40);
  }

  /* ── Draw helpers ───────────────────────────── */
  function drawDividerLine() {
    ctx.save();
    const grad = ctx.createLinearGradient(CANVAS_W / 2, 0, CANVAS_W / 2, CANVAS_H);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(0.2, PALETTE.gold);
    grad.addColorStop(0.8, PALETTE.gold);
    grad.addColorStop(1, 'transparent');
    ctx.strokeStyle = grad;
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(CANVAS_W / 2, 0);
    ctx.lineTo(CANVAS_W / 2, CANVAS_H);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawSideLabels() {
    ctx.save();
    ctx.textAlign = 'center';

    // Player side
    ctx.fillStyle = PALETTE.playerAccent;
    ctx.font = 'bold 13px "Barlow Condensed", sans-serif';
    ctx.fillText('⬅ YOUR SIDE — CLICK HERE', CANVAS_W / 4, CANVAS_H - 18);

    // AI side
    ctx.fillStyle = PALETTE.aiAccent;
    ctx.fillText('BOT\'S SIDE ➡', CANVAS_W * 3 / 4, CANVAS_H - 18);

    ctx.restore();
  }

  function drawHUD() {
    ctx.save();
    ctx.textAlign = 'center';

    // Background strip
    ctx.fillStyle = 'rgba(13,7,2,0.85)';
    ctx.fillRect(0, 0, CANVAS_W, 56);

    // Player score
    ctx.fillStyle = PALETTE.playerAccent;
    ctx.font = 'bold 28px "Bebas Neue", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`IKAW: ${playerScore}`, 16, 38);

    // AI score
    ctx.fillStyle = PALETTE.aiAccent;
    ctx.textAlign = 'right';
    ctx.fillText(`BOT: ${aiScore}`, CANVAS_W - 16, 38);

    // Timer center
    const urgency  = timeLeft <= 10;
    ctx.fillStyle  = urgency ? PALETTE.aiAccent : PALETTE.gold;
    ctx.font       = `bold ${urgency ? '34' : '30'}px "Bebas Neue", sans-serif`;
    ctx.textAlign  = 'center';
    ctx.fillText(`${timeLeft}s`, CANVAS_W / 2, 38);

    ctx.restore();
  }

  function drawFood(f) {
    ctx.save();
    const y = f.y + f.bobOffset;

    // Fade out if old
    const ageRatio = f.age / 4000;
    ctx.globalAlpha = ageRatio > 0.75 ? 1 - (ageRatio - 0.75) * 4 : 1;

    // Glow halo
    const glowColor = f.side === 'player' ? 'rgba(109,187,48,0.15)' : 'rgba(232,64,64,0.15)';
    const glow = ctx.createRadialGradient(f.x, y, 0, f.x, y, f.radius + 12);
    glow.addColorStop(0, glowColor);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(f.x, y, f.radius + 12, 0, Math.PI * 2);
    ctx.fill();

    // Plate circle
    ctx.fillStyle = f.side === 'player'
      ? 'rgba(30,60,12,0.65)'
      : 'rgba(60,12,12,0.65)';
    ctx.beginPath();
    ctx.arc(f.x, y, f.radius, 0, Math.PI * 2);
    ctx.fill();

    // Border
    ctx.strokeStyle = f.side === 'player' ? PALETTE.playerAccent : PALETTE.aiAccent;
    ctx.lineWidth   = 2;
    ctx.globalAlpha *= 0.7;
    ctx.stroke();
    ctx.globalAlpha = ctx.globalAlpha / 0.7;

    // Emoji
    ctx.font        = `${f.radius * 1.2}px serif`;
    ctx.textAlign   = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.emoji, f.x, y);

    // Points hint
    ctx.font      = 'bold 11px "Barlow Condensed", sans-serif';
    ctx.fillStyle = PALETTE.gold;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`+${f.points}`, f.x, y + f.radius + 14);

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawParticle(p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / 800);
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFloatText(ft) {
    ctx.save();
    ctx.globalAlpha  = ft.alpha;
    ctx.fillStyle    = ft.color;
    ctx.font         = 'bold 20px "Bebas Neue", sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  function drawButton(cx, cy, w, h, label, bg, fg) {
    ctx.save();
    const x = cx - w / 2;
    const y = cy - h / 2;

    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = fg;
    ctx.font      = `bold 22px "Bebas Neue", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);

    ctx.restore();
  }

  function drawScoreBox(cx, cy, score, label, color, winner) {
    ctx.save();
    const boxW = 180;
    const boxH = 100;

    // Box bg
    ctx.fillStyle = winner ? `${color}22` : 'rgba(20,10,3,0.7)';
    ctx.fillRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);
    ctx.strokeStyle = winner ? color : 'rgba(100,60,20,0.4)';
    ctx.lineWidth   = winner ? 2.5 : 1;
    ctx.strokeRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH);

    // Label
    ctx.fillStyle   = PALETTE.brownMid;
    ctx.font        = '14px "Barlow Condensed", sans-serif';
    ctx.textAlign   = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, cx, cy - boxH / 2 + 10);

    // Score
    ctx.fillStyle    = color;
    ctx.font         = `bold 52px "Bebas Neue", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(score, cx, cy + 8);

    if (winner) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font      = '13px "Barlow Condensed", sans-serif';
      ctx.textBaseline = 'bottom';
      ctx.fillText('★ WINNER ★', cx, cy + boxH / 2 - 8);
    }

    ctx.restore();
  }

  /* ── Init: draw idle screen ─────────────────── */
  drawScreen();

})();
