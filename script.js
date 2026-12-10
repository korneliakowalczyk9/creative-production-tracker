"use strict";

const STATUSES = ["On Track", "At Risk", "Blocked", "Completed", "Dropped"];
const STAGES = [
  "Briefed",
  "In Production",
  "Editing",
  "Review",
  "Revisions",
  "Approved",
  "QA",
  "Ready for Growth",
  "Live",
];
const CLOSED_STATUSES = ["Completed", "Dropped"];
// These statuses need a written reason; On Track and Completed are self-explanatory.
const REASON_STATUSES = ["At Risk", "Blocked", "Dropped"];
const REASON_HINTS = {
  "At Risk": "What could cause a miss, and what is being done about it?",
  Blocked: "What is missing, and from whom?",
  Dropped: "Why is this creative being dropped?",
};
const REVISABLE_STAGES = ["Review", "Approved", "QA", "Ready for Growth", "Live"];
const DUE_SOON_DAYS = 3;

// Stage buckets for the summary metrics. Each stage belongs to exactly one bucket.
const STAGE_BUCKETS = {
  production: ["Briefed", "In Production", "Editing"],
  review: ["Review"],
  revisions: ["Revisions"],
  approved: ["Approved", "QA", "Ready for Growth", "Live"],
};

const STAGE_NEXT = {
  Briefed: "Next: start production",
  "In Production": "Next: hand footage to editor",
  Editing: "Next: deliver cut for review",
  Review: "Next: owner feedback",
  Revisions: "Next: apply feedback, resubmit",
  Approved: "Next: run QA checks",
  QA: "Next: pass QA, hand to Growth",
  "Ready for Growth": "Next: Growth schedules launch",
  Live: "Running in ad set",
};

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-");

function toIsoDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function isoFromToday(offsetDays) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return toIsoDate(date);
}

function parseIsoDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function daysUntil(iso) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parseIsoDate(iso) - today) / 86400000);
}

function formatDate(iso) {
  return parseIsoDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function formatDay(iso) {
  return parseIsoDate(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Content ships in weekly pushes. A creative belongs to a push week (identified by its Monday)
// and its deadline is the Friday of that week.
function weekStart(offsetWeeks) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7) + offsetWeeks * 7);
  return toIsoDate(date);
}

function fridayOf(weekIso) {
  const date = parseIsoDate(weekIso);
  date.setDate(date.getDate() + 4);
  return toIsoDate(date);
}

function isoWeekNumber(weekIso) {
  const date = parseIsoDate(weekIso);
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
}

function weekRange(weekIso) {
  const monday = parseIsoDate(weekIso);
  const friday = parseIsoDate(fridayOf(weekIso));
  const month = (date) => date.toLocaleDateString("en-GB", { month: "short" });
  if (monday.getFullYear() !== friday.getFullYear()) {
    return `${formatDate(weekIso)}–${formatDate(fridayOf(weekIso))}`;
  }
  if (monday.getMonth() === friday.getMonth()) {
    return `${monday.getDate()}–${friday.getDate()} ${month(monday)}`;
  }
  return `${formatDate(weekIso)}–${formatDate(fridayOf(weekIso))}`;
}

function weekLabel(weekIso) {
  const diff = Math.round((parseIsoDate(weekIso) - parseIsoDate(weekStart(0))) / (7 * 86400000));
  const rel = { "-1": "last week", 0: "this week", 1: "next week" }[diff];
  return `Week ${isoWeekNumber(weekIso)} · ${weekRange(weekIso)}${rel ? ` · ${rel}` : ""}`;
}

