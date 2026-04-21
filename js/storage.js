/* ============================================================
   storage.js — localStorage persistence layer
   All reads and writes to localStorage live here.
   The rest of the app uses this API, never localStorage directly.
   ============================================================ */

"use strict";

const Storage = (() => {

  const KEY = "ielts_planner_v1";

  /**
   * Default state shape.
   * Used when no saved data exists yet.
   */
  const DEFAULT_STATE = {
    done:      {},      // { "day_skill_taskIndex": true }
    notes:     {},      // { dayIndex: "note text" }
    scores:    {},      // { skillKey: bandScore (1–9) }
    alarm:     "",      // "HH:MM" string
    examDate:  "",      // "YYYY-MM-DD" string
    goalMins:  120,     // daily study goal in minutes
  };

  /* ── Private: load from localStorage ─────────────────────── */
  function _load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULT_STATE };

      // Merge saved data with defaults so new keys are always present
      return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch (e) {
      console.warn("Storage: failed to parse saved data, using defaults.", e);
      return { ...DEFAULT_STATE };
    }
  }

  /* ── Private: save to localStorage ───────────────────────── */
  function _save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Storage: failed to save data.", e);
    }
  }

  // In-memory working copy — always in sync with localStorage
  let _state = _load();

  /* ── Public API ───────────────────────────────────────────── */
  return {

    /** Read the full state object (reference — do not mutate directly) */
    get() {
      return _state;
    },

    /** Toggle a task done/undone and persist */
    toggleTask(day, skill, taskIndex) {
      const key = `${day}_${skill}_${taskIndex}`;
      _state.done[key] = !_state.done[key];
      _save(_state);
    },

    /** Check if a specific task is marked done */
    isTaskDone(day, skill, taskIndex) {
      return !!_state.done[`${day}_${skill}_${taskIndex}`];
    },

    /** Save the note for a specific day */
    saveNote(day, text) {
      _state.notes[day] = text;
      _save(_state);
    },

    /** Update a band score for a skill (1–9) */
    setScore(skill, value) {
      _state.scores[skill] = parseFloat(value);
      _save(_state);
    },

    /** Save alarm time string ("HH:MM") */
    setAlarm(timeStr) {
      _state.alarm = timeStr;
      _save(_state);
    },

    /** Save exam date string ("YYYY-MM-DD") */
    setExamDate(dateStr) {
      _state.examDate = dateStr;
      _save(_state);
    },

    /** Save daily study goal in minutes */
    setGoal(minutes) {
      _state.goalMins = minutes;
      _save(_state);
    },

  };

})();
