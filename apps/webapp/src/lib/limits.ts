/** Limits shared by the browser and the server; nothing here may import server-only code. */

/** One post: room for an opinion and its reason, small enough that one note never fills the screen. */
export const MAX_BODY = 200;
/** Posts made before the cap dropped from 400 can still be edited, but not grown past their old length. */
export const LEGACY_MAX_BODY = 400;

/** The longest body an edit of `current` may save. */
export function maxEditBody(current: string): number {
  return Math.min(LEGACY_MAX_BODY, Math.max(MAX_BODY, current.length));
}
