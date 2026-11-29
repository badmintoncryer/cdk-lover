/** Limits shared by the browser and the server; nothing here may import server-only code. */

/**
 * Post length, counted the way X (Twitter) does: Latin and other narrow scripts weigh 1, while
 * CJK, kana, full-width forms and emoji weigh 2. 300 units holds about 150 Japanese characters or
 * 300 English ones, so a post carries about the same amount in either language.
 */
export const MAX_BODY = 300;
/** Posts made under the old 400-character cap can still be edited, but not grown past their length. */
export const LEGACY_MAX_BODY = 800;
/** No body this many characters long can be within LEGACY_MAX_BODY; a cheap first bound for zod. */
export const MAX_BODY_CHARS = LEGACY_MAX_BODY;

function weight(cp: number): number {
  return cp <= 0x10ff ||
    (cp >= 0x2000 && cp <= 0x200d) ||
    (cp >= 0x2010 && cp <= 0x201f) ||
    (cp >= 0x2032 && cp <= 0x2037)
    ? 1
    : 2;
}

/** Weighted length of `text`: 1 per narrow character, 2 per wide one. */
export function bodyLength(text: string): number {
  let n = 0;
  for (const ch of text) n += weight(ch.codePointAt(0)!);
  return n;
}

/** The longest weighted body an edit of `current` may save. */
export function maxEditBody(current: string): number {
  return Math.min(LEGACY_MAX_BODY, Math.max(MAX_BODY, bodyLength(current)));
}