// Dates are relative to today so deadline warnings stay meaningful.
// `note` is only kept for At Risk, Blocked and Dropped. Final export and launch status are derived from the stage.
const d = isoFromToday;
const creatives = [
  {
    id: "VKT-001",
    concept: "Status Report Autopilot",
    hook: "Stop chasing status updates",
    format: "UGC Video 9:16",
    creator: "Creator A",
    script: "Script SCR-001",
    source: "14 clips · Creator A",
    editor: "Editor A",
    owner: "Mira Holt",
    status: "On Track",
    stage: "Revisions",
    note: "",
    statusSince: d(-9),
    week: weekStart(0),
    versions: [
      {
        v: 1,
        date: d(-9),
        summary: "First cut. Revision requested after review.",
        notes: [
          ["00:00:06", "Opening hook is too slow."],
          ["00:00:15", "Screen recording is out of date."],
        ],
      },
      {
        v: 2,
        date: d(-2),
        summary: "Revision in progress. V1 feedback kept.",
        notes: [
          ["00:00:04", "Shorten the opening pause."],
          ["00:00:12", "Replace the original screen recording with the updated product interface."],
          ["00:00:21", "Add captions."],
          ["00:00:28", "Check final CTA."],
        ],
      },
    ],
    log: [
      [d(-9), "Stage set to Editing."],
      [d(-5), "Stage set to Review."],
      [d(-2), "Stage set to Revisions. Version 2 created."],
    ],
  },
  {
    id: "VKT-002",
    concept: "Hours Back",
    hook: "Give your team time back",
    format: "UGC Video 9:16",
    creator: "Creator B",
    script: "Script SCR-002",
    source: "9 clips · Creator B",
    editor: "Editor A",
    owner: "Mira Holt",
    status: "At Risk",
    stage: "Editing",
    note: "Editor A has two edits due; first cut not delivered",
    statusSince: d(-1),
    week: weekStart(0),
    versions: [
      {
        v: 1,
        date: d(-3),
        summary: "First cut in progress.",
        notes: [
          ["00:00:03", "Trim the intro to the first spoken line."],
          ["00:00:18", "Add on-screen text for the key benefit."],
        ],
      },
    ],
    log: [
      [d(-6), "Stage set to In Production."],
      [d(-3), "Stage set to Editing."],
      [d(-1), "Status set to At Risk. Reason: Editor A has two edits due; first cut not delivered"],
    ],
  },
  {
    id: "VKT-003",
    concept: "Meet Your AI Teammate",
    hook: "Your AI employee is already at work",
    format: "Motion Graphic 1:1",
    creator: "—",
    script: "Brief BRF-003",
    source: "Brand assets missing",
    editor: "Editor B",
    owner: "Jonas Vale",
    status: "Blocked",
    stage: "In Production",
    note: "Animated logo and product screens not yet supplied by Design",
    statusSince: d(-2),
    week: weekStart(1),
    versions: [
      {
        v: 1,
        date: d(-5),
        summary: "Storyboard drafted. Motion work paused.",
        notes: [["00:00:02", "Logo animation needs the final brand file."]],
      },
    ],
    log: [
      [d(-5), "Stage set to In Production."],
      [d(-2), "Status set to Blocked. Reason: Animated logo and product screens not yet supplied by Design"],
    ],
  },
  {
    id: "VKT-004",
    concept: "Admin Offload",
    hook: "Less admin, more actual work",
    format: "UGC Video 9:16",
    creator: "Creator C",
    script: "Script SCR-004",
    source: "11 clips · Creator C",
    editor: "Editor B",
    owner: "Jonas Vale",
    status: "On Track",
    stage: "Review",
    note: "",
    statusSince: d(-16),
    week: weekStart(1),
    versions: [
      {
        v: 1,
        date: d(-16),
        summary: "First cut.",
        notes: [["00:00:09", "Hook does not land in the first two seconds."]],
      },
      {
        v: 2,
        date: d(-9),
        summary: "Revised hook and pacing.",
        notes: [
          ["00:00:14", "Voiceover and captions drift out of sync."],
          ["00:00:25", "Swap the end card for the December offer."],
        ],
      },
      {
        v: 3,
        date: d(-4),
        summary: "Captions re-synced, end card replaced.",
        notes: [["00:00:30", "Confirm final CTA wording."]],
      },
    ],
    log: [
      [d(-16), "Stage set to Editing."],
      [d(-14), "Stage set to Review."],
      [d(-9), "Stage set to Revisions. Version 2 created."],
      [d(-5), "Stage set to Review."],
      [d(-4), "Stage set to Revisions. Version 3 created."],
      [d(-1), "Stage set to Review."],
    ],
  },
  {
    id: "VKT-005",
    concept: "60-Second Slack Demo",
    hook: "See Viktor in action",
    format: "Screen Recording 16:9",
    creator: "—",
    script: "Brief BRF-005",
    source: "Capture scheduled · Editor C",
    editor: "Editor C",
    owner: "Mira Holt",
    status: "On Track",
    stage: "Briefed",
    note: "",
    statusSince: d(-1),
    week: weekStart(2),
    versions: [{ v: 1, date: d(-1), summary: "Brief approved.", notes: [] }],
    log: [[d(-1), "Creative briefed."]],
  },
  {
    id: "VKT-006",
    concept: "Decision Memory",
    hook: "Stop losing decisions in Slack",
    format: "UGC Video 9:16",
    creator: "Creator A",
    script: "Script SCR-006",
    source: "12 clips · Creator A",
    editor: "Editor C",
    owner: "Jonas Vale",
    status: "At Risk",
    stage: "Editing",
    note: "V2 re-cut waiting on updated screen capture",
    statusSince: d(-3),
    week: weekStart(-1),
    versions: [
      {
        v: 1,
        date: d(-12),
        summary: "First cut.",
        notes: [["00:00:11", "Replace the stock transition with a hard cut."]],
      },
      {
        v: 2,
        date: d(-6),
        summary: "Revision in progress. V1 feedback kept.",
        notes: [
          ["00:00:05", "Tighten the intro."],
          ["00:00:19", "Show the decision log screen for longer."],
        ],
      },
    ],
    log: [
      [d(-12), "Stage set to Editing."],
      [d(-9), "Stage set to Review."],
      [d(-6), "Stage set to Revisions. Version 2 created."],
      [d(-4), "Stage set to Editing."],
      [d(-3), "Status set to At Risk. Reason: V2 re-cut waiting on updated screen capture"],
    ],
  },
  {
    id: "VKT-007",
    concept: "Meeting Action Items",
    hook: "Never chase meeting actions again",
    format: "UGC Video 9:16",
    creator: "Creator D",
    script: "Script SCR-007",
    source: "8 clips · Creator D",
    editor: "Editor A",
    owner: "Mira Holt",
    status: "Completed",
    stage: "Live",
    note: "",
    statusSince: d(-7),
    week: weekStart(-1),
    versions: [
      {
        v: 1,
        date: d(-14),
        summary: "Approved at first review.",
        notes: [["00:00:20", "Minor caption fix, applied before approval."]],
      },
    ],
    log: [
      [d(-14), "Stage set to Editing."],
      [d(-12), "Stage set to Review."],
      [d(-10), "Stage set to Approved."],
      [d(-7), "Stage set to Live."],
      [d(-7), "Status set to Completed."],
    ],
  },
  {
    id: "VKT-008",
    concept: "Zero Coordination",
    hook: "Focus on work, not coordination",
    format: "Motion Graphic 1:1",
    creator: "—",
    script: "Brief BRF-008",
    source: "None",
    editor: "Editor B",
    owner: "Jonas Vale",
    status: "Dropped",
    stage: "Briefed",
    note: "Angle overlaps VKT-002; budget moved to the product demo",
    statusSince: d(-6),
    week: weekStart(-1),
    versions: [{ v: 1, date: d(-14), summary: "Brief drafted.", notes: [] }],
    log: [
      [d(-14), "Creative briefed."],
      [d(-6), "Status set to Dropped. Reason: Angle overlaps VKT-002; budget moved to the product demo"],
    ],
  },
  {
    id: "VKT-009",
    concept: "First Day in Teams",
    hook: "Same AI employee, now in Microsoft Teams",
    format: "Screen Recording 16:9",
    creator: "—",
    script: "Brief BRF-009",
    source: "Screen capture · Editor C",
    editor: "Editor C",
    owner: "Mira Holt",
    status: "On Track",
    stage: "QA",
    note: "",
    statusSince: d(-6),
    week: weekStart(0),
    versions: [
      {
        v: 1,
        date: d(-6),
        summary: "Approved at first review. In QA.",
        notes: [["00:00:41", "Confirm captions stay inside the safe zone."]],
      },
    ],
    log: [
      [d(-6), "Stage set to Editing."],
      [d(-5), "Stage set to Review."],
      [d(-3), "Stage set to Approved."],
      [d(-1), "Stage set to QA."],
    ],
  },
  {
    id: "VKT-010",
    concept: "Morning Handoff",
    hook: "Three admin tasks gone before lunch",
    format: "UGC Video 9:16",
    creator: "Creator D",
    script: "Script SCR-010",
    source: "7 clips · Creator D",
    editor: "Editor A",
    owner: "Jonas Vale",
    status: "On Track",
    stage: "Ready for Growth",
    note: "",
    statusSince: d(-7),
    week: weekStart(0),
    versions: [
      {
        v: 1,
        date: d(-7),
        summary: "Approved at first review.",
        notes: [["00:00:08", "Trim two frames at the cut. Applied."]],
      },
    ],
    log: [
      [d(-7), "Stage set to Editing."],
      [d(-6), "Stage set to Review."],
      [d(-4), "Stage set to Approved."],
      [d(-2), "Stage set to QA."],
      [d(-1), "Stage set to Ready for Growth."],
    ],
  },
];

