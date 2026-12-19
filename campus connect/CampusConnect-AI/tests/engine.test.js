/*
 * CampusConnect AI — engine unit tests (Node.js built-in test runner, no dependencies)
 * Run:  node --test tests/engine.test.js
 */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Engine = require("../frontend/js/engine.js");
const KB = Engine.knowledge;

const fresh = () => Engine.createBot();

/* ---------- 1. The 15 queries required by the assignment ---------- */
const REQUIRED = [
  ["Hello", "greeting"],
  ["What is this chatbot?", "about_bot"],
  ["How can I apply for admission?", "admission_process"],
  ["What documents are required for admission?", "admission_documents"],
  ["How do semester examinations work?", "exam_semester"],
  ["How can I check my results?", "exam_results"],
  ["What engineering departments are available?", "dept_general"],
  ["Tell me about college events", "events_general"],
  ["Does the college have a library?", "facilities_library"],
  ["Are laboratories available?", "facilities_labs"],
  ["What is the attendance requirement?", "faq_attendance"],
  ["How can I participate in workshops?", "events_participate"],
  ["Can you help me with academic information?", "academic_info"],
  ["Tell me something about the college.", "college_info"],
  ["Random unsupported query", null] // must trigger the fallback
];

REQUIRED.forEach(([query, expected], i) => {
  test(`required query ${i + 1}: "${query}" -> ${expected || "fallback"}`, () => {
    const r = fresh().reply(query);
    assert.ok(r.title && r.title.length > 0, "reply must have a title");
    assert.ok(r.intro && r.intro.length > 0, "reply must have text");
    if (expected === null) {
      assert.equal(r.type, "fallback");
      assert.ok(r.chips.length >= 3, "fallback must suggest supported questions");
    } else {
      assert.equal(r.intent, expected);
      assert.notEqual(r.type, "fallback");
    }
  });
});

/* ---------- 2. Sample questions and every suggestion chip ---------- */
test("there are at least 15 sample questions covering all six categories", () => {
  assert.ok(KB.sampleQuestions.length >= 15);
  const cats = new Set(KB.sampleQuestions.map((q) => q.category));
  KB.categories.forEach((c) => assert.ok(cats.has(c.id), "missing category " + c.id));
});

test("every sample question resolves to its declared intent", () => {
  KB.sampleQuestions.forEach((q) => {
    const r = Engine.detectIntent(q.text);
    assert.equal(r.intent && r.intent.id, q.intent, `"${q.text}"`);
  });
});

test("every chip, welcome card and category starter produces a real answer (no fallback)", () => {
  const texts = new Set();
  KB.intents.forEach((i) => {
    (i.response.chips || []).forEach((c) => texts.add(c));
    if (i.more) (i.more.chips || []).forEach((c) => texts.add(c));
  });
  KB.categories.forEach((c) => texts.add(c.starter));
  KB.welcomeQuestions.forEach((q) => texts.add(q.text));
  KB.fallback.chips.forEach((c) => texts.add(c));
  texts.forEach((t) => {
    const r = fresh().reply(t);
    assert.notEqual(r.type, "fallback", `chip leads to fallback: "${t}"`);
  });
});

/* ---------- 3. Knowledge-base quality rules ---------- */
test("every intent has a title, intro, and at least one keyword", () => {
  KB.intents.forEach((i) => {
    assert.ok(i.keywords.length > 0, i.id);
    assert.ok(i.response.title, i.id + " title");
    assert.ok(i.response.intro, i.id + " intro");
  });
});

