/* ============================================================
   app.js — Main application controller
   Owns the UI state (current day, current skill).
   Handles all user interactions and coordinates UI redraws.
   ============================================================ */

"use strict";

const App = (() => {

  /* ── UI State ───────────────────────────────────────────── */

  /** Index of the day currently being viewed (0–33) */
  let currentDay   = 0;

  /** Which skill tab is active on the task panel */
  let currentSkill = SKILLS[0];

  /** setTimeout handle for the study alarm */
  let alarmTimeout = null;


  /* ── Full Render ────────────────────────────────────────── */

  /**
   * Redraw every component that depends on state.
   * Called after any state change (day select, task toggle, etc.).
   */
  function render() {
    UI.renderWeekRow(currentDay, selectDay);
    UI.renderDayGrid(currentDay, selectDay);
    UI.renderSkillNav(currentDay, currentSkill, selectSkill);
    UI.renderTaskList(currentDay, currentSkill, handleTaskClick);
    UI.renderSkillBars(currentDay);
    UI.renderHeatmap();
    UI.renderWeekChart(currentDay);
    UI.renderRing(currentDay);
    UI.renderStats(currentDay);
    UI.renderTip(currentDay);
    UI.renderExamBadge();
  }


  /* ── Navigation ─────────────────────────────────────────── */

  /**
   * Switch to a different day.
   * Resets active skill to the first one and loads saved notes.
   */
  function selectDay(dayIndex) {
    currentDay   = dayIndex;
    currentSkill = SKILLS[0];

    // Restore the note saved for this day
    document.getElementById("noteArea").value =
      Storage.get().notes[dayIndex] || "";

    render();
  }

  /**
   * Switch the active skill tab without changing the day.
   */
  function selectSkill(skill) {
    currentSkill = skill;
    // Only need to re-render the task panel, not the whole page
    UI.renderSkillNav(currentDay, currentSkill, selectSkill);
    UI.renderTaskList(currentDay, currentSkill, handleTaskClick);
  }


  /* ── Task Interaction ───────────────────────────────────── */

  /**
   * Toggle a task's done state.
   * Fires confetti if the task is being marked as done.
   */
  function handleTaskClick(taskIndex, taskEl) {
    const wasDone = Storage.isTaskDone(currentDay, currentSkill, taskIndex);
    Storage.toggleTask(currentDay, currentSkill, taskIndex);

    // Confetti burst only when marking as done (not un-done)
    if (!wasDone) {
      UI.spawnConfetti(taskEl);
    }

    render();
  }


  /* ── Notes ──────────────────────────────────────────────── */

  /**
   * Save the current textarea content as the note for currentDay.
   * Briefly changes button text to confirm the save.
   */
  function saveNote() {
    const text = document.getElementById("noteArea").value;
    Storage.saveNote(currentDay, text);

    const btn = document.getElementById("saveBtn");
    btn.textContent = "Saved ✓";
    setTimeout(() => (btn.textContent = "Save note"), 1400);
  }


  /* ── Band Score Sliders ─────────────────────────────────── */

  /**
   * Called by the inline oninput handler on each score slider.
   * Updates storage and refreshes just the bar + label (not full render).
   */
  function handleScoreInput(skill, value) {
    Storage.setScore(skill, value);
    UI.updateScoreDisplay(skill, value);
  }


  /* ── Alarm ──────────────────────────────────────────────── */

  /**
   * Schedule a browser alert for the time entered in the alarm input.
   * If the time is already past for today, schedules for tomorrow.
   */
  function setAlarm() {
    const timeStr = document.getElementById("alarmTime").value;
    if (!timeStr) return;

    const now   = new Date();
    const alarm = new Date();
    const [hours, mins] = timeStr.split(":");
    alarm.setHours(+hours, +mins, 0, 0);

    // If alarm time has already passed today, fire tomorrow
    let delay = alarm - now;
    if (delay < 0) delay += 24 * 60 * 60 * 1000;

    clearTimeout(alarmTimeout);
    alarmTimeout = setTimeout(() => {
      alert(`📘 IELTS study time! Day ${currentDay + 1}`);
    }, delay);

    document.getElementById("alarmSt").textContent = `Alarm set for ${timeStr}`;
    Storage.setAlarm(timeStr);
  }


  /* ── Study Goal Slider ──────────────────────────────────── */

  /**
   * Convert the slider value (minutes) to a "Xh Ym" label.
   */
  function updateGoal() {
    const mins  = +document.getElementById("goalSlider").value;
    const hours = Math.floor(mins / 60);
    const rem   = mins % 60;

    document.getElementById("goalLabel").textContent =
      (hours ? hours + "h " : "") + (rem ? rem + "m" : "");

    Storage.setGoal(mins);
  }


  /* ── Initialisation ─────────────────────────────────────── */

  /**
   * Bootstrap the app on page load:
   * 1. Restore persisted values into form inputs
   * 2. Build the one-time components (score sliders)
   * 3. Attach event listeners
   * 4. Do the initial full render
   */
  function init() {
    const saved = Storage.get();

    // Restore exam date input
    if (saved.examDate) {
      document.getElementById("examDate").value = saved.examDate;
    }

    // Restore alarm input
    if (saved.alarm) {
      document.getElementById("alarmTime").value = saved.alarm;
    }

    // Restore goal slider + label
    if (saved.goalMins) {
      document.getElementById("goalSlider").value = saved.goalMins;
    }

    // Restore note for day 0
    document.getElementById("noteArea").value = saved.notes[0] || "";

    // Exam date change listener
    document.getElementById("examDate").addEventListener("change", function () {
      Storage.setExamDate(this.value);
      UI.renderExamBadge();
      UI.renderStats(currentDay);
    });

    // Build score sliders (runs once, checks internally)
    UI.buildScoreSliders();

    // Render today's date in the hero
    UI.renderDate();

    // Set goal label to match saved value
    updateGoal();

    // Initial full render
    render();
  }


  /* ── Public API ─────────────────────────────────────────── */

  // Expose only what the HTML onclick attributes need
  return {
    init,
    saveNote,
    setAlarm,
    updateGoal,
    handleScoreInput,
  };

})();


/* ── Start the app ──────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", App.init);
