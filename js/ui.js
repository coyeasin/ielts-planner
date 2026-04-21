/* ============================================================
   ui.js — All DOM rendering functions
   Reads from Storage and data.js. Never writes to Storage.
   App.js is the only file that writes.
   ============================================================ */

"use strict";

const UI = (() => {

  /* ── Cached DOM references ──────────────────────────────── */
  const $ = id => document.getElementById(id);


  /* ── Helpers ────────────────────────────────────────────── */

  /**
   * Count how many tasks are done for a given day (all skills).
   */
  function dayDoneCount(day) {
    return SKILLS.reduce((total, skill) => {
      return total + TASKS[skill].filter((_, i) => Storage.isTaskDone(day, skill, i)).length;
    }, 0);
  }

  /**
   * Count done tasks for a specific day + skill combination.
   */
  function skillDoneCount(day, skill) {
    return TASKS[skill].filter((_, i) => Storage.isTaskDone(day, skill, i)).length;
  }


  /* ── Header ─────────────────────────────────────────────── */

  /**
   * Set today's date string in the hero header.
   */
  function renderDate() {
    $("heroDate").textContent = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year:    "numeric",
      month:   "long",
      day:     "numeric",
    });
  }

  /**
   * Update the exam countdown badge.
   * Shows "X days to your exam" or "Exam day — good luck!"
   */
  function renderExamBadge() {
    const { examDate } = Storage.get();
    if (!examDate) return;

    const diff = Math.ceil((new Date(examDate) - new Date()) / 86_400_000);
    $("examBadge").textContent = diff > 0
      ? `${diff} days to your exam`
      : "Exam day — good luck!";
  }


  /* ── Summary Stats ──────────────────────────────────────── */

  /**
   * Recalculate and render all 4 stat cards:
   * overall %, days completed, streak, days left.
   */
  function renderStats(currentDay) {
    // Overall progress
    const totalDone = Object.values(Storage.get().done).filter(Boolean).length;
    $("s-pct").textContent   = Math.round(totalDone / TOTAL_TASKS * 100) + "%";
    $("s-tasks").textContent = `${totalDone} / ${TOTAL_TASKS}`;

    // Days fully completed
    const completedDays = Array.from({ length: TOTAL_DAYS }, (_, i) => i)
      .filter(d => dayDoneCount(d) === TASKS_PER_DAY && dayDoneCount(d) > 0)
      .length;
    $("s-days").textContent = completedDays;

    // Current streak (consecutive fully-done days ending at currentDay)
    let streak = 0;
    for (let d = currentDay; d >= 0; d--) {
      if (dayDoneCount(d) === TASKS_PER_DAY && dayDoneCount(d) > 0) streak++;
      else break;
    }
    $("s-streak").textContent     = streak;
    $("s-streak-sub").textContent = streak > 3 ? "on fire!" : streak > 0 ? "keep going!" : "start today!";

    // Days until exam
    const { examDate } = Storage.get();
    if (examDate) {
      const diff = Math.ceil((new Date(examDate) - new Date()) / 86_400_000);
      $("s-left").textContent = Math.max(0, diff);
    }
  }


  /* ── Daily Tip ──────────────────────────────────────────── */

  /**
   * Show a rotating tip based on the current day.
   */
  function renderTip(currentDay) {
    const tip = TIPS[currentDay % TIPS.length];
    $("tipBar").innerHTML = `
      <div class="tip-bar">
        💡 <strong>Tip:</strong> ${tip}
      </div>`;
  }


  /* ── Week Navigation ────────────────────────────────────── */

  /**
   * Render week-tab buttons (W1 … W5).
   * Highlights the week containing currentDay.
   */
  function renderWeekRow(currentDay, onWeekClick) {
    const el = $("weekRow");
    el.innerHTML = "";

    const totalWeeks = Math.ceil(TOTAL_DAYS / 7);

    for (let w = 0; w < totalWeeks; w++) {
      const btn = document.createElement("button");
      btn.className = "wk-btn" + (Math.floor(currentDay / 7) === w ? " active" : "");
      btn.textContent = "W" + (w + 1);
      btn.setAttribute("aria-label", `Week ${w + 1}`);
      btn.onclick = () => onWeekClick(w * 7);
      el.appendChild(btn);
    }
  }


  /* ── Day Grid ───────────────────────────────────────────── */

  /**
   * Render the 7-cell day grid for the current week.
   * Each cell shows the day number + 5 skill-completion dots.
   */
  function renderDayGrid(currentDay, onDayClick) {
    const el = $("dayGrid");
    el.innerHTML = "";

    const weekStart = Math.floor(currentDay / 7) * 7;

    for (let d = weekStart; d < Math.min(weekStart + 7, TOTAL_DAYS); d++) {
      const done  = dayDoneCount(d);
      const isFull    = done === TASKS_PER_DAY && done > 0;
      const isPartial = done > 0 && !isFull;

      const cell = document.createElement("div");
      cell.className = [
        "day-cell",
        d === currentDay ? "active"  : "",
        isFull           ? "full"    : "",
        isPartial        ? "partial" : "",
      ].filter(Boolean).join(" ");

      cell.setAttribute("role", "gridcell");
      cell.setAttribute("aria-label", `Day ${d + 1}, ${done} of ${TASKS_PER_DAY} tasks done`);

      // Day number
      const numEl = document.createElement("div");
      numEl.className = "day-num";
      numEl.textContent = d + 1;

      // Skill dots row
      const dotsEl = document.createElement("div");
      dotsEl.className = "dots";

      SKILLS.forEach(skill => {
        const dot = document.createElement("div");
        const skillDone    = TASKS[skill].every((_, i) => Storage.isTaskDone(d, skill, i));
        const skillPartial = TASKS[skill].some((_, i) => Storage.isTaskDone(d, skill, i));
        dot.className = "dot" + (skillDone ? " done" : skillPartial ? " partial" : "");
        dotsEl.appendChild(dot);
      });

      cell.appendChild(numEl);
      cell.appendChild(dotsEl);
      cell.onclick = () => onDayClick(d);
      el.appendChild(cell);
    }
  }


  /* ── Skill Filter Tabs ──────────────────────────────────── */

  /**
   * Render the skill filter tab row above the task list.
   * Shows count of done tasks per skill.
   */
  function renderSkillNav(currentDay, currentSkill, onSkillClick) {
    const el = $("skillNav");
    el.innerHTML = "";

    SKILLS.forEach(skill => {
      const done  = skillDoneCount(currentDay, skill);
      const total = TASKS[skill].length;

      const btn = document.createElement("button");
      btn.className = "sk-btn" + (skill === currentSkill ? " active" : "");
      btn.setAttribute("aria-pressed", skill === currentSkill);

      // Color dot + label + count
      btn.innerHTML = `
        <span class="sk-icon" style="background:${SKILL_META[skill].color}"></span>
        ${SKILL_META[skill].label}
        <span class="sk-count">${done}/${total}</span>`;

      btn.onclick = () => onSkillClick(skill);
      el.appendChild(btn);
    });
  }


  /* ── Task List ──────────────────────────────────────────── */

  /**
   * Render the task checklist for the active skill on the current day.
   * Each item is clickable to toggle completion.
   */
  function renderTaskList(currentDay, currentSkill, onTaskClick) {
    const el = $("taskList");
    el.innerHTML = "";

    // Update panel header counters
    const done  = dayDoneCount(currentDay);
    $("dayLabel").textContent   = `Day ${currentDay + 1}`;
    $("dayProgress").textContent = `${done} / ${TASKS_PER_DAY} tasks`;

    TASKS[currentSkill].forEach((task, i) => {
      const isDone = Storage.isTaskDone(currentDay, currentSkill, i);

      const li = document.createElement("li");
      li.className = "task-item" + (isDone ? " done-item" : "");
      li.style.animationDelay = (i * 0.06) + "s";
      li.setAttribute("role", "checkbox");
      li.setAttribute("aria-checked", isDone);

      li.innerHTML = `
        <div class="chk ${isDone ? "checked" : ""}">
          <div class="chk-inner"></div>
        </div>
        <div class="task-body">
          <div class="task-name ${isDone ? "struck" : ""}">${task.n}</div>
          <div class="task-meta">${task.m}</div>
          <span class="diff-badge d-${task.d}">${task.d}</span>
        </div>`;

      li.onclick = () => onTaskClick(i, li);
      el.appendChild(li);
    });
  }


  /* ── Progress Ring ──────────────────────────────────────── */

  /**
   * Update the SVG circular progress arc for the current day.
   * Arc color: blue < 50% → amber → green at 100%.
   */
  function renderRing(currentDay) {
    const done = dayDoneCount(currentDay);
    const pct  = Math.round(done / TASKS_PER_DAY * 100);

    // stroke-dasharray is circumference of r=42 circle: 2π×42 ≈ 264
    const offset = Math.round(264 - (264 * pct / 100));

    const arc = $("ringArc");
    arc.style.strokeDashoffset = offset;
    arc.setAttribute("stroke", pct === 100 ? "#22c55e" : pct > 50 ? "#f59e0b" : "#38bdf8");

    $("ringPct").textContent  = pct + "%";
    $("ringLabel").textContent = `Day ${currentDay + 1} progress`;
  }


  /* ── Skill Completion Bars ──────────────────────────────── */

  /**
   * Render colored progress bars for each skill on the current day.
   */
  function renderSkillBars(currentDay) {
    const el = $("skillBars");
    el.innerHTML = "";

    SKILLS.forEach(skill => {
      const done = skillDoneCount(currentDay, skill);
      const pct  = Math.round(done / TASKS[skill].length * 100);

      el.innerHTML += `
        <div class="bar-row">
          <div class="bar-meta">
            <span>${SKILL_META[skill].label}</span>
            <span class="bar-meta__value">${pct}%</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width:${pct}%; background:${SKILL_META[skill].color}"></div>
          </div>
        </div>`;
    });
  }


  /* ── Band Score Sliders ─────────────────────────────────── */

  /**
   * Build the score slider row for each skill.
   * Only built once on init — subsequent updates go through
   * updateScoreDisplay() to avoid re-rendering during input.
   */
  function buildScoreSliders(onScoreChange) {
    const el = $("scoreSliders");
    if (el.children.length > 0) return; // already built

    SKILLS.forEach(skill => {
      const score = Storage.get().scores[skill] || 5;

      const row = document.createElement("div");
      row.className = "score-item";
      row.innerHTML = `
        <span class="score-name">${SKILL_META[skill].label}</span>
        <div class="score-track">
          <div class="score-bar-fill"
            id="sfill_${skill}"
            style="width:${Math.round(score / 9 * 100)}%; background:${SKILL_META[skill].color}">
          </div>
        </div>
        <input type="range" min="1" max="9" step="0.5"
          value="${score}" style="width:60px"
          oninput="App.handleScoreInput('${skill}', this.value)" />
        <span class="score-val" id="sval_${skill}">${parseFloat(score).toFixed(1)}</span>`;

      el.appendChild(row);
    });
  }

  /**
   * Update a single score bar and label without rebuilding the whole list.
   */
  function updateScoreDisplay(skill, value) {
    const pct = Math.round(parseFloat(value) / 9 * 100);
    $("sfill_" + skill).style.width = pct + "%";
    $("sval_"  + skill).textContent  = parseFloat(value).toFixed(1);
  }


  /* ── Heatmap ────────────────────────────────────────────── */

  /**
   * Render the 34-cell activity heatmap.
   * Cell color intensity = completion ratio for that day.
   */
  function renderHeatmap() {
    const el = $("heatmap");
    el.innerHTML = "";

    for (let d = 0; d < TOTAL_DAYS; d++) {
      const done  = dayDoneCount(d);
      const ratio = done / TASKS_PER_DAY;

      const cell = document.createElement("div");
      cell.className = "h-cell " + (
        ratio === 0   ? "h0" :
        ratio < 0.25  ? "h1" :
        ratio < 0.5   ? "h2" :
        ratio < 1     ? "h3" : "h4"
      );
      cell.title = `Day ${d + 1}: ${done}/${TASKS_PER_DAY} tasks`;
      el.appendChild(cell);
    }
  }


  /* ── Weekly Chart ───────────────────────────────────────── */

  let _chartInstance = null;

  /**
   * Build or rebuild the Chart.js bar chart for the current week.
   * Bars are color-coded: grey=none, blue=started, amber=halfway, green=full.
   */
  function renderWeekChart(currentDay) {
    const weekStart = Math.floor(currentDay / 7) * 7;
    const labels    = [];
    const data      = [];

    for (let d = weekStart; d < Math.min(weekStart + 7, TOTAL_DAYS); d++) {
      labels.push("D" + (d + 1));
      data.push(dayDoneCount(d));
    }

    const barColors = data.map(v =>
      v === 0            ? "#334155" :
      v === TASKS_PER_DAY? "#16a34a" :
      v > TASKS_PER_DAY / 2 ? "#d97706" : "#0284c7"
    );

    // Destroy previous chart instance before recreating
    if (_chartInstance) {
      _chartInstance.destroy();
      _chartInstance = null;
    }

    _chartInstance = new Chart($("weekChart"), {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label:           "Tasks done",
          data,
          backgroundColor: barColors,
          borderRadius:    6,
          borderSkipped:   false,
        }],
      },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.raw} / ${TASKS_PER_DAY} tasks`,
            },
          },
        },
        scales: {
          y: {
            min:  0,
            max:  TASKS_PER_DAY,
            ticks: { stepSize: 3, color: "#64748b", font: { size: 10 } },
            grid:  { color: "rgba(255,255,255,.05)" },
          },
          x: {
            ticks: { color: "#94a3b8", font: { size: 11 } },
            grid:  { display: false },
          },
        },
      },
    });
  }


  /* ── Confetti ───────────────────────────────────────────── */

  /**
   * Spawn colored confetti dots bursting from a completed task row.
   */
  function spawnConfetti(taskEl) {
    const colors  = ["#22c55e", "#38bdf8", "#a78bfa", "#fb923c", "#fbbf24"];
    const appEl   = document.getElementById("app");
    const taskRect = taskEl.getBoundingClientRect();
    const appRect  = appEl.getBoundingClientRect();

    for (let i = 0; i < 6; i++) {
      const dot = document.createElement("div");
      dot.className = "confetti-dot";
      dot.style.cssText = [
        `left:${taskRect.left - appRect.left + Math.random() * 40}px`,
        `top:${taskRect.top  - appRect.top  - 10}px`,
        `background:${colors[i % colors.length]}`,
        `animation-delay:${i * 0.05}s`,
      ].join(";");

      appEl.appendChild(dot);
      // Remove after animation completes
      setTimeout(() => dot.remove(), 800);
    }
  }


  /* ── Public API ─────────────────────────────────────────── */
  return {
    renderDate,
    renderExamBadge,
    renderStats,
    renderTip,
    renderWeekRow,
    renderDayGrid,
    renderSkillNav,
    renderTaskList,
    renderRing,
    renderSkillBars,
    buildScoreSliders,
    updateScoreDisplay,
    renderHeatmap,
    renderWeekChart,
    spawnConfetti,
  };

})();
