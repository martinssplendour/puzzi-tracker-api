const STORAGE_KEY = "cycleCompass.v1";
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const fullDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric"
});

const shortDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric"
});

const monthFormatter = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric"
});

const state = {
  settings: {
    lastPeriodStart: "",
    cycleLength: 28,
    periodLength: 5
  },
  periodStarts: [],
  logs: [],
  viewMonth: startOfMonth(new Date())
};

const el = {
  settingsForm: document.getElementById("settingsForm"),
  lastPeriodStart: document.getElementById("lastPeriodStart"),
  cycleLength: document.getElementById("cycleLength"),
  periodLength: document.getElementById("periodLength"),
  recordToday: document.getElementById("recordToday"),
  clearData: document.getElementById("clearData"),

  nextPeriodDate: document.getElementById("nextPeriodDate"),
  daysUntil: document.getElementById("daysUntil"),
  fertileWindow: document.getElementById("fertileWindow"),
  ovulationDate: document.getElementById("ovulationDate"),
  phaseBadge: document.getElementById("phaseBadge"),

  prevMonth: document.getElementById("prevMonth"),
  nextMonth: document.getElementById("nextMonth"),
  monthLabel: document.getElementById("monthLabel"),
  calendar: document.getElementById("calendar"),

  logForm: document.getElementById("logForm"),
  logDate: document.getElementById("logDate"),
  mood: document.getElementById("mood"),
  symptoms: document.getElementById("symptoms"),
  notes: document.getElementById("notes"),
  logList: document.getElementById("logList"),

  periodHistory: document.getElementById("periodHistory"),
  historySummary: document.getElementById("historySummary"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  chatList: document.getElementById("chatList"),
  notificationList: document.getElementById("notificationList")
};

let realtimeInitialized = false;
let lastNotificationFetchAt = new Date(0).toISOString();
let supabaseClient = null;
let companionUserId = "";

async function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;

  const cfgResp = await fetch("/api/public/supabase");
  if (!cfgResp.ok) {
    throw new Error("Supabase config unavailable");
  }

  const cfg = await cfgResp.json();
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    throw new Error("Supabase config incomplete");
  }

  const mod = await import("https://esm.sh/@supabase/supabase-js@2");
  const createClient = mod.createClient;
  supabaseClient = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  return supabaseClient;
}

async function ensureDashboardUser() {
  const client = await getSupabaseClient();
  const { data } = await client.auth.getUser();
  const user = data?.user;

  if (!user?.id) {
    window.location.href = "login.html";
    throw new Error("Not authenticated");
  }

  companionUserId = user.id;

  client.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      window.location.href = "login.html";
    }
  });

  return user;
}

async function getAccessTokenOrRedirect() {
  const client = await getSupabaseClient();
  const { data } = await client.auth.getSession();
  const token = data?.session?.access_token;

  if (!token) {
    window.location.href = "login.html";
    throw new Error("Missing auth token");
  }

  return token;
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function toISO(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseISO(iso) {
  if (!iso || typeof iso !== "string") {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function startOfDay(date) {
  const output = new Date(date);
  output.setHours(0, 0, 0, 0);
  return output;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addDays(date, days) {
  const output = new Date(date);
  output.setDate(output.getDate() + days);
  return output;
}

function dayDiff(fromDate, toDate) {
  const from = startOfDay(fromDate).getTime();
  const to = startOfDay(toDate).getTime();
  return Math.round((to - from) / MS_PER_DAY);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function uniqueSortedDates(items) {
  return [...new Set(items.filter(Boolean))].sort((a, b) => parseISO(a) - parseISO(b));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return;
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      if (parsed.settings && typeof parsed.settings === "object") {
        state.settings = {
          ...state.settings,
          ...parsed.settings
        };
      }

      if (Array.isArray(parsed.periodStarts)) {
        state.periodStarts = parsed.periodStarts;
      }

      if (Array.isArray(parsed.logs)) {
        state.logs = parsed.logs;
      }
    }
  } catch {
    // Ignore malformed data and continue with defaults.
  }

  normalizeState();
}

function saveState() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      settings: state.settings,
      periodStarts: state.periodStarts,
      logs: state.logs
    })
  );
}

