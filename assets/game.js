(() => {
  "use strict";

  const DURATION = 30;
  const STORAGE_KEY = "boss-gaze-black-unlocked";

  const NORMAL_PHRASES = ["進捗どう？", "今どこまで？", "ちょっと聞いていい？"];
  const BLACK_PHRASES = [
    "今日中で",
    "上長も見てる",
    "共有スレ見た？",
    "まだ？",
    "夕方までに",
  ];

  const MODES = {
    normal: {
      id: "normal",
      label: "通常",
      phrases: NORMAL_PHRASES,
      spawnMin: 0.72,
      spawnMax: 1.15,
      fallMin: 145,
      fallMax: 230,
      tagline: "進捗は、あとで",
    },
    black: {
      id: "black",
      label: "ブラック",
      phrases: BLACK_PHRASES,
      spawnMin: 0.32,
      spawnMax: 0.58,
      fallMin: 230,
      fallMax: 360,
      tagline: "進捗は、昨日まで",
    },
  };

  const app = document.getElementById("app");
  const stage = document.getElementById("stage");
  const playerEl = document.getElementById("player");
  const hud = document.getElementById("hud");
  const timerEl = document.getElementById("timer");
  const dodgedEl = document.getElementById("dodged");
  const modeChip = document.getElementById("modeChip");
  const touchControls = document.getElementById("touchControls");
  const titlePanel = document.getElementById("titlePanel");
  const resultPanel = document.getElementById("resultPanel");
  const btnStart = document.getElementById("btnStart");
  const btnBlack = document.getElementById("btnBlack");
  const btnRetry = document.getElementById("btnRetry");
  const btnTitle = document.getElementById("btnTitle");
  const btnBlackFromResult = document.getElementById("btnBlackFromResult");
  const btnLeft = document.getElementById("btnLeft");
  const btnRight = document.getElementById("btnRight");
  const resultKicker = document.getElementById("resultKicker");
  const resultTitle = document.getElementById("resultTitle");
  const resultLine = document.getElementById("resultLine");
  const statTime = document.getElementById("statTime");
  const statDodged = document.getElementById("statDodged");
  const unlockNote = document.getElementById("unlockNote");
  const taglineEl = document.querySelector(".tagline");

  const state = {
    mode: "normal",
    playing: false,
    unlocked: false,
    playerX: 0.5,
    keys: { left: false, right: false },
    touch: { left: false, right: false },
    bubbles: [],
    dodged: 0,
    elapsed: 0,
    nextSpawn: 0,
    raf: 0,
    lastTs: 0,
  };

  function loadUnlock() {
    try {
      state.unlocked = localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      state.unlocked = false;
    }
  }

  function saveUnlock() {
    state.unlocked = true;
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  function syncUnlockButtons() {
    btnBlack.hidden = !state.unlocked;
    btnBlackFromResult.hidden = !state.unlocked;
  }

  function setMode(modeId) {
    state.mode = modeId;
    app.dataset.mode = modeId;
    modeChip.textContent = MODES[modeId].label;
    if (taglineEl) {
      taglineEl.textContent = MODES[modeId].tagline;
    }
  }

  function stageSize() {
    return {
      w: stage.clientWidth || app.clientWidth,
      h: stage.clientHeight || app.clientHeight,
    };
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(list) {
    return list[(Math.random() * list.length) | 0];
  }

  function placePlayer() {
    const { w } = stageSize();
    const px = clamp(state.playerX, 0.08, 0.92) * w;
    playerEl.style.left = `${px}px`;
  }

  function clearBubbles() {
    for (const b of state.bubbles) {
      b.el.remove();
    }
    state.bubbles = [];
  }

  function spawnBubble() {
    const mode = MODES[state.mode];
    const { w } = stageSize();
    const el = document.createElement("div");
    el.className = "bubble";
    el.textContent = pick(mode.phrases);
      const x = rand(0.18, 0.82) * w;
    el.style.left = `${x}px`;
    el.style.top = "-48px";
    stage.appendChild(el);

    // Measure after insert for collision box
    const rect = el.getBoundingClientRect();
    state.bubbles.push({
      el,
      x,
      y: -48,
      w: rect.width,
      h: rect.height,
      speed: rand(mode.fallMin, mode.fallMax),
      scored: false,
    });
  }

  function playerRect() {
    const { w, h } = stageSize();
    const pw = 40;
    const ph = 52;
    const cx = state.playerX * w;
    const bottom = h * 0.18 + 14;
    return {
      left: cx - pw / 2,
      right: cx + pw / 2,
      top: h - bottom - ph,
      bottom: h - bottom,
    };
  }

  function bubbleRect(b) {
    return {
      left: b.x - b.w / 2,
      right: b.x + b.w / 2,
      top: b.y,
      bottom: b.y + b.h,
    };
  }

  function overlaps(a, b) {
    // Slightly forgiving hitbox for mobile fairness
    const pad = 4;
    return !(
      a.right - pad < b.left + pad ||
      a.left + pad > b.right - pad ||
      a.bottom - pad < b.top + pad ||
      a.top + pad > b.bottom - pad
    );
  }

  function showTitle() {
    cancelAnimationFrame(state.raf);
    state.playing = false;
    clearBubbles();
    hud.hidden = true;
    touchControls.hidden = true;
    resultPanel.hidden = true;
    titlePanel.hidden = false;
    playerEl.hidden = true;
    syncUnlockButtons();
  }

  function showResult(cleared) {
    cancelAnimationFrame(state.raf);
    state.playing = false;
    hud.hidden = true;
    touchControls.hidden = true;
    titlePanel.hidden = true;
    resultPanel.hidden = false;
    playerEl.classList.toggle("hit", !cleared);

    const survived = Math.min(state.elapsed, DURATION);
    statTime.textContent = survived.toFixed(1);
    statDodged.textContent = String(state.dodged);

    if (cleared) {
      resultKicker.textContent = "クリア";
      resultTitle.textContent =
        state.mode === "black" ? "催促をやり過ごした" : "今日は逃げ切った";
      resultLine.textContent =
        state.mode === "black"
          ? "残業灯の下でも、視線をかわした。"
          : "進捗の話は「あとで」で通った。";
      unlockNote.hidden = state.mode !== "normal";
      if (state.mode === "normal") {
        saveUnlock();
        syncUnlockButtons();
      }
    } else {
      resultKicker.textContent = "ヒット…";
      resultTitle.textContent =
        state.mode === "black" ? "共有スレに見つかった" : "進捗どう？に捕まった";
      resultLine.textContent = "会議が一つ増えた気がする。";
      unlockNote.hidden = true;
    }
  }

  function startGame(modeId) {
    setMode(modeId);
    clearBubbles();
    state.playing = true;
    state.dodged = 0;
    state.elapsed = 0;
    state.nextSpawn = 0.35;
    state.playerX = 0.5;
    state.keys.left = false;
    state.keys.right = false;
    state.touch.left = false;
    state.touch.right = false;
    state.lastTs = 0;

    titlePanel.hidden = true;
    resultPanel.hidden = true;
    hud.hidden = false;
    touchControls.hidden = false;
    playerEl.hidden = false;
    playerEl.classList.remove("hit");
    dodgedEl.textContent = "0";
    timerEl.textContent = DURATION.toFixed(1);
    placePlayer();

    state.raf = requestAnimationFrame(loop);
  }

  function loop(ts) {
    if (!state.playing) return;
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;

    const mode = MODES[state.mode];
    const movingLeft = state.keys.left || state.touch.left;
    const movingRight = state.keys.right || state.touch.right;
    const speed = state.mode === "black" ? 0.95 : 0.78;
    if (movingLeft && !movingRight) state.playerX -= speed * dt;
    if (movingRight && !movingLeft) state.playerX += speed * dt;
    state.playerX = clamp(state.playerX, 0.08, 0.92);
    placePlayer();

    state.elapsed += dt;
    const remain = Math.max(0, DURATION - state.elapsed);
    timerEl.textContent = remain.toFixed(1);

    state.nextSpawn -= dt;
    if (state.nextSpawn <= 0) {
      spawnBubble();
      state.nextSpawn = rand(mode.spawnMin, mode.spawnMax);
    }

    const { h } = stageSize();
    const pRect = playerRect();

    for (let i = state.bubbles.length - 1; i >= 0; i -= 1) {
      const b = state.bubbles[i];
      b.y += b.speed * dt;
      b.el.style.top = `${b.y}px`;

      if (!b.scored && overlaps(pRect, bubbleRect(b))) {
        showResult(false);
        return;
      }

      if (!b.scored && b.y > h * 0.78) {
        b.scored = true;
        state.dodged += 1;
        dodgedEl.textContent = String(state.dodged);
      }

      if (b.y > h + 40) {
        b.el.remove();
        state.bubbles.splice(i, 1);
      }
    }

    if (state.elapsed >= DURATION) {
      showResult(true);
      return;
    }

    state.raf = requestAnimationFrame(loop);
  }

  function bindHold(button, side) {
    const down = (e) => {
      e.preventDefault();
      state.touch[side] = true;
    };
    const up = (e) => {
      e.preventDefault();
      state.touch[side] = false;
    };
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointerleave", up);
    button.addEventListener("pointercancel", up);
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      state.keys.left = true;
      e.preventDefault();
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      state.keys.right = true;
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      state.keys.left = false;
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      state.keys.right = false;
    }
  });

  window.addEventListener("blur", () => {
    state.keys.left = false;
    state.keys.right = false;
    state.touch.left = false;
    state.touch.right = false;
  });

  window.addEventListener("resize", () => {
    if (state.playing) placePlayer();
  });

  bindHold(btnLeft, "left");
  bindHold(btnRight, "right");

  btnStart.addEventListener("click", () => startGame("normal"));
  btnBlack.addEventListener("click", () => startGame("black"));
  btnRetry.addEventListener("click", () => startGame(state.mode));
  btnTitle.addEventListener("click", showTitle);
  btnBlackFromResult.addEventListener("click", () => startGame("black"));

  loadUnlock();
  setMode("normal");
  syncUnlockButtons();
  showTitle();
})();
