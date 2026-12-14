/* D&D 5R first-visit choice: preference is UI-only, never part of character State. */
(function () {
  "use strict";
  var STORAGE_KEY = "dnd5r:first-visit:mode:v1";
  var memoryChoice = "";
  var waitingForRuleset = false;
  var params = new URLSearchParams(location.search);
  var fromAcademy = params.get("academy") === "1";
  var startGuided = !fromAcademy && params.get("view") === "creator" && params.get("guide") === "start";
  var fromPlay = !fromAcademy && params.get("view") === "play";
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
  function focusFirstRulesetChoice() {
    if (!startGuided || S.cls || !matchMedia("(max-width: 700px)").matches) return;
    var picker = rulesModal.querySelector(".ruleset-chooser");
    var standard = picker && picker.querySelector('[data-ruleset="2024"]');
    var note = rulesModal.querySelector(".modal > .mhint");
    var explanation = standard && standard.querySelector("span");
    if (!standard || !note || !explanation) return;
    var marker = document.createComment("original edition position");
    standard.before(marker);
    var styles = document.createElement("style");
    styles.textContent = '#rulesetModal[data-novice-editions="brief"] .ruleset-chooser > .ruleset-card:not([data-ruleset="2024"]){display:none} #rulesetModal[data-novice-editions="brief"] #rulesetStatus{display:none} #rulesetModal [data-novice-edition-more]{min-height:44px;text-align:left;justify-self:start}';
    rulesModal.append(styles);
    var more = document.createElement("button");
    more.type = "button"; more.dataset.noviceEditionMore = "";
    more.setAttribute("aria-expanded", "false");
    more.textContent = "團長指定了其他版本？";
    var beforeNote = note.textContent, beforeExplanation = explanation.textContent;
    picker.prepend(standard, more);
    rulesModal.dataset.noviceEditions = "brief";
    note.textContent = "團長沒指定版本？從 2024 原版開始。";
    explanation.textContent = "跟著引導建立第一個角色。";
    more.addEventListener("click", function () {
      var expand = rulesModal.dataset.noviceEditions === "brief";
      rulesModal.dataset.noviceEditions = expand ? "all" : "brief";
      more.setAttribute("aria-expanded", String(expand));
      more.textContent = expand ? "收起其他版本" : "團長指定了其他版本？";
    });
    var restore = new MutationObserver(function () {
      if (rulesModal.classList.contains("open")) return;
      restore.disconnect();
      marker.replaceWith(standard);
      more.remove(); styles.remove(); delete rulesModal.dataset.noviceEditions;
      note.textContent = beforeNote;
      explanation.textContent = beforeExplanation;
    });
    restore.observe(rulesModal, { attributes: true, attributeFilter: ["class"] });
  }
  function showRuleset() {
    waitingForRuleset = true;
    focusFirstRulesetChoice();
    rulesModal.classList.add("open");
    var selected = rulesModal.querySelector('[data-ruleset="' + edition() + '"]');
    if (selected) requestAnimationFrame(function () { selected.focus(); });
  }
  function menuMessage(text) {
    var note = document.getElementById("firstVisitGuideMessage");
    if (note) { note.textContent = text; note.hidden = !text; }
  }
  function openMenu(firstTime) {
    var quiz = document.getElementById("firstVisitOpenQuiz");
    var quizNote = document.getElementById("firstVisitQuizNote");
    var title = document.getElementById("firstVisitGuideTitle");
    if (title) title.textContent = "新手引導";
    if (quiz) quiz.hidden = edition() !== "2024";
    if (quizNote) quizNote.hidden = edition() === "2024";
    var close = document.getElementById("firstVisitCloseGuide");
    if (close) close.textContent = firstTime ? "不使用引導" : "結束教學";
    menuMessage(firstTime ? "" : "關閉引導不會刪除角色。");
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
  function openCreatorFromEmpty(button) {
    button.addEventListener("click", function (event) {
      event.stopImmediatePropagation();
      window.location.assign(readChoice() === "expert" ? "./index.html?view=creator" : "./index.html?view=creator&guide=start");
    }, true);
  }
  window.DND5RFirstVisitGuide = {
    bootstrap: function (options) {
      if (fromRoster || (options && options.restored)) return true;
      if (fromPlay && options && !options.hasSaved && !S.cls) {
        requestAnimationFrame(function () {
          var create = document.querySelector("#playStatusBody .ps-empty [data-ps-action=create]");
          if (!create || S.step !== 11) return;
          create.textContent = readChoice() === "expert" ? "建立角色" : "建立我的第一個角色";
          openCreatorFromEmpty(create);
          if (create.getBoundingClientRect().bottom > window.innerHeight) {
            create.scrollIntoView({ block: "center", behavior: "instant" });
          }
        });
        return true;
      }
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
    var fresh = !S.cls && !roster.querySelector(".roster-row");
    var create = fresh && document.getElementById("actNew");
    if (create) {
      create.style.minHeight = "44px";
      openCreatorFromEmpty(create);
    }
    var target = create || roster.querySelector("[data-load]:not([disabled])") || document.getElementById("actImport");
    if (target) target.focus();
  });
})();