function normalizeState() {
  state.settings.cycleLength = clamp(Number(state.settings.cycleLength) || 28, 20, 45);
  state.settings.periodLength = clamp(Number(state.settings.periodLength) || 5, 2, 10);

  if (parseISO(state.settings.lastPeriodStart) === null) {
    state.settings.lastPeriodStart = "";
  }

  state.periodStarts = uniqueSortedDates(state.periodStarts.filter((iso) => parseISO(iso)));

  if (state.settings.lastPeriodStart) {
    state.periodStarts = uniqueSortedDates([...state.periodStarts, state.settings.lastPeriodStart]);
  }

  if (state.periodStarts.length) {
    state.settings.lastPeriodStart = state.periodStarts[state.periodStarts.length - 1];
  }

  state.logs = state.logs
    .filter((item) => item && parseISO(item.date))
    .map((item) => ({
      date: item.date,
      mood: typeof item.mood === "string" ? item.mood.trim() : "",
      symptoms: typeof item.symptoms === "string" ? item.symptoms.trim() : "",
      notes: typeof item.notes === "string" ? item.notes.trim() : ""
    }));

  state.logs.sort((a, b) => parseISO(b.date) - parseISO(a.date));
}

function getLatestPeriodStart() {
  if (state.periodStarts.length) {
    return parseISO(state.periodStarts[state.periodStarts.length - 1]);
  }

  return parseISO(state.settings.lastPeriodStart);
}

function estimateCycleLength() {
  if (state.periodStarts.length < 2) {
    return clamp(Number(state.settings.cycleLength) || 28, 20, 45);
  }

  const intervals = [];
  for (let i = 1; i < state.periodStarts.length; i += 1) {
    const previous = parseISO(state.periodStarts[i - 1]);
    const current = parseISO(state.periodStarts[i]);
    const diff = dayDiff(previous, current);

    if (diff >= 15 && diff <= 60) {
      intervals.push(diff);
    }
  }

  if (!intervals.length) {
    return clamp(Number(state.settings.cycleLength) || 28, 20, 45);
  }

  const average = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
  return clamp(Math.round(average), 20, 45);
}

function getCycleSnapshot() {
  const latestStart = getLatestPeriodStart();
  if (!latestStart) {
    return null;
  }

  const cycleLength = estimateCycleLength();
  const periodLength = clamp(Number(state.settings.periodLength) || 5, 2, 10);
  const ovulationOffset = cycleLength - 14;

  const today = startOfDay(new Date());
  let cycleStart = startOfDay(latestStart);

  while (addDays(cycleStart, cycleLength) <= today) {
    cycleStart = addDays(cycleStart, cycleLength);
  }

  const cycleOffsetToday = dayDiff(cycleStart, today);

  const nextPeriod = addDays(cycleStart, cycleLength);
  const thisCycleOvulation = addDays(cycleStart, ovulationOffset);
  const thisFertileStart = addDays(cycleStart, ovulationOffset - 5);
  const thisFertileEnd = addDays(cycleStart, ovulationOffset + 1);

  let upcomingFertileStart = thisFertileStart;
  let upcomingFertileEnd = thisFertileEnd;
  let upcomingOvulation = thisCycleOvulation;

  if (today > startOfDay(thisFertileEnd)) {
    upcomingFertileStart = addDays(thisFertileStart, cycleLength);
    upcomingFertileEnd = addDays(thisFertileEnd, cycleLength);
    upcomingOvulation = addDays(thisCycleOvulation, cycleLength);
  }

  let phase = "Follicular";
  if (cycleOffsetToday < periodLength) {
    phase = "Menstrual";
  } else if (cycleOffsetToday === ovulationOffset) {
    phase = "Ovulation";
  } else if (cycleOffsetToday >= ovulationOffset - 5 && cycleOffsetToday <= ovulationOffset + 1) {
    phase = "Fertile window";
  } else if (cycleOffsetToday > ovulationOffset + 1) {
    phase = "Luteal";
  }

  return {
    cycleStart,
    cycleLength,
    periodLength,
    ovulationOffset,
    nextPeriod,
    upcomingFertileStart,
    upcomingFertileEnd,
    upcomingOvulation,
    daysUntilNextPeriod: dayDiff(today, nextPeriod),
    phase
  };
}

function getDayCategory(date, snapshot) {
  if (!snapshot) {
    return { period: false, fertile: false, ovulation: false };
  }

  const offset = ((dayDiff(snapshot.cycleStart, date) % snapshot.cycleLength) + snapshot.cycleLength) % snapshot.cycleLength;

  const period = offset < snapshot.periodLength;
  const ovulation = offset === snapshot.ovulationOffset;
  const fertile = offset >= snapshot.ovulationOffset - 5 && offset <= snapshot.ovulationOffset + 1;

  return { period, fertile, ovulation };
}

