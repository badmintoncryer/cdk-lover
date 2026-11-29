import { describe, expect, it } from 'vitest';
import { bodyLength, LEGACY_MAX_BODY, MAX_BODY, maxEditBody } from './limits';

describe('bodyLength', () => {
  it('counts Latin as 1 and Japanese as 2', () => {
    expect(bodyLength('CDK')).toBe(3);
    expect(bodyLength('最高')).toBe(4);
    expect(bodyLength('CDK最高!')).toBe(8);
  });
  it('counts full-width punctuation and emoji as 2, curly quotes as 1', () => {
    expect(bodyLength('。')).toBe(2);
    expect(bodyLength('👍')).toBe(2);
    expect(bodyLength('“ok”')).toBe(4);
  });
  it('fits about 150 Japanese or 300 English characters', () => {
    expect(bodyLength('あ'.repeat(150))).toBe(MAX_BODY);
    expect(bodyLength('a'.repeat(300))).toBe(MAX_BODY);
  });
});

describe('maxEditBody', () => {
  it('caps a short post at the current limit', () => {
    expect(maxEditBody('hi')).toBe(MAX_BODY);
  });
  it('lets an older, longer post keep its length but not grow', () => {
    expect(maxEditBody('あ'.repeat(200))).toBe(400);
  });
  it('never exceeds the old limit', () => {
    expect(maxEditBody('あ'.repeat(500))).toBe(LEGACY_MAX_BODY);
  });
});
