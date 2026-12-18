"use strict";
var SQGame = (function () {
  var state = null;
  var timer = null;
  var timerStart = 0;
  var timerDuration = 0;
  var timerCallback = null;

  function init() {
    state = SQStore.load();
    SQStore.touchDay(state);
    SQStore.save(state);
    updateHUD();
  }

  function updateHUD() {
    var info = SQStore.levelInfo(state.xp);
    var hud = document.getElementById("hud");
    var hudLevel = document.getElementById("hud-level");
    var hudRank = document.getElementById("hud-rank");
    var hudXp = document.getElementById("hud-xp");
    var hudStreak = document.getElementById("hud-streak");
    var hudAvatar = document.getElementById("hud-avatar");
    var xpFill = document.getElementById("xp-fill");
    if (hud) hud.classList.remove("hidden");
    if (hudLevel) hudLevel.textContent = info.level;
    if (hudRank) hudRank.textContent = info.title;
    if (hudXp) hudXp.textContent = state.xp;
    if (hudStreak) hudStreak.textContent = state.streak;
    if (hudAvatar) hudAvatar.textContent = state.avatar;
    if (xpFill) xpFill.style.transform = "scaleX(" + (info.pct / 100) + ")";
  }

  function addXP(amount) {
    state.xp += amount;
    SQStore.save(state);
    updateHUD();
  }

  function recordAnswer(correct, responseTime) {
    state.totalAnswered++;
    if (correct) {
      state.totalCorrect++;
      state.streak++;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      var xpGain = 10 + Math.min(state.streak * 2, 20);
      if (responseTime < 3000) xpGain += 5;
      addXP(xpGain);
    } else {
      state.streak = 0;
    }
    SQStore.save(state);
  }

  function startTimer(seconds, callback) {
    timerDuration = seconds * 1000;
    timerStart = Date.now();
    timerCallback = callback;
    updateTimerDisplay();
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      var elapsed = Date.now() - timerStart;
      var remaining = Math.max(0, timerDuration - elapsed);
      updateTimerDisplay(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        if (timerCallback) timerCallback();
      }
    }, 100);
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function getTimerRemaining() {
    if (!timer) return 0;
    var elapsed = Date.now() - timerStart;
    return Math.max(0, timerDuration - elapsed);
  }

  function updateTimerDisplay(remaining) {
    if (remaining === undefined) remaining = getTimerRemaining();
    var sec = Math.ceil(remaining / 1000);
    var timerEl = document.getElementById("play-timer");
    if (timerEl) {
      timerEl.textContent = "⏱ " + sec;
      timerEl.classList.toggle("warn", sec <= 10);
    }
  }

  function getLevel() {
    return SQStore.levelInfo(state.xp);
  }

  function getState() {
    return state;
  }

  function checkBadges() {
    var newBadges = [];
    var badges = state.badges || [];
    function addBadge(id) {
      if (badges.indexOf(id) < 0) {
        badges.push(id);
        newBadges.push(id);
      }
    }
    if (state.totalCorrect >= 1) addBadge("first_correct");
    if (state.totalCorrect >= 100) addBadge("century");
    if (state.totalCorrect >= 50) addBadge("half_century");
    if (state.bestStreak >= 3) addBadge("streak3");
    if (state.bestStreak >= 5) addBadge("streak5");
    if (state.bestStreak >= 10) addBadge("streak10");
    if (state.xp >= 100) addBadge("xp100");
    if (state.xp >= 500) addBadge("xp500");
    if (state.xp >= 1000) addBadge("xp1000");
    if (state.totalAnswered >= 50) addBadge("player_50");
    if (state.totalAnswered >= 100) addBadge("player_100");
    var level = getLevel().level;
    if (level >= 5) addBadge("level5");
    if (level >= 10) addBadge("level10");
    if (level >= 25) addBadge("level25");
    if (level >= 50) addBadge("level50");
    if (newBadges.length > 0) {
      SQStore.save(state);
      updateHUD();
    }
    return newBadges;
  }

  function getBadges() {
    return state.badges || [];
  }

  function setAvatar(emoji) {
    state.avatar = emoji;
    SQStore.save(state);
    updateHUD();
  }

  function getAvatar() {
    return state.avatar || "🚀";
  }

  function setState(s) {
    state = s;
    SQStore.save(state);
    updateHUD();
  }

  return {
    init: init, updateHUD: updateHUD, addXP: addXP,
    recordAnswer: recordAnswer, startTimer: startTimer,
    stopTimer: stopTimer, getTimerRemaining: getTimerRemaining,
    getLevel: getLevel, getState: getState,
    checkBadges: checkBadges, getBadges: getBadges,
    setAvatar: setAvatar, getAvatar: getAvatar, setState: setState
  };
})();
