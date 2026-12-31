import { describe, expect, it } from 'vitest';
import { MAIL_ART } from './mail-art-data.js';
import { mailArtUrl, readMailArt } from './mail-art.js';

describe('mail art', () => {
  it('is a real PNG for every picture', () => {
    for (const file of Object.keys(MAIL_ART)) {
      expect(readMailArt(file)?.subarray(1, 4).toString()).toBe('PNG');
    }
  });

  it('has nothing for a name it does not know', () => {
    expect(readMailArt('secrets.png')).toBeNull();
    expect(readMailArt('toString')).toBeNull();
  });

  it('is served from the API, whatever the address ends in', () => {
    expect(mailArtUrl('https://api.example.com/', 'lock.png')).toBe(
      'https://api.example.com/mail-art/v1/lock.png',
    );
  });
});