test("no invented links, URLs or phone numbers appear in any response", () => {
  const blob = JSON.stringify(KB.intents.map((i) => [i.response, i.more]));
  assert.ok(!/https?:\/\//i.test(blob), "found a URL");
  assert.ok(!/www\./i.test(blob), "found a web address");
  assert.ok(!/\b\d{10}\b/.test(blob), "found a phone-like number");
});

test("answers about official matters tell students to verify with the college", () => {
  ["admission_process", "exam_semester", "faq_attendance", "dept_general", "facilities_library"].forEach((id) => {
    const intent = KB.intents.find((i) => i.id === id);
    const text = JSON.stringify(intent.response);
    assert.match(text, /verify|official|Ask|Contact/i, id);
  });
});

/* ---------- 4. Robustness: never crash, never blank ---------- */
test("empty and whitespace input returns an 'empty' reply without crashing", () => {
  ["", "   ", "\n\t", null, undefined].forEach((v) => {
    const r = fresh().reply(v);
    assert.equal(r.type, "empty");
    assert.ok(r.intro.length > 0);
  });
});

test("odd inputs are handled and always produce non-blank output", () => {
  const odd = [
    "<script>alert(1)</script>",
    "???", "!!!!", "😀😀😀", "你好", "नमस्ते", "a".repeat(10000), "x ".repeat(3000),
    "'; DROP TABLE students; --", 12345, {}, [], true
  ];
  odd.forEach((v) => {
    const r = fresh().reply(v);
    assert.ok(["fallback", "answer", "greeting", "menu", "thanks", "goodbye", "empty"].includes(r.type));
    assert.ok((r.title + r.intro).length > 0);
  });
});

test("unsupported queries trigger the fallback with suggestions", () => {
  [
    "Random unsupported query", "What is the capital of France?", "asdfghjkl", "Who won the cricket match yesterday?",
    "Tell me a joke", "What is the weather today?", "Book me a flight to Delhi", "xyz"
  ].forEach((q) => {
    const r = fresh().reply(q);
    assert.equal(r.type, "fallback", q);
    assert.ok(r.chips.length >= 3 && r.sections.length > 0, q);
  });
});

test("repeated fallbacks escalate their wording instead of repeating forever", () => {
  const bot = fresh();
  const a = bot.reply("blah blah one");
  const b = bot.reply("blah blah two");
  const c = bot.reply("blah blah three");
  assert.notEqual(a.intro, b.intro);
  assert.notEqual(b.intro, c.intro);
});

/* ---------- 5. Matching quality ---------- */
test("matching is case-, punctuation- and plural-insensitive", () => {
  ["LIBRARY??", "library", "libraries", "Is there a Library!!!"].forEach((q) => {
    assert.equal(fresh().reply(q).intent, "facilities_library", q);
  });
});

test("small typos are tolerated", () => {
  assert.equal(fresh().reply("is there a librery").intent, "facilities_library");
  assert.equal(fresh().reply("are laboratry facilities good").intent, "facilities_labs");
});

test("greeting words inside a longer question do not hijack the intent", () => {
  assert.equal(fresh().reply("Hi, how can I apply for admission?").intent, "admission_process");
});

test("phrasing variations map to the right intent", () => {
  const cases = {
    "what papers do I need to carry for verification?": "admission_documents",
    "can I check my marksheet online": "exam_results",
    "what happens if my attendance is low": "faq_attendance",
    "is there wifi on campus": "facilities_wifi",
    "tell me about hostel": "facilities_hostel_transport",
    "which clubs should I join": "events_clubs",
    "when is the last date to apply": "admission_dates",
    "how do I get my id card": "faq_student_services",
    "what are the fees": "admission_fees",
    "I want to know about mechanical engineering": "dept_core"
  };
  Object.entries(cases).forEach(([q, id]) => assert.equal(fresh().reply(q).intent, id, q));
});

/* ---------- 6. Conversation flow and context ---------- */
test("every answer asks whether the user needs further assistance", () => {
  const r = fresh().reply("How do I apply for admission?");
  assert.equal(r.closing, true);
  assert.equal(r.closingText, KB.closing);
  assert.ok(r.chips.includes("No, that's all"));
});

test("'yes' after 'anything else?' opens the topic menu", () => {
  const bot = fresh();
  bot.reply("Does the college have a library?");
  const r = bot.reply("yes");
  assert.equal(r.type, "menu");
  assert.ok(r.chips.length >= 6);
});

test("'no' and 'No, that's all' end the conversation politely", () => {
  const a = fresh(); a.reply("Are laboratories available?");
  assert.equal(a.reply("no").type, "goodbye");
  const b = fresh(); b.reply("Are laboratories available?");
  assert.equal(b.reply("No, that's all").type, "goodbye");
});

test("'tell me more' continues the current topic", () => {
  const bot = fresh();
  bot.reply("How can I apply for admission?");
  const r = bot.reply("tell me more");
  assert.equal(r.intent, "admission_process");
  assert.equal(r.title, "Admission tips");
});

test("'tell me more' on a topic without extra detail offers related questions", () => {
  const bot = fresh();
  bot.reply("Is there a canteen on campus?");
  const r = bot.reply("more");
  assert.equal(r.title, "More on this topic");
  assert.ok(r.chips.length >= 2);
});

test("'more' with no earlier topic shows the menu instead of failing", () => {
  assert.equal(fresh().reply("more").type, "menu");
});

test("thanks and goodbye are recognised", () => {
  assert.equal(fresh().reply("thank you so much").type, "thanks");
  assert.equal(fresh().reply("bye").type, "goodbye");
});

test("conversation history is kept and reset() clears it", () => {
  const bot = fresh();
  bot.reply("Hello");
  bot.reply("Tell me about college events");
  assert.equal(bot.getHistory().length, 4);
  assert.equal(bot.getState().turns, 2);
  bot.reset();
  assert.equal(bot.getHistory().length, 0);
  assert.equal(bot.getState().turns, 0);
  assert.equal(bot.getState().lastIntent, null);
});

test("state can be saved and restored (used for the session history)", () => {
  const a = fresh();
  a.reply("How can I apply for admission?");
  const b = fresh();
  b.setState(a.getState());
  assert.equal(b.reply("more").title, "Admission tips");
});

test("replies are independent copies (mutating one does not corrupt the knowledge base)", () => {
  const bot = fresh();
  const r1 = bot.reply("How can I apply for admission?");
  r1.sections[0].items.length = 0;
  const r2 = fresh().reply("How can I apply for admission?");
  assert.ok(r2.sections[0].items.length > 3);
});