creatives.forEach((c) => (c.deadline = fridayOf(c.week)));
const DEMO_CREATIVES = JSON.parse(JSON.stringify(creatives));
const STORAGE_KEY = "creative-production-tracker-demo-v1";

const state = {
  search: "",
  status: "all",
  stage: "all",
  editor: "all",
  creator: "all",
  format: "all",
  week: "all",
  sort: "none",
  openId: null,
};

const $ = (selector) => document.querySelector(selector);
const els = {
  today: $("#today"),
  metrics: $("#metrics"),
  search: $("#search"),
  status: $("#filter-status"),
  stage: $("#filter-stage"),
  editor: $("#filter-editor"),
  creator: $("#filter-creator"),
  format: $("#filter-format"),
  week: $("#filter-week"),
  clear: $("#clear-filters"),
  reset: $("#reset-tracker"),
  count: $("#result-count"),
  thead: $("#tracker thead"),
  tbody: $("#tracker tbody"),
  empty: $("#empty"),
  scrim: $("#scrim"),
  drawer: $("#drawer"),
  dialog: $("#reason-dialog"),
  reasonForm: $("#reason-form"),
  reasonTitle: $("#reason-title"),
  reasonHint: $("#reason-hint"),
  reasonText: $("#reason-text"),
  toast: $("#toast"),
};

function esc(value) {
  const div = document.createElement("div");
  div.textContent = String(value);
  return div.innerHTML;
}

let persistenceDisabled = false;

function restorePersistedCreatives() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.creatives)) throw new Error("Invalid saved data");
    const savedById = new Map(saved.creatives.map((c) => [c.id, c]));
    const expectedIds = new Set(DEMO_CREATIVES.map((c) => c.id));
    if (saved.creatives.length !== expectedIds.size || savedById.size !== expectedIds.size) {
      throw new Error("Saved data does not match this demo");
    }
    const restored = DEMO_CREATIVES.map((demo) => {
      const value = savedById.get(demo.id);
      if (!value || !Array.isArray(value.versions) || !Array.isArray(value.log)) {
        throw new Error("Saved creative is incomplete");
      }
      return {
        ...JSON.parse(JSON.stringify(demo)),
        ...value,
        deadline: fridayOf(value.week || demo.week),
        versions: value.versions,
        log: value.log,
      };
    });
    creatives.splice(0, creatives.length, ...restored);
    return "Saved demo changes restored.";
  } catch (error) {
    persistenceDisabled = true;
    return `Saved demo changes could not be restored: ${error.message}. The original demo is shown.`;
  }
}