function applyStateToForm() {
  if (!state.settings.lastPeriodStart) {
    const defaultStart = addDays(new Date(), -14);
    state.settings.lastPeriodStart = toISO(defaultStart);
    state.periodStarts = uniqueSortedDates([...state.periodStarts, state.settings.lastPeriodStart]);
    saveState();
  }

  el.lastPeriodStart.value = state.settings.lastPeriodStart;
  el.cycleLength.value = String(state.settings.cycleLength);
  el.periodLength.value = String(state.settings.periodLength);
  el.logDate.value = toISO(new Date());
}

function renderPredictions(snapshot) {
  if (!snapshot) {
    el.nextPeriodDate.textContent = "-";
    el.daysUntil.textContent = "-";
    el.fertileWindow.textContent = "-";
    el.ovulationDate.textContent = "-";
    el.phaseBadge.textContent = "-";
    return;
  }

  el.nextPeriodDate.textContent = fullDateFormatter.format(snapshot.nextPeriod);

  if (snapshot.daysUntilNextPeriod === 0) {
    el.daysUntil.textContent = "Starts today";
  } else if (snapshot.daysUntilNextPeriod === 1) {
    el.daysUntil.textContent = "1 day";
  } else {
    el.daysUntil.textContent = `${snapshot.daysUntilNextPeriod} days`;
  }

  el.fertileWindow.textContent = `${shortDateFormatter.format(snapshot.upcomingFertileStart)} to ${shortDateFormatter.format(snapshot.upcomingFertileEnd)}`;
  el.ovulationDate.textContent = fullDateFormatter.format(snapshot.upcomingOvulation);
  el.phaseBadge.textContent = snapshot.phase;
}

function renderCalendar(snapshot) {
  const viewStart = startOfMonth(state.viewMonth);
  const year = viewStart.getFullYear();
  const month = viewStart.getMonth();

  el.monthLabel.textContent = monthFormatter.format(viewStart);
  el.calendar.innerHTML = "";

  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = toISO(new Date());

  for (let i = 0; i < firstWeekday; i += 1) {
    const spacer = document.createElement("div");
    spacer.className = "calendar-empty";
    el.calendar.appendChild(spacer);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const iso = toISO(date);
    const category = getDayCategory(date, snapshot);

    const classes = ["calendar-day"];
    if (category.period) classes.push("period");
    if (category.fertile) classes.push("fertile");
    if (category.ovulation) classes.push("ovulation");
    if (iso === todayIso) classes.push("today");
    if (state.periodStarts.includes(iso)) classes.push("actual-start");
    if (state.logs.some((log) => log.date === iso)) classes.push("has-log");

    const button = document.createElement("button");
    button.type = "button";
    button.className = classes.join(" ");
    button.dataset.date = iso;
    button.setAttribute("aria-label", `Open log for ${fullDateFormatter.format(date)}`);

    let flagClass = "";
    if (category.ovulation) {
      flagClass = "ovulation";
    } else if (category.fertile) {
      flagClass = "fertile";
    } else if (category.period) {
      flagClass = "period";
    }

    button.innerHTML = `<span class="day-num">${day}</span>${flagClass ? `<span class="flag dot ${flagClass}" aria-hidden="true"></span>` : ""}`;
    el.calendar.appendChild(button);
  }
}

function renderLogs() {
  el.logList.innerHTML = "";

  if (!state.logs.length) {
    const empty = document.createElement("li");
    empty.className = "log-item";
    empty.textContent = "No logs yet.";
    el.logList.appendChild(empty);
    return;
  }

  state.logs.slice(0, 12).forEach((entry) => {
    const item = document.createElement("li");
    item.className = "log-item";

    const header = document.createElement("strong");
    header.textContent = fullDateFormatter.format(parseISO(entry.date));

    const meta = document.createElement("div");
    meta.className = "log-meta";
    const details = [];
    if (entry.mood) details.push(`Mood: ${entry.mood}`);
    if (entry.symptoms) details.push(`Symptoms: ${entry.symptoms}`);
    meta.textContent = details.length ? details.join(" | ") : "No mood or symptoms recorded.";

    item.appendChild(header);
    item.appendChild(meta);

    if (entry.notes) {
      const notes = document.createElement("div");
      notes.className = "log-notes";
      notes.textContent = entry.notes;
      item.appendChild(notes);
    }

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.dataset.removeLog = entry.date;
    removeButton.textContent = "Delete";
    removeButton.style.marginTop = "0.45rem";
    item.appendChild(removeButton);

    el.logList.appendChild(item);
  });
}

