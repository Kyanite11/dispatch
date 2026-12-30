// Dispatch comes out on Tuesday and Friday mornings, at 7 in New York (8 in summer).
// GitHub starts its timers hours late, so each edition is made ahead, from the afternoon before,
// and the page opens it when its time has come (src/edition.ts).
const DAYS = [2, 5], HOUR = 12, AHEAD = 20 * 36e5; // Tuesday and Friday, in UTC

const openings = (from) => Array.from({ length: 16 }, (_, d) => new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() - 7 + d, HOUR))).filter((t) => DAYS.includes(t.getUTCDay()));

/** The edition being worked on: the last one whose making has begun. It stays that one until it's out or the next begins. */
export const slotOf = (now) => openings(now).findLast((t) => t - AHEAD <= now);
/** The one after that. */
export const nextAfter = (t) => openings(new Date(+t)).find((x) => x - t > 36e5);
