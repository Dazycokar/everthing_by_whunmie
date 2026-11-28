import type { ChatSettings } from "./db";

/** Whunmie counts as active while the admin area has been open (in a visible tab) in the last 10 minutes. */
const IDLE_MS = 10 * 60 * 1000;

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The current day and minutes-since-midnight in Lagos, wherever the server runs. */
function lagosNow(at: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    day: DAY_NAMES.indexOf(get("weekday")),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export type Reason = "online" | "manual" | "hours" | "idle";

/** Whether clients should see Whunmie as available right now, and if not, why. */
export function availability(chat: ChatSettings, lastSeen: Date | null, at = new Date()): { available: boolean; reason: Reason } {
  if (chat.manualAway) return { available: false, reason: "manual" };
  if (chat.useHours) {
    const { day, minutes } = lagosNow(at);
    const open = chat.days.includes(day) && minutes >= toMinutes(chat.openTime) && minutes < toMinutes(chat.closeTime);
    if (!open) return { available: false, reason: "hours" };
  }
  if (!lastSeen || at.getTime() - lastSeen.getTime() > IDLE_MS) return { available: false, reason: "idle" };
  return { available: true, reason: "online" };
}

function clock(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

function daysText(days: number[]) {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  if (sorted.length === 7) return "every day";
  const run = sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  if (sorted.length > 2 && run) return `${DAY_NAMES[sorted[0]]} to ${DAY_NAMES[sorted[sorted.length - 1]]}`;
  return sorted.map((d) => DAY_NAMES[d]).join(", ");
}

/** What clients see about Whunmie's status. */
export function publicPresence(chat: ChatSettings, lastSeen: Date | null) {
  const { available } = availability(chat, lastSeen);
  const note = chat.useHours ? `Replies ${daysText(chat.days)}, ${clock(chat.openTime)} to ${clock(chat.closeTime)} (Lagos time).` : "";
  return { available, note };
}
