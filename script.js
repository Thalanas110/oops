document.addEventListener("DOMContentLoaded", () => {
  let level = 1;
  let timeLeft = 5 * 60;
  let timerInterval = null;
  let rushTimer = null;
  let rushMode = false;
  let rushTimeLeft = 30;
  let currentSeq = [];
  let missingIndex = 0;
  let correctAnswer = 0;
  let score = 0;
  let bestScore = Number(localStorage.getItem("bestScore") || 0);
  let combo = 0;
  let hintsLeft = 3;

  const $ = (id) => document.getElementById(id);

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }

  function beep(freq = 440, duration = 100) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.value = 0.05;
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      setTimeout(() => {
        o.stop();
        ctx.close();
      }, duration);
    } catch (e) {
      // ignore
    }
  }

  function updateTimerBar() {
    const bar = $("timerBar");
    if (!bar) return;
    const total = rushMode ? 30 : 5 * 60;
    const current = rushMode ? rushTimeLeft : timeLeft;
    const pct = (current / total) * 100;
    bar.style.width = pct + "%";
  }

  function startNormalTimer() {
    clearInterval(timerInterval);
    const tt = $("timerText");
    if (tt) tt.textContent = formatTime(timeLeft);
    timerInterval = setInterval(() => {
      timeLeft--;
      if (tt) tt.textContent = formatTime(timeLeft);
      updateTimerBar();
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        showChalkMessage("⏰ Time's up!");
        resetGame();
      }
    }, 1000);
  }

  function startRushTimer() {
    clearInterval(rushTimer);
    rushTimeLeft = 30;
    const tt = $("timerText");
    if (tt) tt.textContent = `Rush: ${rushTimeLeft}s`;
    updateTimerBar();
    rushTimer = setInterval(() => {
      rushTimeLeft--;
      if (tt) tt.textContent = `Rush: ${rushTimeLeft}s`;
      updateTimerBar();
      if (rushTimeLeft <= 0) {
        clearInterval(rushTimer);
        rushMode = false;
        const btn = $("rushToggleBtn");
        if (btn) btn.textContent = "Switch to Rush Mode";
        showChalkMessage(`Rush Over! Final Score: ${score}`);
        if (tt) tt.textContent = formatTime(timeLeft);
        startNormalTimer();
      }
    }, 1000);
  }

  function generateSequence(a, c, m, seed) {
    const seq = [seed];
    for (let i = 0; i < 5; i++) seq.push((a * seq[i] + c) % m);
    return seq;
  }

  function newLevel() {
    const fb = $("feedback");
    if (fb) fb.textContent = "";
    const a = Math.floor(Math.random() * 5) + 2;
    const c = Math.floor(Math.random() * 5) + 1;
    const m = 40 + Math.floor(Math.random() * 60) + level * 2;
    const seed = Math.floor(Math.random() * 50) + 1;

    const seq = generateSequence(a, c, m, seed);
    const missing = Math.floor(Math.random() * seq.length);
    correctAnswer = seq[missing];
    missingIndex = missing;
    currentSeq = seq;

    const display = seq.map((v, i) => (i === missing ? "_" : v)).join("  ");
    const seqEl = $("sequence");
    if (seqEl) seqEl.textContent = display;
    const paramsEl = $("params");
    if (paramsEl) paramsEl.textContent = `a=${a}, c=${c}, m=${m}, seed=${seq[0]}`;
    const proc = $("process");
    if (proc) proc.style.display = "none";
  }

  function updateScore() {
    const sc = $("score");
    if (sc) sc.textContent = `Score: ${score} | Best: ${bestScore} | Combo: ${combo}`;
  }

  $("submitBtn").onclick = () => {
    const guessVal = $("guess") ? $("guess").value : "";
    const guess = parseInt(guessVal, 10);
    if (isNaN(guess)) return;
    if (guess === correctAnswer) {
      showChalkMessage("Alrighty next!! 🎉");
      beep(800, 120);
      score += 10;
      combo++;

      if (combo % 3 === 0) score += 5;
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("bestScore", bestScore);
      }

      if (!rushMode) {
        level++;
        const lev = $("level");
        if (lev) lev.textContent = level;
      }

      updateScore();
      setTimeout(() => {
        newLevel();
      }, 2000);
    } else {
      let diff = guess - correctAnswer;
      const fb = $("feedback");
      if (Math.abs(diff) <= 3 && diff !== 0) {
        if (fb) fb.textContent = "💫 So close!";
      } else if (diff < 0) {
        if (fb) fb.textContent = "🔽 Too low!";
      } else if (diff > 0) {
        if (fb) fb.textContent = "🔼 Too high!";
      }
      beep(200, 100);
      combo = 0;
      if (rushMode) score = Math.max(0, score - 3);
    }

    updateScore();
    if ($("guess")) $("guess").value = "";
  };

  $("hintBtn").onclick = () => {
    const fb = $("feedback");
    if (hintsLeft > 0) {
      hintsLeft--;
      const offset = Math.floor(Math.random() * 5) - 2;
      if (fb)
        fb.textContent = `💡 Hint (${hintsLeft} left): Around ${Math.max(
          0,
          correctAnswer + offset
        )}`;
    } else if (fb) fb.textContent = "No hints left!";
  };

  $("rushToggleBtn").onclick = () => {
    rushMode = !rushMode;
    const btn = $("rushToggleBtn");
    if (rushMode) {
      if (btn) btn.textContent = "Exit Rush Mode";
      clearInterval(timerInterval);
      startRushTimer();
      newLevel();
    } else {
      if (btn) btn.textContent = "Switch to Rush Mode";
      clearInterval(rushTimer);
      const tt = $("timerText");
      if (tt) tt.textContent = formatTime(timeLeft);
      startNormalTimer();
    }
  };

  $("showProcessBtn").onclick = () => {
    const proc = $("process");
    if (proc) {
      proc.style.display = "block";
      proc.textContent = "Formula: Xₙ₊₁ = (a×Xₙ + c) mod m";
    }
  };

  $("startBtn").onclick = () => {
    const cover = $("cover");
    const game = $("game");
    if (cover) cover.style.display = "none";
    if (game) game.style.display = "flex";
    resetGame();
  };

  function resetGame() {
    level = 1;
    timeLeft = 5 * 60;
    score = 0;
    combo = 0;
    hintsLeft = 3;
    rushMode = false;
    const btn = $("rushToggleBtn");
    if (btn) btn.textContent = "Switch to Rush Mode";
    const lev = $("level");
    if (lev) lev.textContent = level;
    updateScore();
    newLevel();
    startNormalTimer();
  }

  function showChalkMessage(text) {
    const msg = $("chalkMessage");
    if (!msg) return;
    msg.textContent = text;
    msg.classList.add("show");
    setTimeout(() => msg.classList.remove("show"), 2000);
  }
});


