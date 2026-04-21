/* ============================================================
   data.js — All static content and configuration
   No DOM access. No side effects. Pure data only.
   ============================================================ */

"use strict";


/* ── Skill Definitions ──────────────────────────────────────── */

/**
 * Each skill has:
 *   label  — display name
 *   color  — accent hex used in bars, dots, score fills
 */
const SKILL_META = {
  listening: { label: "Listening", color: "#38bdf8" },
  reading:   { label: "Reading",   color: "#a78bfa" },
  writing:   { label: "Writing",   color: "#fb923c" },
  speaking:  { label: "Speaking",  color: "#34d399" },
  vocab:     { label: "Vocabulary",color: "#fbbf24" },
};

/** Ordered array of skill keys — used for iteration */
const SKILLS = Object.keys(SKILL_META);


/* ── Task Definitions ───────────────────────────────────────── */

/**
 * Three tasks per skill. Each task:
 *   n — short name shown as the task title
 *   m — meta description (shown below the name)
 *   d — difficulty: "easy" | "med" | "hard"
 */
const TASKS = {
  listening: [
    { n: "Section 1–2 drill",    m: "Form-filling & MCQ focus",        d: "easy" },
    { n: "Section 3–4 academic", m: "Monologue & discussion",           d: "hard" },
    { n: "Note completion",      m: "Predict missing words first",      d: "med"  },
  ],
  reading: [
    { n: "Passage 1 — descriptive", m: "T/F/NG + matching headings",   d: "easy" },
    { n: "Passage 2 — analytical",  m: "Sentence completion + MCQ",    d: "med"  },
    { n: "Passage 3 — discursive",  m: "Matching information + MCQ",   d: "hard" },
  ],
  writing: [
    { n: "Task 1 — graph/chart",    m: "Overview + key features, 20 min",       d: "med"  },
    { n: "Task 2 — argument essay", m: "Intro + 2 body paras + conclusion",      d: "hard" },
    { n: "Lexical resource review", m: "Note band-specific vocabulary used",     d: "easy" },
  ],
  speaking: [
    { n: "Part 1 — personal Qs",  m: "Record 2 min, check fluency",            d: "easy" },
    { n: "Part 2 — cue card",     m: "1 min prep then 2 min speech",           d: "med"  },
    { n: "Part 3 — abstract Qs",  m: "Aim for complex grammatical structures", d: "hard" },
  ],
  vocab: [
    { n: "10 academic words (AWL)", m: "Learn + write example sentences",      d: "easy" },
    { n: "Collocations practice",   m: "5 sentences using new words",          d: "med"  },
    { n: "Error log review",        m: "Revisit previous day's mistakes",      d: "easy" },
  ],
};


/* ── Daily Study Tips ───────────────────────────────────────── */

/**
 * Rotates through tips based on the current day index.
 * One tip is shown per day at the top of the planner.
 */
const TIPS = [
  "Read questions before listening — it helps you stay ahead of the audio.",
  "Writing Task 1: always include an overview paragraph for a high band score.",
  "Speaking Part 2: jot 3 bullet points in prep time, not full sentences.",
  "Skim headings and first sentences of each paragraph to save time in Reading.",
  "Collocations score higher than isolated vocabulary words in Writing and Speaking.",
  "Predict the answer type (noun / number / verb) before each Listening gap.",
  "Task 2 essays: a clear position in the introduction earns Task Achievement marks.",
  "Use a variety of linking words — not just 'however' and 'furthermore'.",
  "Record your Speaking practice and listen back for fillers and hesitations.",
  "In Reading, Passage 3 is always hardest — save extra time for it.",
];


/* ── Constants ──────────────────────────────────────────────── */

const TOTAL_DAYS        = 34;

/** Tasks per day = skills × tasks-per-skill */
const TASKS_PER_DAY     = SKILLS.reduce((sum, s) => sum + TASKS[s].length, 0); // 15

/** Total completable tasks across the whole plan */
const TOTAL_TASKS       = TOTAL_DAYS * TASKS_PER_DAY; // 510