function persistCreatives() {
  if (persistenceDisabled) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, creatives }));
  } catch {
    persistenceDisabled = true;
    showToast("Changes could not be saved in this browser. This session still works, but a refresh will reset it.");
  }
}

function resetCreatives() {
  const shouldReset = window.confirm(
    "Reset every creative to the original fictional demo data? Your locally saved edits, notes and history will be removed.",
  );
  if (!shouldReset) return;
  const reset = JSON.parse(JSON.stringify(DEMO_CREATIVES));
  creatives.splice(0, creatives.length, ...reset);
  state.openId = null;
  closeDrawer();
  try {
    localStorage.removeItem(STORAGE_KEY);
    persistenceDisabled = false;
  } catch {
    persistenceDisabled = true;
  }
  Object.assign(state, {
    search: "",
    status: "all",
    stage: "all",
    editor: "all",
    creator: "all",
    format: "all",
    week: "all",
    sort: "none",
  });
  els.search.value = "";
  [els.status, els.stage, els.editor, els.creator, els.format, els.week].forEach((el) => (el.value = "all"));
  populateFilters();
  render();
  showToast("Tracker reset to the original fictional demo data.");
}

const byId = (id) => creatives.find((c) => c.id === id);
const currentVersion = (c) => c.versions[c.versions.length - 1];
const isClosed = (c) => CLOSED_STATUSES.includes(c.status);

function noteParts(note) {
  if (Array.isArray(note)) {
    return { time: note[0], text: note[1], addedAt: note[2] || null };
  }
  return note;
}

