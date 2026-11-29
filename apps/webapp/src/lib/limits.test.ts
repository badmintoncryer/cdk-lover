import { describe, expect, it } from 'vitest';
import { LEGACY_MAX_BODY, MAX_BODY, maxEditBody } from './limits';

describe('maxEditBody', () => {
  it('caps a short post at the current limit', () => {
    expect(maxEditBody('hi')).toBe(MAX_BODY);
  });
  it('lets an older, longer post keep its length but not grow', () => {
    expect(maxEditBody('a'.repeat(320))).toBe(320);
  });
  it('never exceeds the old limit', () => {
    expect(maxEditBody('a'.repeat(500))).toBe(LEGACY_MAX_BODY);
  });
});
