import { describe, expect, it } from 'vitest';
import { isInlineProfilePhoto } from './inline-profile-photo.js';

describe('isInlineProfilePhoto', () => {
  it('rejects a data URI so it cannot be stored on the user row', () => {
    expect(isInlineProfilePhoto('data:image/jpeg;base64,abcd')).toBe(true);
  });

  it('allows a hosted photo URL and a cleared photo', () => {
    expect(
      isInlineProfilePhoto('https://api.example.test/profile-photos/user-1/photo'),
    ).toBe(false);
    expect(isInlineProfilePhoto(null)).toBe(false);
    expect(isInlineProfilePhoto(undefined)).toBe(false);
  });
});