function formatDateTime(value) {
  if (!value) return "Time not recorded · fictional demo feedback";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${parseIsoDate(value).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })} · time not recorded`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time not recorded";
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function activityParts(activity) {
  if (Array.isArray(activity)) return { at: activity[0], text: activity[1] };
  return activity;
}

function deadlineInfo(c) {
  const days = daysUntil(c.deadline);
  if (isClosed(c)) return { kind: "none", text: "" };
  if (days < 0) return { kind: "overdue", text: `${-days}d overdue` };
  if (days === 0) return { kind: "soon", text: "Due today" };
  if (days <= DUE_SOON_DAYS) return { kind: "soon", text: `Due in ${days}d` };
  return { kind: "none", text: "" };
}

// Derived from the current stage so they can never contradict it.
function exportRef(c) {
  if (c.status === "Dropped") return "—";
  const v = currentVersion(c).v;
  const file = (suffix) => `${c.id}_V${v}_${suffix}.mp4`;
  if (c.stage === "Review") return file("review");
  if (c.stage === "Approved" || c.stage === "QA") return file("approved");
  if (c.stage === "Ready for Growth" || c.stage === "Live") return file("final");
  return "—";
}

// Launch status follows the stage, and the weekly push: an open creative whose push week has passed has missed it.
function launchInfo(c) {
  if (c.status === "Dropped") return { text: "Not planned", missed: false };
  if (c.stage === "Live") return { text: "Live in ad set", missed: false };
  if (deadlineInfo(c).kind === "overdue") return { text: "Missed weekly push", missed: true };
  if (c.stage === "Ready for Growth") return { text: "Queued for push", missed: false };
  if (c.stage === "Approved" || c.stage === "QA") return { text: "Awaiting handoff", missed: false };
  return { text: "Not started", missed: false };
}

const launchStatus = (c) => launchInfo(c).text;

// What the row says about its status: a written reason, or a derived next step.
function statusNote(c) {
  if (REASON_STATUSES.includes(c.status)) {
    return { kind: slug(c.status), label: `Why ${c.status}`, text: c.note, since: c.statusSince };
  }
  if (c.status === "Completed") {
    return { kind: "next", label: "Closed", text: "Live and handoff complete" };
  }
  if (deadlineInfo(c).kind === "overdue") {
    return { kind: "warn", label: "Check status", text: "Past deadline but marked On Track" };
  }
  return { kind: "next", label: "Next step", text: STAGE_NEXT[c.stage] };
}

function stamp(c, text) {
  c.log.push([new Date().toISOString(), text]);
}

function setStatus(c, status, note) {
  c.status = status;
  c.statusSince = toIsoDate(new Date());
  c.note = REASON_STATUSES.includes(status) ? note : "";
  stamp(c, REASON_STATUSES.includes(status) ? `Status set to ${status}. Reason: ${note}` : `Status set to ${status}.`);
  persistCreatives();
}

// Entering Revisions keeps the previous version and its feedback, then opens the next version.
function setStage(c, stage) {
  c.stage = stage;
  if (stage === "Revisions") {
    const next = currentVersion(c).v + 1;
    c.versions.push({
      v: next,
      date: toIsoDate(new Date()),
      summary: `Revision requested. V${next - 1} feedback kept.`,
      notes: [],
    });
    stamp(c, `Stage set to Revisions. Version ${next} created.`);
  } else {
    stamp(c, `Stage set to ${stage}.`);
  }
  persistCreatives();
}

// Returns a message when a change would leave the creative in a contradictory state.
function validateChange(c, field, value) {
  if (field === "status" && value === "Completed" && c.stage !== "Live") {
    return `${c.id} can only be Completed once its stage is Live.`;
  }
  if (field === "stage") {
    if (isClosed(c)) {
      return `${c.id} is ${c.status}. Change its Status to reopen it before moving the stage.`;
    }
    if (value === "Revisions" && !REVISABLE_STAGES.includes(c.stage)) {
      return `Revisions follow a review. Move ${c.id} to Review first.`;
    }
  }
  return null;
}

function visibleCreatives() {
  const term = state.search.trim().toLowerCase();
  const rows = creatives.filter(
    (c) =>
      (!term || c.id.toLowerCase().includes(term) || c.concept.toLowerCase().includes(term)) &&
      (state.status === "all" || c.status === state.status) &&
      (state.stage === "all" || c.stage === state.stage) &&
      (state.editor === "all" || c.editor === state.editor) &&
      (state.creator === "all" || c.creator === state.creator) &&
      (state.format === "all" || c.format === state.format) &&
      (state.week === "all" || c.week === state.week),
  );
  if (state.sort !== "none") {
    const dir = state.sort === "asc" ? 1 : -1;
    rows.sort((a, b) => dir * a.deadline.localeCompare(b.deadline) || a.id.localeCompare(b.id));
  }
  return rows;
}

function computeMetrics() {
  const live = creatives.filter((c) => c.status !== "Dropped");
  const inBucket = (name) => live.filter((c) => STAGE_BUCKETS[name].includes(c.stage)).length;
  return [
    { label: "Total creatives", value: creatives.length, sub: `${creatives.length - live.length} dropped` },
    { label: "In production", value: inBucket("production"), sub: "Briefed · Production · Editing" },
    { label: "Awaiting review", value: inBucket("review"), sub: "Review" },
    { label: "In revisions", value: inBucket("revisions"), sub: "Revisions" },
    { label: "Approved / Ready", value: inBucket("approved"), sub: "Approved · QA · Ready · Live" },
    { label: "At Risk", value: creatives.filter((c) => c.status === "At Risk").length, sub: "Operational indicator", tone: "at-risk", indicator: true },
    { label: "Blocked", value: creatives.filter((c) => c.status === "Blocked").length, sub: "Operational indicator", tone: "blocked", indicator: true },
    {
      label: "Overdue",
      value: creatives.filter((c) => deadlineInfo(c).kind === "overdue").length,
      sub: "Past deadline, still open",
      tone: "blocked",
      indicator: true,
    },
  ];
}

function renderMetrics() {
  els.metrics.innerHTML = computeMetrics()
    .map(
      (m) => `
      <div class="metric${m.tone && m.value ? ` metric-${m.tone}` : ""}${m.indicator ? " metric-indicator" : ""}">
        <span class="metric-value">${m.value}</span>
        <span class="metric-label">${esc(m.label)}</span>
        <span class="metric-sub">${esc(m.sub)}</span>
      </div>`,
    )
    .join("");
}

function options(values, selected) {
  return values
    .map((v) => `<option value="${esc(v)}"${v === selected ? " selected" : ""}>${esc(v)}</option>`)
    .join("");
}

function statusSelect(c, id) {
  return `<span class="pill status-${slug(c.status)}">
    <select id="${id}" data-id="${c.id}" data-field="status" aria-label="Status for ${c.id}">${options(STATUSES, c.status)}</select>
  </span>`;
}

function stageSelect(c, id) {
  return `<span class="tag stage-${slug(c.stage)}">
    <select id="${id}" data-id="${c.id}" data-field="stage" aria-label="Production Stage for ${c.id}">${options(STAGES, c.stage)}</select>
  </span>`;
}

const COLUMNS = [
  { key: "id", label: "Creative ID", cls: "col-id sticky s1" },
  { key: "concept", label: "Creative Concept", cls: "col-concept sticky s2" },
  { key: "status", label: "Status", cls: "col-status sticky s3" },
  { key: "stage", label: "Production Stage", cls: "col-stage" },
  { key: "note", label: "Status Note", cls: "col-note" },
  { key: "hook", label: "Hook / Angle", cls: "col-hook" },
  { key: "format", label: "Format", cls: "col-format" },
  { key: "creator", label: "Creator", cls: "col-person" },
  { key: "script", label: "Script / Brief", cls: "col-ref" },
  { key: "source", label: "Source Assets", cls: "col-ref" },
  { key: "editor", label: "Editor", cls: "col-person" },
  { key: "notes", label: "Editing Notes", cls: "col-notes" },
  { key: "version", label: "Version", cls: "col-version" },
  { key: "owner", label: "Creative Owner", cls: "col-person" },
  { key: "week", label: "Push Week", cls: "col-week" },
  { key: "deadline", label: "Deadline", cls: "col-deadline", sortable: true },
  { key: "export", label: "Final Export", cls: "col-ref" },
  { key: "launch", label: "Launch Status", cls: "col-launch" },
];

function renderHead() {
  const names = { none: "none", asc: "ascending", desc: "descending" };
  const arrows = { none: "↕", asc: "↑", desc: "↓" };
  els.thead.innerHTML = `<tr>${COLUMNS.map((col) => {
    if (!col.sortable) return `<th class="${col.cls}" scope="col">${esc(col.label)}</th>`;
    return `<th class="${col.cls}" scope="col" aria-sort="${names[state.sort]}">
      <button class="sort" id="sort-deadline" type="button" aria-label="Sort by deadline, currently ${names[state.sort]}">${esc(col.label)} <span aria-hidden="true">${arrows[state.sort]}</span></button>
    </th>`;
  }).join("")}</tr>`;
}

function noteCell(c) {
  const n = statusNote(c);
  return `<div class="snote snote-${n.kind}">
    ${n.since ? `<span class="since">Since ${formatDate(n.since)}</span>` : ""}
    <span class="clamp" title="${esc(n.text)}">${esc(n.text)}</span>
  </div>`;
}

function cells(c) {
  const v = currentVersion(c);
  const info = deadlineInfo(c);
  const first = v.notes[0] ? noteParts(v.notes[0]) : null;
  const notes = first
    ? `<span class="note-count">${v.notes.length} note${v.notes.length > 1 ? "s" : ""}</span>
       <span class="note-first" title="${esc(first.text)}"><b>${esc(first.time.slice(3))}</b> ${esc(first.text)}</span>`
    : `<span class="muted">No notes yet</span>`;
  const exp = exportRef(c);
  return {
    id: `<button class="link strong" type="button" data-open="${c.id}">${c.id}</button>`,
    concept: `<button class="link" type="button" data-open="${c.id}">${esc(c.concept)}</button>`,
    status: statusSelect(c, `status-${c.id}`),
    stage: stageSelect(c, `stage-${c.id}`),
    note: noteCell(c),
    hook: `<span class="clamp">${esc(c.hook)}</span>`,
    format: esc(c.format),
    creator: c.creator === "—" ? `<span class="muted">—</span>` : esc(c.creator),
    script: esc(c.script),
    source: `<span class="clamp">${esc(c.source)}</span>`,
    editor: esc(c.editor),
    notes,
    version: `<span class="version">V${v.v}</span>`,
    owner: esc(c.owner),
    week: `<span class="date">${esc(weekLabel(c.week).split(" · ")[0])}</span>
      <span class="muted since">${esc(weekLabel(c.week).split(" · ").slice(1).join(" · "))}</span>`,
    deadline: `<span class="date">${formatDay(c.deadline)}</span>${
      info.kind === "none" ? "" : `<span class="flag flag-${info.kind}">${info.text}</span>`
    }`,
    export:
      exp === "—"
        ? `<span class="muted">—</span>`
        : `<span class="mono demo-reference">${esc(exp)}</span><span class="since">Illustrative reference</span>`,
    launch: launchInfo(c).missed ? `<span class="flag flag-overdue">${esc(launchStatus(c))}</span>` : esc(launchStatus(c)),
  };
}

function renderRows(rows) {
  els.tbody.innerHTML = rows
    .map((c) => {
      const html = cells(c);
      return `<tr class="row-${deadlineInfo(c).kind}" data-row="${c.id}">${COLUMNS.map(
        (col) => `<td class="${col.cls}">${html[col.key]}</td>`,
      ).join("")}</tr>`;
    })
    .join("");
  els.empty.hidden = rows.length > 0;
  els.count.textContent = `${rows.length} of ${creatives.length} creatives`;
}

function render() {
  const focused = document.activeElement;
  const focusKey =
    focused && focused.dataset && focused.dataset.id && focused.dataset.field
      ? `[data-id="${focused.dataset.id}"][data-field="${focused.dataset.field}"]`
      : focused && focused.id === "sort-deadline"
        ? "#sort-deadline"
        : null;
  renderMetrics();
  renderHead();
  renderRows(visibleCreatives());
  if (focusKey && !els.drawer.contains(focused)) {
    const target = document.querySelector(focusKey);
    if (target) target.focus();
  }
  if (state.openId) renderDrawer();
  persistCreatives();
}

function notesList(version) {
  if (!version.notes.length) return `<p class="muted">No editing feedback yet.</p>`;
  return `<ul class="notes">${version.notes
    .map((note) => {
      const { time, text, addedAt } = noteParts(note);
      return `<li>
        <div><span class="mono time">${esc(time)}</span> ${esc(text)}</div>
        <div class="note-added">Added ${esc(formatDateTime(addedAt))}</div>
      </li>`;
    })
    .join("")}</ul>`;
}

function renderDrawer() {
  const c = byId(state.openId);
  if (!c) return;
  const info = deadlineInfo(c);
  const days = daysUntil(c.deadline);
  const deadlineText = isClosed(c)
    ? `${formatDay(c.deadline)} · closed, not tracked for lateness`
    : days < 0
      ? `${formatDay(c.deadline)} · ${-days} day(s) overdue`
      : days === 0
        ? `${formatDay(c.deadline)} · due today`
        : `${formatDay(c.deadline)} · ${days} day(s) left`;
  const n = statusNote(c);
  const versions = [...c.versions].reverse();
  const current = currentVersion(c);
  const exp = exportRef(c);

  els.drawer.innerHTML = `
    <header class="drawer-head">
      <div>
        <p class="eyebrow">${c.id} · ${esc(c.format)}</p>
        <h2 id="drawer-title">${esc(c.concept)}</h2>
        <p class="hook">“${esc(c.hook)}”</p>
      </div>
      <button class="button" id="drawer-close" type="button">Close</button>
    </header>

    <section class="drawer-section">
      <h3>Status and stage</h3>
      <div class="two-col">
        <label class="field"><span>Status</span>${statusSelect(c, "drawer-status")}</label>
        <label class="field"><span>Production Stage</span>${stageSelect(c, "drawer-stage")}</label>
      </div>
      <div class="why why-${n.kind}">
        <p><b>${esc(n.label)}:</b> ${esc(n.text)}${n.since ? ` <span class="muted">(since ${formatDate(n.since)})</span>` : ""}</p>
        ${REASON_STATUSES.includes(c.status) ? `<button class="button small" id="edit-note" type="button">Edit reason</button>` : ""}
      </div>
      <p class="why why-${info.kind}">
        <b>Deadline:</b> ${esc(deadlineText)}${info.kind === "none" ? "" : ` <span class="flag flag-${info.kind}">${info.text}</span>`}
      </p>
      <label class="field">
        <span>Push Week (deadline is the Friday)</span>
        <select id="drawer-week" data-week="${c.id}"${isClosed(c) ? " disabled" : ""}>${weekOptions(c)}</select>
      </label>
    </section>

    <section class="drawer-section">
      <h3>Ownership</h3>
      <dl class="facts">
        <dt>Creative Owner</dt><dd>${esc(c.owner)}</dd>
        <dt>Creator</dt><dd>${c.creator === "—" ? "— (not needed for this format)" : esc(c.creator)}</dd>
        <dt>Editor</dt><dd>${esc(c.editor)}</dd>
      </dl>
    </section>

    <section class="drawer-section">
      <h3>Brief and assets</h3>
      <dl class="facts">
        <dt>Script / Brief</dt><dd>${esc(c.script)}</dd>
        <dt>Source Assets</dt><dd>${esc(c.source)}</dd>
      </dl>
    </section>

    <section class="drawer-section">
      <h3>Editing notes · Version ${current.v} (current)</h3>
      ${notesList(current)}
      <form class="note-form" id="note-form" novalidate>
        <input id="note-time" inputmode="numeric" placeholder="00:00:00" aria-label="Timecode (hh:mm:ss)" maxlength="8" />
        <input id="note-text" placeholder="Editing instruction" aria-label="Editing instruction" maxlength="100" />
        <button class="button" type="submit">Add note</button>
      </form>
    </section>

    <section class="drawer-section">
      <h3>Version history</h3>
      <ol class="versions">
        ${versions
          .map(
            (v) => `<li>
              <div class="version-head"><span class="version">V${v.v}</span>
                ${v.v === current.v ? `<span class="tag current">Current</span>` : ""}
                <span class="muted">${formatDate(v.date)}</span></div>
              <p>${esc(v.summary)}</p>
              ${v.v === current.v ? "" : notesList(v)}
            </li>`,
          )
          .join("")}
      </ol>
    </section>

    <section class="drawer-section">
      <h3>Final export and launch handoff</h3>
      <dl class="facts">
        <dt>Final Export</dt><dd>${
          exp === "—"
            ? "— (none yet)"
            : `<span class="mono\">${esc(exp)}</span><span class=\"reference-note\">Illustrative file reference only — not a downloadable file.</span>`
        }</dd>
        <dt>Launch Status</dt><dd>${esc(launchStatus(c))}</dd>
      </dl>
    </section>

    <section class="drawer-section">
      <h3>Activity History</h3>
      <p class="section-note">Oldest first. Fictional seed events keep their recorded date when no time was originally stored.</p>
      <ul class="log">
        ${[...c.log]
          .map(activityParts)
          .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime())
          .map(
            ({ at, text }) =>
              `<li><time class="activity-time" datetime="${esc(at)}">${esc(formatDateTime(at))}</time><span>${esc(text)}</span></li>`,
          )
          .join("")}
      </ul>
    </section>`;
}

let lastOpener = null;

function openDrawer(id, opener) {
  state.openId = id;
  lastOpener = opener || null;
  renderDrawer();
  els.drawer.hidden = false;
  els.scrim.hidden = false;
  $("#drawer-close").focus();
}

function closeDrawer() {
  state.openId = null;
  els.drawer.hidden = true;
  els.scrim.hidden = true;
  if (lastOpener && document.contains(lastOpener)) lastOpener.focus();
}

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (els.toast.hidden = true), 6000);
}

function refocus(id) {
  const target = id && document.getElementById(id);
  if (target) target.focus();
}

// Reason dialog: At Risk, Blocked and Dropped cannot be saved without an explanation.
let pending = null;

function askReason(c, status, focusId) {
  pending = { id: c.id, status, focusId };
  els.reasonTitle.textContent = `${c.id} · ${status}`;
  els.reasonHint.textContent = REASON_HINTS[status];
  els.reasonText.value = c.status === status ? c.note : "";
  els.dialog.showModal();
  els.reasonText.focus();
}

function applyChange(target) {
  const c = byId(target.dataset.id);
  const field = target.dataset.field;
  const value = target.value;
  if (!c || c[field] === value) return;

  const problem = validateChange(c, field, value);
  if (problem) {
    showToast(problem);
    render();
    return refocus(target.id);
  }
  if (field === "status" && REASON_STATUSES.includes(value)) return askReason(c, value, target.id);

  if (field === "status") setStatus(c, value, "");
  else setStage(c, value);
  render();
  refocus(target.id);
}

// A creative can be moved to this week or later; its current week is always listed.
function weekOptions(c) {
  const weeks = new Set([c.week, ...[0, 1, 2, 3].map(weekStart)]);
  return [...weeks]
    .sort()
    .map((w) => `<option value="${w}"${w === c.week ? " selected" : ""}>${esc(weekLabel(w))}</option>`)
    .join("");
}

function moveWeek(c, week) {
  if (isClosed(c)) return showToast(`${c.id} is ${c.status}. Reopen it before changing the push week.`);
  c.week = week;
  c.deadline = fridayOf(week);
  stamp(c, `Moved to ${weekLabel(week)}. Deadline ${formatDay(c.deadline)}.`);
  persistCreatives();
  populateFilters();
  render();
  refocus("drawer-week");
}

function populateFilters() {
  const unique = (key) => [...new Set(creatives.map((c) => c[key]))].sort();
  const fill = (el, label, values, selected = "all") => {
    el.innerHTML = `<option value="all">${label}</option>${values
      .map(([value, text]) => `<option value="${esc(value)}"${value === selected ? " selected" : ""}>${esc(text)}</option>`)
      .join("")}`;
  };
  const same = (list) => list.map((v) => [v, v]);
  if (!unique("week").includes(state.week)) state.week = "all";
  fill(els.status, "All statuses", same(STATUSES));
  fill(els.stage, "All stages", same(STAGES));
  fill(els.editor, "All editors", same(unique("editor")));
  fill(
    els.creator,
    "All creators",
    unique("creator").map((value) => [value, value === "—" ? "Not assigned" : value]),
  );
  fill(els.format, "All formats", same(unique("format")));
  fill(els.week, "All weeks", unique("week").map((w) => [w, weekLabel(w)]), state.week);
}

function addNote(form) {
  const c = byId(state.openId);
  const time = $("#note-time").value.trim();
  const text = $("#note-text").value.trim();
  if (!/^\d{2}:[0-5]\d:[0-5]\d$/.test(time)) return showToast("Use the timecode format 00:00:00 (hh:mm:ss).");
  if (!text) return showToast("Add the editing instruction for this timecode.");
  const notes = currentVersion(c).notes;
  const addedAt = new Date().toISOString();
  notes.push({ time, text, addedAt });
  notes.sort((a, b) => noteParts(a).time.localeCompare(noteParts(b).time));
  stamp(c, `Note added to V${currentVersion(c).v} at ${time}.`);
  persistCreatives();
  render();
  refocus("note-time");
}

function bind() {
  els.search.addEventListener("input", () => {
    state.search = els.search.value;
    render();
  });
  [
    ["status", els.status],
    ["stage", els.stage],
    ["editor", els.editor],
    ["creator", els.creator],
    ["format", els.format],
    ["week", els.week],
  ].forEach(([key, el]) =>
    el.addEventListener("change", () => {
      state[key] = el.value;
      render();
    }),
  );
  els.clear.addEventListener("click", () => {
    Object.assign(state, { search: "", status: "all", stage: "all", editor: "all", creator: "all", format: "all", week: "all" });
    els.search.value = "";
    [els.status, els.stage, els.editor, els.creator, els.format, els.week].forEach((el) => (el.value = "all"));
    render();
  });
  els.reset.addEventListener("click", resetCreatives);

  document.addEventListener("change", (event) => {
    if (event.target.matches("select[data-field]")) applyChange(event.target);
    if (event.target.matches("select[data-week]")) moveWeek(byId(event.target.dataset.week), event.target.value);
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "note-form") {
      event.preventDefault();
      addNote(event.target);
    }
  });

  els.reasonForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = els.reasonText.value.trim();
    if (text.length < 8) return showToast("Add a short reason (at least 8 characters).");
    const { id, status, focusId } = pending;
    pending = null;
    setStatus(byId(id), status, text);
    els.dialog.close();
    render();
    refocus(focusId);
  });
  $("#reason-cancel").addEventListener("click", () => els.dialog.close());
  // Closing without saving puts the dropdown back to the stored value.
  els.dialog.addEventListener("close", () => {
    const focusId = pending && pending.focusId;
    pending = null;
    render();
    refocus(focusId);
  });

  document.addEventListener("click", (event) => {
    const open = event.target.closest("[data-open]");
    if (open) return openDrawer(open.dataset.open, open);
    if (event.target.closest("#sort-deadline")) {
      state.sort = { none: "asc", asc: "desc", desc: "none" }[state.sort];
      render();
    }
    if (event.target.id === "edit-note") askReason(byId(state.openId), byId(state.openId).status, "edit-note");
    if (event.target.id === "drawer-close" || event.target === els.scrim) closeDrawer();
  });

  document.addEventListener("keydown", (event) => {
    if (!state.openId || els.dialog.open) return;
    if (event.key === "Escape") return closeDrawer();
    if (event.key !== "Tab") return;
    const focusable = [...els.drawer.querySelectorAll("button, select:not([disabled]), input")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

els.today.textContent = `Today: ${new Date().toLocaleDateString("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
})}`;
const restoreMessage = restorePersistedCreatives();
populateFilters();
bind();
render();
if (restoreMessage) showToast(restoreMessage);