function renderPeriodHistory() {
  el.periodHistory.innerHTML = "";

  if (!state.periodStarts.length) {
    const empty = document.createElement("li");
    empty.className = "history-item";
    empty.textContent = "No period starts recorded.";
    el.periodHistory.appendChild(empty);
    el.historySummary.textContent = "";
    return;
  }

  const descending = [...state.periodStarts].reverse();

  descending.forEach((iso) => {
    const row = document.createElement("li");
    row.className = "history-item";

    const label = document.createElement("strong");
    label.textContent = fullDateFormatter.format(parseISO(iso));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.dataset.removeStart = iso;
    removeButton.textContent = "Remove";

    row.appendChild(label);
    row.appendChild(removeButton);
    el.periodHistory.appendChild(row);
  });

  const estimated = estimateCycleLength();
  el.historySummary.textContent = `Recorded starts: ${state.periodStarts.length}. Estimated average cycle: ${estimated} days.`;
}

async function apiRequest(path, options = {}) {
  const token = await getAccessTokenOrRedirect();

  let response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  if (response.status === 401) {
    const refreshedToken = await getAccessTokenOrRedirect();
    response = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${refreshedToken}`,
        ...(options.headers || {})
      }
    });
  }

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json();
}
function renderChatHistory(messages) {
  if (!el.chatList) {
    return;
  }
  el.chatList.innerHTML = "";
  if (!messages.length) {
    const item = document.createElement("li");
    item.className = "log-item";
    item.textContent = "No chat yet. Ask the companion about your cycle stages.";
    el.chatList.appendChild(item);
    return;
  }

  messages.slice(-10).forEach((message) => {
    const item = document.createElement("li");
    item.className = "log-item";
    const role = message.role === "assistant" ? "Companion" : "You";
    item.innerHTML = `<strong>${role}</strong><div class="log-meta">${message.text}</div>`;
    el.chatList.appendChild(item);
  });
}

function renderNotifications(items) {
  if (!el.notificationList) {
    return;
  }
  if (items.length === 0) {
    return;
  }
  items.forEach((notification) => {
    const item = document.createElement("li");
    item.className = "log-item";
    item.innerHTML = `<strong>${notification.title}</strong><div class="log-meta">${notification.body}</div>`;
    el.notificationList.prepend(item);

    if (window.Notification && Notification.permission === "granted") {
      // eslint-disable-next-line no-new
      new Notification(notification.title, { body: notification.body });
    }
  });
}

async function refreshCompanion() {
  const [chat, notifications] = await Promise.all([
    apiRequest(`/api/companion/chat`),
    apiRequest(`/api/companion/notifications?since=${encodeURIComponent(lastNotificationFetchAt)}`)
  ]);

  renderChatHistory(chat);
  renderNotifications(notifications);
  lastNotificationFetchAt = new Date().toISOString();

  await Promise.all(
    notifications.map((n) =>
      apiRequest(`/api/companion/notifications/${n.id}/delivered`, {
        method: "PATCH"
      })
    )
  );
}


async function initRealtimeNotifications() {
  if (realtimeInitialized) {
    return;
  }

  try {
    const cfgResp = await fetch("/api/public/supabase");
    if (!cfgResp.ok) return;

    const cfg = await cfgResp.json();
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;

    const mod = await import("https://esm.sh/@supabase/supabase-js@2");
    const createClient = mod.createClient;
    const supabase = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

    const token = await getAccessTokenOrRedirect();
    supabase.realtime.setAuth(token);

    supabase
      .channel(`companion-notifications-${companionUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "companion_notifications",
          filter: `user_id=eq.${companionUserId}`
        },
        async () => {
          await refreshCompanion();
        }
      )
      .subscribe();

    realtimeInitialized = true;
  } catch {
    // Polling fallback remains active.
  }
}
function render() {
  normalizeState();
  saveState();

  const snapshot = getCycleSnapshot();
  renderPredictions(snapshot);
  renderCalendar(snapshot);
  renderLogs();
  renderPeriodHistory();
  refreshCompanion().catch(() => {});
}

