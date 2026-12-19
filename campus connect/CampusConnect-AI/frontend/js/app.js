/*
 * CampusConnect AI — UI controller
 * ---------------------------------------------------------------------------
 * Connects the DOM to the engine (js/engine.js). Responsibilities:
 *   - build the welcome screen, topic rail and mobile topic strip from the KB
 *   - send messages (button, Enter key, suggestion chips, topic buttons)
 *   - show a typing indicator, render structured bot replies, timestamps
 *   - keep the conversation history for the session (sessionStorage)
 *   - clear / reset the conversation
 *
 * SECURITY: every piece of text is inserted with textContent, never innerHTML,
 * so user input can never inject markup. No keys or credentials exist anywhere.
 */
(function () {
  "use strict";

  var KB = window.CampusKnowledge;
  var Engine = window.CampusEngine;
  if (!KB || !Engine) {
    var failMsg = document.getElementById("hint");
    if (failMsg) failMsg.textContent = "The chatbot could not start. Please reload the page.";
    return;
  }

  var bot = Engine.createBot();
  var STORAGE_KEY = "campusconnect.session.v1";

  /* ---------------- DOM references ---------------- */
  var $thread = document.getElementById("thread");
  var $messages = document.getElementById("messages");
  var $welcome = document.getElementById("welcome");
  var $form = document.getElementById("composer");
  var $input = document.getElementById("message-input");
  var $hint = document.getElementById("hint");
  var $clear = document.getElementById("clear-btn");

  var DEFAULT_HINT = "Press Enter to send. Your chat stays in this browser tab only.";
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var entries = []; // session history: {role, text | reply, ts}
  var queue = Promise.resolve(); // makes sure replies appear in order
  var generation = 0; // bumped on "Clear chat" so late replies are dropped

  /* ---------------- Small helpers ---------------- */

  /** Create an element with optional class and text (text is always escaped). */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    } catch (e) {
      return "";
    }
  }

  function scrollToEnd() {
    $thread.scrollTo({ top: $thread.scrollHeight, behavior: reducedMotion ? "auto" : "smooth" });
  }

  function setHint(text, isWarning) {
    $hint.textContent = text;
    $hint.classList.toggle("warn", !!isWarning);
  }

  /* ---------------- Static icons (constant strings, not user data) ---------------- */
  var ICONS = {
    admission: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
    exam: '<path d="M9 3h6v3H9z"/><path d="M7 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-1"/><path d="M9 14l2 2 4-4"/>',
    department: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
    events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    facilities: '<path d="M4 21V8l8-5 8 5v13"/><path d="M9 21v-6h6v6"/><path d="M3 21h18"/>',
    faq: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.7"/><path d="M12 16.5h.01"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>'
  };

  function icon(name, size) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    if (size) { svg.setAttribute("width", size); svg.setAttribute("height", size); }
    svg.innerHTML = ICONS[name] || "";
    return svg;
  }

  function categoryById(id) {
    for (var i = 0; i < KB.categories.length; i++) if (KB.categories[i].id === id) return KB.categories[i];
    return null;
  }

  /* ---------------- Build static UI from the knowledge base ---------------- */

  function buildWelcome() {
    document.getElementById("welcome-title").textContent = KB.welcome.title;
    document.getElementById("welcome-intro").textContent = KB.welcome.intro;
    document.getElementById("welcome-note").textContent = KB.welcome.note;

    var list = document.getElementById("welcome-cards");
    KB.welcomeQuestions.forEach(function (q) {
      var cat = categoryById(q.category);
      var li = el("li");
      var btn = el("button", "card-btn");
      btn.type = "button";
      btn.setAttribute("data-ask", q.text);
      var tile = el("span", "icon-tile");
      tile.appendChild(icon(cat.icon));
      btn.appendChild(tile);
      var text = el("span", "card-text");
      text.appendChild(el("span", "card-cat", cat.label));
      text.appendChild(el("span", "card-q", q.text));
      btn.appendChild(text);
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function buildTopicRail() {
    var nav = document.getElementById("topics");
    KB.categories.forEach(function (cat, i) {
      var details = el("details", "topic-group");
      if (i === 0) details.open = true;

      var summary = el("summary");
      var tile = el("span", "icon-tile");
      tile.appendChild(icon(cat.icon));
      summary.appendChild(tile);
      summary.appendChild(el("span", null, cat.label));
      var chev = icon("chevron", 16);
      chev.setAttribute("class", "chev");
      summary.appendChild(chev);
      details.appendChild(summary);

      var ul = el("ul", "topic-list");
      KB.sampleQuestions
        .filter(function (q) { return q.category === cat.id; })
        .forEach(function (q) {
          var li = el("li");
          var b = el("button", null, q.text);
          b.type = "button";
          b.setAttribute("data-ask", q.text);
          li.appendChild(b);
          ul.appendChild(li);
        });
      details.appendChild(ul);
      nav.appendChild(details);
    });
  }

  function buildTopicStrip() {
    var strip = document.getElementById("topic-strip");
    KB.categories.forEach(function (cat) {
      var b = el("button", "strip-chip");
      b.type = "button";
      b.setAttribute("data-ask", cat.starter);
      b.appendChild(icon(cat.icon));
      b.appendChild(el("span", null, cat.label));
      strip.appendChild(b);
    });
  }

  /* ---------------- Rendering messages ---------------- */

  function botAvatar() {
    var wrap = el("div", "avatar");
    wrap.innerHTML = '<svg width="32" height="32" aria-hidden="true"><use href="#logo-mark"/></svg>';
    return wrap;
  }

  /** Build the content of a bot bubble from a structured reply. */
  function renderBotBubble(reply, withChips) {
    var bubble = el("div", "bubble");

    if (reply.label && KB.labels[reply.label]) {
      bubble.appendChild(el("span", "badge" + (reply.label === "sample" ? " badge--sample" : ""), KB.labels[reply.label]));
    }
    if (reply.title) bubble.appendChild(el("p", "msg-title", reply.title));
    if (reply.intro) bubble.appendChild(el("p", null, reply.intro));

    (reply.sections || []).forEach(function (sec) {
      if (sec.heading) bubble.appendChild(el("p", "sec-title", sec.heading));
      var list = el(sec.ordered ? "ol" : "ul");
      (sec.items || []).forEach(function (item) { list.appendChild(el("li", null, item)); });
      bubble.appendChild(list);
    });

    if (reply.note) bubble.appendChild(el("p", "note", reply.note));
    if (reply.closing && reply.closingText) bubble.appendChild(el("p", "closing", reply.closingText));

    if (withChips && reply.chips && reply.chips.length) {
      var chips = el("div", "chips");
      chips.setAttribute("role", "group");
      chips.setAttribute("aria-label", "Suggested replies");
      reply.chips.forEach(function (text) {
        var c = el("button", "chip" + (text === "No, that's all" ? " chip--quiet" : ""), text);
        c.type = "button";
        c.setAttribute("data-ask", text);
        chips.appendChild(c);
      });
      bubble.appendChild(chips);
    }
    return bubble;
  }

  /** Append one message to the thread. */
  function appendMessage(role, payload, ts, opts) {
    opts = opts || {};
    var li = el("li", "msg msg--" + role + (opts.animate ? " enter" : ""));
    var stack = el("div", "stack");

    if (role === "bot") {
      li.appendChild(botAvatar());
      stack.appendChild(renderBotBubble(payload, opts.chips));
    } else {
      stack.appendChild(el("div", "bubble", payload));
    }

    var time = el("time", "meta", formatTime(ts));
    time.setAttribute("datetime", ts);
    stack.appendChild(time);
    li.appendChild(stack);
    $messages.appendChild(li);
    return li;
  }

  /** Only the newest bot message keeps its suggestion chips. */
  function removeOldChips() {
    var old = $messages.querySelectorAll(".chips");
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
  }

  var typingNode = null;
  function showTyping() {
    hideTyping();
    typingNode = el("li", "msg msg--bot typing enter");
    typingNode.appendChild(botAvatar());
    var stack = el("div", "stack");
    var bubble = el("div", "bubble");
    bubble.appendChild(el("span", "sr-only", "CampusConnect AI is typing"));
    for (var i = 0; i < 3; i++) bubble.appendChild(el("span", "d"));
    stack.appendChild(bubble);
    typingNode.appendChild(stack);
    $messages.appendChild(typingNode);
    scrollToEnd();
  }
  function hideTyping() {
    if (typingNode && typingNode.parentNode) typingNode.parentNode.removeChild(typingNode);
    typingNode = null;
  }

  /* ---------------- Session history (sessionStorage) ---------------- */

  function persist() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, entries: entries, state: bot.getState() }));
    } catch (e) { /* storage may be unavailable (private mode); chat still works */ }
  }

  function restore() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || data.v !== 1 || !Array.isArray(data.entries) || !data.entries.length) return;
      entries = data.entries;
      bot.setState(data.state);
      $welcome.hidden = true;
      var lastBot = -1;
      entries.forEach(function (e, i) { if (e.role === "bot") lastBot = i; });
      entries.forEach(function (e, i) {
        if (e.role === "user") appendMessage("user", e.text, e.ts);
        else appendMessage("bot", e.reply, e.ts, { chips: i === lastBot });
      });
      $thread.scrollTop = $thread.scrollHeight;
    } catch (e) {
      entries = [];
      try { sessionStorage.removeItem(STORAGE_KEY); } catch (e2) { /* ignore */ }
    }
  }

  /* ---------------- Conversation turn ---------------- */

  function typingDelay(reply) {
    if (reducedMotion) return 250;
    var size = (reply.intro || "").length + (reply.sections || []).length * 40;
    return Math.min(1100, 450 + size * 1.2);
  }

  function handleTurn(text, myGeneration) {
    $welcome.hidden = true;
    var userTs = new Date().toISOString();
    entries.push({ role: "user", text: text, ts: userTs });
    appendMessage("user", text, userTs, { animate: true });
    showTyping();

    var reply = bot.reply(text); // never throws; always returns a reply object
    return wait(typingDelay(reply)).then(function () {
      if (myGeneration !== generation) return; // chat was cleared meanwhile
      hideTyping();
      removeOldChips();
      var ts = new Date().toISOString();
      entries.push({ role: "bot", reply: reply, ts: ts });
      appendMessage("bot", reply, ts, { chips: true, animate: true });
      persist();
      scrollToEnd();
    });
  }

  /** Public send path used by the form, chips, cards and topic buttons. */
  function send(rawText) {
    var text = String(rawText == null ? "" : rawText).trim();
    if (!text) {
      // Empty input: do nothing except guide the user.
      $form.classList.add("invalid");
      setHint("Please type a question before sending.", true);
      $input.setAttribute("aria-invalid", "true");
      $input.focus();
      return;
    }
    clearInvalid();
    var myGeneration = generation;
    queue = queue.then(function () { return handleTurn(text, myGeneration); }).catch(function () {
      // A rendering problem must never freeze the chat.
      hideTyping();
    });
  }

  function clearInvalid() {
    $form.classList.remove("invalid");
    $input.removeAttribute("aria-invalid");
    if ($hint.classList.contains("warn")) setHint(DEFAULT_HINT, false);
  }

  function clearChat() {
    generation += 1;
    queue = Promise.resolve();
    bot.reset();
    entries = [];
    hideTyping();
    $messages.textContent = "";
    $welcome.hidden = false;
    $thread.scrollTop = 0;
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    clearInvalid();
    setHint("Conversation cleared. Ask a new question or pick a suggestion.", false);
    $input.value = "";
    $input.focus();
  }

  /* ---------------- Events ---------------- */

  $form.addEventListener("submit", function (ev) {
    ev.preventDefault(); // Enter key and the Send button both land here
    var value = $input.value;
    if (value.trim()) $input.value = "";
    send(value);
  });

  $input.addEventListener("input", function () { if ($input.value) clearInvalid(); });
  $input.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") { $input.value = ""; clearInvalid(); }
  });

  // One delegated listener handles every suggestion: welcome cards, chips, topic list, mobile strip.
  document.addEventListener("click", function (ev) {
    var target = ev.target.closest ? ev.target.closest("[data-ask]") : null;
    if (!target) return;
    send(target.getAttribute("data-ask"));
    if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) $input.focus();
  });

  $clear.addEventListener("click", clearChat);

  /* ---------------- Start ---------------- */
  buildWelcome();
  buildTopicRail();
  buildTopicStrip();
  restore();
})();
