/* D&D 5R first-visit choice: preference is UI-only, never part of character State. */
(function () {
  "use strict";
  var STORAGE_KEY = "dnd5r:first-visit:mode:v1";
  var memoryChoice = "";
  var waitingForRuleset = false;
  var params = new URLSearchParams(location.search);
  var fromAcademy = params.get("academy") === "1";
  var startGuided = !fromAcademy && params.get("view") === "creator" && params.get("guide") === "start";
  var fromRoster = !fromAcademy && params.get("view") === "sheet" && params.get("entry") === "roster";
  var fromReference = !fromAcademy && ["rules","spells","characters","adventures"].includes(params.get("view"));
  var deferredCreation = null;
  function referenceStep() {
    return typeof S !== "undefined" && [8,9,12,13].includes(S.step);
  }
  function creationStep() {
    return typeof S !== "undefined" && ((S.step >= 0 && S.step <= 6) || S.step === 14);
  }
  var rulesModal = document.getElementById("rulesetModal");
  var headerButton = document.getElementById("btnNewPlayerGuide");
  if (!rulesModal || !headerButton) return;
  function readChoice() {
    try { return localStorage.getItem(STORAGE_KEY) || memoryChoice; }
    catch (_) { return memoryChoice; }
  }
  function rememberChoice(choice) {
    memoryChoice = choice;
    try { localStorage.setItem(STORAGE_KEY, choice); } catch (_) {}
  }
  function edition() {
    try { return (typeof S !== "undefined" && S.ruleset === "2014") ? "2014" : "2024"; }
    catch (_) { return "2024"; }
  }
  function setGuide(action) {
    document.dispatchEvent(new CustomEvent("dnd5r:guide-control", { detail: { action: action } }));
  }
  var initial = document.getElementById("firstVisitModal");
  var menu = document.getElementById("firstVisitGuideMenu");
  var previousFocus = null;
  function focusWithin(dialog, selector) {
    var item = dialog.querySelector(selector);
    if (item) requestAnimationFrame(function () { item.focus(); });
  }
  function closeDialog(dialog) {
    dialog.classList.remove("open");
    dialog.setAttribute("aria-hidden", "true");
    if (previousFocus && previousFocus.isConnected) previousFocus.focus();
  }
  function showDialog(dialog, focusSelector) {
    previousFocus = document.activeElement;
    dialog.setAttribute("aria-hidden", "false");
    dialog.classList.add("open");
    focusWithin(dialog, focusSelector || "button");
  }
  function showRuleset() {
    waitingForRuleset = true;
    rulesModal.classList.add("open");
    var selected = rulesModal.querySelector('[data-ruleset="' + edition() + '"]');
    if (selected) requestAnimationFrame(function () { selected.focus(); });
  }
  function menuMessage(text) {
    var note = document.getElementById("firstVisitGuideMessage");
    if (note) note.textContent = text;
  }
  function openMenu(firstTime) {
    var quiz = document.getElementById("firstVisitOpenQuiz");
    var quizNote = document.getElementById("firstVisitQuizNote");
    var novice = readChoice() === "novice";
    var title = document.getElementById("firstVisitGuideTitle");
    if (title) title.textContent = firstTime ? "準備好開始冒險了嗎？" : "新手引導";
    if (quiz) quiz.hidden = edition() !== "2024";
    if (quizNote) quizNote.hidden = edition() === "2024";
    var close = document.getElementById("firstVisitCloseGuide");
    if (close) close.textContent = firstTime ? "直接建立角色" : "結束教學";
    menuMessage(firstTime
      ? (edition() === "2024"
        ? "建議先回答 10 題職業適性測驗，認識自己的玩法。也可以直接創角，提示會跟著操作步驟出現。"
        : "目前職業適性測驗依 2024 版設計。你可以直接使用 2014 規則創角，教學會跟著操作。")
      : (novice ? "收起引導可暫停。結束教學會保留角色與進度，隨時可從新手引導重開。" : "熟悉創角也能隨時開啟步驟提示。"));
    showDialog(menu, "#firstVisitStartGuide");
  }
  function activateGuide() {
    closeDialog(menu);
    setGuide("start");
    var panel = document.querySelector(".step-panel.active, .step-panel.current");
    if (panel) panel.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function stopGuide() {
    closeDialog(menu);
    setGuide("stop");
  }
  function finishRuleset() {
    if (!waitingForRuleset || rulesModal.classList.contains("open")) return;
    waitingForRuleset = false;
    if (startGuided) activateGuide();
    else if (readChoice() === "novice") openMenu(true);
    else setGuide("stop");
  }
  document.querySelectorAll("#rulesetModal [data-ruleset]").forEach(function (b) {
    // A reference-only visitor can inspect a different edition without being
    // thrown into the creator by the native reset. Never bypass a real role's confirmation.
    var returnStep = null;
    b.addEventListener("click", function () {
      returnStep = referenceStep() && !S.cls ? S.step : null;
    }, true);
    b.addEventListener("click", function () {
      if (returnStep !== null && !S.cls && S.ruleset === b.dataset.ruleset && !rulesModal.classList.contains("open") && S.step !== returnStep) go(returnStep);
      returnStep = null;
      setTimeout(finishRuleset, 0);
    });
  });
  document.getElementById("firstVisitBeginner").addEventListener("click", function () {
    rememberChoice("novice");
    closeDialog(initial);
    showRuleset();
  });
  document.getElementById("firstVisitExpert").addEventListener("click", function () {
    rememberChoice("expert");
    closeDialog(initial);
    setGuide("stop");
    showRuleset();
  });
  document.getElementById("firstVisitStartGuide").addEventListener("click", activateGuide);
  document.getElementById("firstVisitOpenQuiz").addEventListener("click", function () {
    closeDialog(menu);
    if (edition() === "2024") window.location.assign("./home.html?step=quiz.intro");
  });
  document.getElementById("firstVisitCloseGuide").addEventListener("click", function () {
    closeDialog(menu);
    /* At first run this means create without coaching; otherwise hide the tutorial. */
    stopGuide();
  });
  headerButton.addEventListener("click", function () { openMenu(false); });
  [initial, menu].forEach(function (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target !== dialog) return;
      if (dialog === menu) closeDialog(dialog);
      /* First-visit choice intentionally stays until an explicit selection. */
    });
  });
  document.addEventListener("keydown", function (event) {
    var open = initial.classList.contains("open") ? initial : menu.classList.contains("open") ? menu : null;
    if (!open) return;
    if (event.key === "Escape") {
      if (open === menu) { event.preventDefault(); closeDialog(menu); }
      return;
    }
    if (event.key !== "Tab") return;
    var candidates = Array.from(open.querySelectorAll("button:not([hidden]):not([disabled])"))
      .filter(function (b) { return b.offsetParent !== null; });
    if (!candidates.length) return;
    var first = candidates[0], last = candidates[candidates.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.DND5RFirstVisitGuide = {
    bootstrap: function (options) {
      if (fromRoster || (options && options.restored)) return true;
      if (fromAcademy) {
        /* Quiz return already carries a verified academy bridge route. */
        return true;
      }
      if (fromReference && referenceStep()) {
        deferredCreation = options || {};
        return true;
      }
      if (options && options.hasSaved) { showRuleset(); return true; }
      if (startGuided) { rememberChoice("novice"); showRuleset(); return true; }
      /* file:// has undefined localStorage persistence; keep offline preview compatible. */
      if (location.protocol === "file:") { showRuleset(); return true; }
      if (readChoice() === "novice" || readChoice() === "expert") showRuleset();
      else showDialog(initial, "#firstVisitBeginner");
      return true;
    },
    getMode: readChoice,
    reopen: function () { openMenu(false); }
  };
  // Delay creator-only prompts until the visitor actually chooses a creator tab.
  // Capture the existing button before native nav render replaces its DOM.
  document.addEventListener("click", function (event) {
    if (!deferredCreation || !event.target.closest("#stepNav button")) return;
    setTimeout(function () {
      if (!deferredCreation || !creationStep()) return;
      var options = deferredCreation;
      deferredCreation = null;
      if (!S.cls) window.DND5RFirstVisitGuide.bootstrap(options);
    }, 0);
  }, true);
  if (fromRoster) requestAnimationFrame(function () {
    var button = document.getElementById("btnRoster");
    var roster = document.getElementById("rosterModal");
    if (!button || !roster) return;
    button.click(); // Native read/import/cloud actions remain authoritative.
    if (!roster.classList.contains("open")) return;
    var hint = roster.querySelector(".mhint");
    if (hint) hint.textContent = "選擇要繼續的本機角色。如果角色在其他裝置，請匯入 JSON 備份或開啟雲端角色庫。不必先選規則版本。";
    var target = roster.querySelector("[data-load]:not([disabled])") || document.getElementById("actImport");
    if (target) target.focus();
  });
})();