function upsertLog(entry) {
  const existingIndex = state.logs.findIndex((item) => item.date === entry.date);

  if (existingIndex >= 0) {
    state.logs[existingIndex] = entry;
  } else {
    state.logs.push(entry);
  }

  state.logs.sort((a, b) => parseISO(b.date) - parseISO(a.date));
}


async function handleLogout() {
  try {
    const client = await getSupabaseClient();
    await client.auth.signOut();
  } catch {
    // ignore
  }
  localStorage.removeItem("puzzi.session");
  window.location.href = "login.html";
}
function initializeEvents() {
  el.settingsForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const lastStart = el.lastPeriodStart.value;
    if (!parseISO(lastStart)) {
      return;
    }

    state.settings.lastPeriodStart = lastStart;
    state.settings.cycleLength = clamp(Number(el.cycleLength.value) || 28, 20, 45);
    state.settings.periodLength = clamp(Number(el.periodLength.value) || 5, 2, 10);
    state.periodStarts = uniqueSortedDates([...state.periodStarts, lastStart]);

    render();
  });

  el.recordToday.addEventListener("click", () => {
    const today = toISO(new Date());
    state.settings.lastPeriodStart = today;
    state.periodStarts = uniqueSortedDates([...state.periodStarts, today]);
    el.lastPeriodStart.value = today;
    render();
  });

  el.clearData.addEventListener("click", () => {
    const confirmed = window.confirm("Clear all saved cycle data and logs from this browser?");
    if (!confirmed) {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
    state.settings = {
      lastPeriodStart: "",
      cycleLength: 28,
      periodLength: 5
    };
    state.periodStarts = [];
    state.logs = [];

    applyStateToForm();
    render();
  });

  el.prevMonth.addEventListener("click", () => {
    state.viewMonth = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() - 1, 1);
    renderCalendar(getCycleSnapshot());
  });

  el.nextMonth.addEventListener("click", () => {
    state.viewMonth = new Date(state.viewMonth.getFullYear(), state.viewMonth.getMonth() + 1, 1);
    renderCalendar(getCycleSnapshot());
  });

  el.calendar.addEventListener("click", (event) => {
    const target = event.target.closest("button[data-date]");
    if (!target) {
      return;
    }

    const iso = target.dataset.date;
    el.logDate.value = iso;
    el.notes.focus();
  });

  el.logForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const date = el.logDate.value;
    if (!parseISO(date)) {
      return;
    }

    upsertLog({
      date,
      mood: el.mood.value.trim(),
      symptoms: el.symptoms.value.trim(),
      notes: el.notes.value.trim()
    });

    el.logForm.reset();
    el.logDate.value = date;
    render();
  });

  el.logList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-remove-log]");
    if (!button) {
      return;
    }

    const removeDate = button.dataset.removeLog;
    state.logs = state.logs.filter((entry) => entry.date !== removeDate);
    render();
  });

  el.periodHistory.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-remove-start]");
    if (!button) {
      return;
    }

    const removeStart = button.dataset.removeStart;
    state.periodStarts = state.periodStarts.filter((iso) => iso !== removeStart);

    if (state.periodStarts.length) {
      state.settings.lastPeriodStart = state.periodStarts[state.periodStarts.length - 1];
    } else {
      state.settings.lastPeriodStart = "";
    }

    el.lastPeriodStart.value = state.settings.lastPeriodStart;
    render();
  });

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      handleLogout().catch(() => { window.location.href = "login.html"; });
    });
  }

  if (el.chatForm) {
    el.chatForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const text = el.chatInput.value.trim();
      if (!text) {
        return;
      }

      try {
        await apiRequest(`/api/companion/chat`, {
          method: "POST",
          body: JSON.stringify({ text })
        });
        el.chatInput.value = "";
        await refreshCompanion();
      } catch {
        // Ignore network failures in UI.
      }
    });
  }
}

async function bootstrap() {
  await ensureDashboardUser();
  loadState();
  applyStateToForm();
  initializeEvents();
  render();
  initRealtimeNotifications().catch(() => {});

  if (window.Notification && Notification.permission === "default") {
    Notification.requestPermission().catch(() => {});
  }
  setInterval(() => {
    refreshCompanion().catch(() => {});
  }, 60 * 1000);
}
bootstrap().catch(() => { window.location.href = "login.html"; });












