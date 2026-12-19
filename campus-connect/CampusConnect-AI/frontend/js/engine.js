/*
 * CampusConnect AI — Conversation Engine
 * ---------------------------------------------------------------------------
 * A small, dependency-free, rule-based NLU engine. It works in the browser
 * (exposes window.CampusEngine) and in Node.js (module.exports) so the exact
 * same code is unit-tested and shipped.
 *
 * Pipeline for every user message:
 *   1. Sanitise      -> trim, cap length, never throw on odd input
 *   2. Context rules -> "yes" / "no" after "anything else?", "more", etc.
 *   3. Normalise     -> lower-case, strip punctuation, light stemming
 *   4. Score intents -> weighted keyword + phrase matching (with typo tolerance)
 *   5. Decide        -> best score >= THRESHOLD ? answer : fallback
 *   6. Build reply   -> structured object that the UI renders
 */
(function (root) {
  "use strict";

  var KB =
    typeof require === "function" && typeof module !== "undefined" && module.exports
      ? require("./knowledge.js")
      : root.CampusKnowledge;

  var THRESHOLD = 2; // minimum score for an intent to be accepted
  var MAX_INPUT = 500; // characters kept from a user message
  var CONTEXT_BOOST = 0.25; // tiny nudge towards the topic currently discussed

  /* ------------------------------------------------------------------ *
   * Text helpers
   * ------------------------------------------------------------------ */

  /** Lower-case, remove apostrophes and punctuation, collapse spaces. */
  function normalize(text) {
    return String(text)
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/['\u2019`]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Very small stemmer so "exams", "laboratories", "applying" match their base
   * forms. The SAME function is applied to user text and to keywords, so the
   * results only need to be consistent, not linguistically perfect.
   */
  function stem(word) {
    if (word.length <= 3) return word;
    if (/ies$/.test(word)) return word.slice(0, -3) + "y";
    if (/sses$/.test(word)) return word.slice(0, -2);
    if (/ing$/.test(word) && word.length > 5) return word.slice(0, -3);
    if (/(x|ch|sh|ss)es$/.test(word) && word.length > 4) return word.slice(0, -2);
    if (/s$/.test(word) && !/(ss|us)$/.test(word)) return word.slice(0, -1);
    return word;
  }

  function tokenize(text) {
    var norm = normalize(text);
    return norm ? norm.split(" ").map(stem) : [];
  }

  /** Edit distance with an early exit once it exceeds `max`. */
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      var rowMin = cur[0];
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ------------------------------------------------------------------ *
   * Index: parse the keyword strings once at start-up
   * ------------------------------------------------------------------ */

  var intentsById = {};
  var index = KB.intents.map(function (intent) {
    intentsById[intent.id] = intent;
    var keywords = intent.keywords.map(function (raw) {
      var cut = raw.lastIndexOf(":");
      var hasWeight = cut > -1 && /^\d+(\.\d+)?$/.test(raw.slice(cut + 1));
      var text = hasWeight ? raw.slice(0, cut) : raw;
      var weight = hasWeight ? parseFloat(raw.slice(cut + 1)) : 2;
      var tokens = tokenize(text);
      return { tokens: tokens, phrase: tokens.join(" "), weight: weight, single: tokens.length === 1 };
    });
    return { intent: intent, keywords: keywords };
  });

  /* ------------------------------------------------------------------ *
   * Intent detection
   * ------------------------------------------------------------------ */

  /**
   * Score every intent against the message.
   * @param {string} text        raw user message
   * @param {string} [category]  topic currently being discussed (context boost)
   * @returns {{intent: object|null, score: number, ranking: Array}}
   */
  function detectIntent(text, category) {
    var tokens = tokenize(text);
    if (!tokens.length) return { intent: null, score: 0, ranking: [] };
    var padded = " " + tokens.join(" ") + " ";
    var ranking = [];

    index.forEach(function (entry) {
      var intent = entry.intent;
      if (intent.maxTokens && tokens.length > intent.maxTokens) return;
      var score = 0;
      var matched = [];

      entry.keywords.forEach(function (kw) {
        if (padded.indexOf(" " + kw.phrase + " ") > -1) {
          score += kw.weight;
          matched.push(kw.phrase);
        } else if (kw.single && kw.phrase.length >= 5) {
          // typo tolerance, e.g. "librery" -> "library"
          var maxEdit = kw.phrase.length >= 9 ? 2 : 1;
          for (var i = 0; i < tokens.length; i++) {
            var t = tokens[i];
            if (t.length >= 5 && t.charAt(0) === kw.phrase.charAt(0) && editDistance(t, kw.phrase, maxEdit) <= maxEdit) {
              score += kw.weight * 0.7;
              matched.push(kw.phrase + "~");
              break;
            }
          }
        }
      });

      if (score > 0 && category && intent.category === category) score += CONTEXT_BOOST;
      if (score > 0) ranking.push({ id: intent.id, score: score, matched: matched });
    });

    // Stable sort: higher score first; on ties the intent listed first in the KB wins.
    ranking = ranking
      .map(function (r, i) { r.order = i; return r; })
      .sort(function (a, b) { return b.score - a.score || a.order - b.order; });

    var best = ranking[0];
    if (!best || best.score < THRESHOLD) return { intent: null, score: best ? best.score : 0, ranking: ranking };
    return { intent: intentsById[best.id], score: best.score, ranking: ranking };
  }

  /* ------------------------------------------------------------------ *
   * Reply construction
   * ------------------------------------------------------------------ */

  var YES_RE = /^(yes|yeah|yep|yup|sure|ok|okay|please|y|definitely|of course|go ahead|yes please|sure thing|why not)$/;
  var NO_RE = /^(no|nope|nah|n|not now|nothing|nothing more|all good|im good|i am good|no im good|no i am good|no thanks|no thank you)$/;
  var MORE_RE = /^(more|tell me more|more details?|more info|more information|elaborate|explain more|go on|continue|details|explain further|can you explain more|more tips)$/;

  /**
   * Turn a knowledge-base response into the structured reply object the UI renders.
   * `opts.closing` decides whether the "anything else?" question is attached.
   */
  function buildReply(type, intentId, category, response, opts) {
    opts = opts || {};
    var chips = (response.chips || []).slice();
    var closing = !!opts.closing;
    if (closing) chips.push("No, that's all");
    return {
      type: type,
      intent: intentId,
      category: category,
      confidence: opts.confidence || 0,
      label: response.label || null,
      title: response.title || "",
      intro: opts.intro || response.intro || "",
      sections: clone(response.sections || []),
      note: response.note || null,
      closing: closing,
      closingText: closing ? opts.closingText || KB.closing : null,
      chips: chips
    };
  }

  /** The fallback reply: polite, never blank, always suggests supported topics. */
  function buildFallback(streak) {
    var variants = KB.fallback.variants;
    var intro = streak >= 2 ? KB.fallback.repeated : variants[(streak === 0 ? 0 : 1) % variants.length];
    return buildReply(
      "fallback",
      null,
      "general",
      {
        title: "I didn't quite catch that",
        intro: intro,
        sections: [
          {
            heading: "You can ask me about",
            items: [
              "Admissions: procedure, eligibility and documents.",
              "Examinations: internals, semester exams and results.",
              "Departments and engineering branches.",
              "Events, workshops and clubs.",
              "Campus facilities such as the library and labs.",
              "Student FAQs: attendance, assignments and support."
            ]
          }
        ],
        note: null,
        chips: KB.fallback.chips
      },
      { closing: true, closingText: "Would you like to try one of these topics instead?" }
    );
  }

  /* ------------------------------------------------------------------ *
   * Bot factory — holds the conversation state for one chat session
   * ------------------------------------------------------------------ */

  function createBot() {
    var state;
    var history;

    function reset() {
      state = { lastIntent: null, lastCategory: null, awaitingMore: false, fallbackStreak: 0, turns: 0 };
      history = [];
    }
    reset();

    /** Record the outcome of a turn and update the conversation state. */
    function finish(userText, reply) {
      state.turns += 1;
      state.awaitingMore = !!reply.closing;
      if (reply.type === "fallback") {
        state.fallbackStreak += 1;
      } else {
        state.fallbackStreak = 0;
        if (reply.type === "answer") {
          state.lastIntent = reply.intent;
          state.lastCategory = reply.category;
        }
      }
      history.push({ role: "user", text: userText });
      history.push({ role: "bot", text: reply.title, intent: reply.intent, type: reply.type });
      return reply;
    }

    function helpReply(intro) {
      var help = intentsById.help;
      return buildReply("menu", "help", "general", help.response, { intro: intro });
    }

    /**
     * Main entry point. Always returns a reply object (never throws, never blank).
     * @param {*} input raw user message
     */
    function reply(input) {
      try {
        var raw = typeof input === "string" ? input : input == null ? "" : String(input);
        var text = raw.trim().slice(0, MAX_INPUT);

        if (!text) {
          return { type: "empty", intent: null, category: null, title: "", intro: "Please type a question first.", sections: [], note: null, closing: false, chips: [] };
        }

        var norm = normalize(text);
        var shortMessage = norm.split(" ").length <= 5;

        // --- Context rules (conversation flow: "Anything else?" -> yes / no) ---
        if (state.awaitingMore && YES_RE.test(norm)) {
          return finish(text, helpReply("Great, here are the topics I can help with. Pick one or type your own question:"));
        }
        if (state.awaitingMore && NO_RE.test(norm)) {
          var bye = intentsById.goodbye;
          return finish(text, buildReply("goodbye", bye.id, bye.category, bye.response));
        }

        // --- "Tell me more" follow-up about the last topic ---
        if (shortMessage && MORE_RE.test(norm)) {
          var last = state.lastIntent ? intentsById[state.lastIntent] : null;
          if (!last) {
            return finish(text, helpReply("Tell me a topic and I'll go into more detail. Here is what I can help with:"));
          }
          if (last.more) {
            return finish(text, buildReply("answer", last.id, last.category, last.more, { closing: true, confidence: 1 }));
          }
          var related = KB.sampleQuestions
            .filter(function (q) { return q.category === last.category && q.intent !== last.id; })
            .slice(0, 4)
            .map(function (q) { return q.text; });
          return finish(
            text,
            buildReply(
              "answer",
              last.id,
              last.category,
              {
                label: null,
                title: "More on this topic",
                intro: "That covers the main points for this topic. These related questions may help:",
                sections: [],
                note: null,
                chips: related
              },
              { closing: true, confidence: 1 }
            )
          );
        }

        // --- Normal intent detection ---
        var result = detectIntent(text, state.lastCategory);
        if (!result.intent) {
          return finish(text, buildFallback(state.fallbackStreak));
        }

        var intent = result.intent;
        var confidence = Math.min(1, result.score / 8);
        var kind = intent.kind || "answer";
        var type = kind === "answer" ? "answer" : kind;
        var closing = kind === "answer" || kind === "thanks";
        return finish(
          text,
          buildReply(type, intent.id, intent.category, intent.response, { closing: closing, confidence: confidence })
        );
      } catch (err) {
        // Last line of defence: the chatbot must never crash or go blank.
        return buildFallback(0);
      }
    }

    return {
      reply: reply,
      reset: reset,
      getHistory: function () { return history.slice(); },
      getState: function () { return clone(state); },
      setState: function (s) {
        if (s && typeof s === "object") {
          state = {
            lastIntent: s.lastIntent || null,
            lastCategory: s.lastCategory || null,
            awaitingMore: !!s.awaitingMore,
            fallbackStreak: s.fallbackStreak | 0,
            turns: s.turns | 0
          };
        }
      }
    };
  }

  var api = {
    createBot: createBot,
    detectIntent: detectIntent,
    normalize: normalize,
    stem: stem,
    tokenize: tokenize,
    THRESHOLD: THRESHOLD,
    knowledge: KB
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.CampusEngine = api;
  }
})(typeof self !== "undefined" ? self : this);
