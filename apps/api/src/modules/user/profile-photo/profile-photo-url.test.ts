import { describe, expect, it } from 'vitest';
import {
  parseProfilePhotoUrl,
  profilePhotoPublicUrl,
} from './profile-photo-url.js';

const origin = 'https://api.example.test';
const photoId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

describe('profile photo URLs', () => {
  it('round-trips the public URL', () => {
    const url = profilePhotoPublicUrl(`${origin}/`, 'user-1', photoId);
    expect(url).toBe(`${origin}/profile-photos/user-1/${photoId}`);
    expect(parseProfilePhotoUrl(url, origin)).toEqual({
      userId: 'user-1',
      photoId,
    });
  });

  it('ignores a remote provider photo', () => {
    expect(
      parseProfilePhotoUrl('https://lh3.googleusercontent.com/a/photo', origin),
    ).toBeNull();
  });
});
