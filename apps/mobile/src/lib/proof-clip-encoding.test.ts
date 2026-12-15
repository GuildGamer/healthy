import { PROOF_CLIP_DEFAULT_ENCODING } from '@product/contract/proof-clip-limits';
import { resolveProofClipEncoding } from './proof-clip-encoding';

describe('resolveProofClipEncoding', () => {
  it('keeps a valid server profile at or under the share ceiling', () => {
    const encoding = {
      bitRate: 1_500_000,
      frameRate: 24,
      width: 720,
      height: 1280,
    };

    expect(resolveProofClipEncoding(encoding)).toEqual(encoding);
  });

  it('keeps the default share profile', () => {
    expect(resolveProofClipEncoding(PROOF_CLIP_DEFAULT_ENCODING)).toEqual(
      PROOF_CLIP_DEFAULT_ENCODING,
    );
  });

  it('falls back when the server omits encoding', () => {
    expect(resolveProofClipEncoding(undefined)).toEqual(PROOF_CLIP_DEFAULT_ENCODING);
    expect(resolveProofClipEncoding(null)).toEqual(PROOF_CLIP_DEFAULT_ENCODING);
    expect(PROOF_CLIP_DEFAULT_ENCODING.bitRate).toBe(3_000_000);
  });

  it('falls back when a dimension is odd', () => {
    expect(
      resolveProofClipEncoding({
        bitRate: 1_500_000,
        frameRate: 30,
        width: 1081,
        height: 1920,
      }),
    ).toEqual(PROOF_CLIP_DEFAULT_ENCODING);
  });

  it('falls back when the bitrate is above the share ceiling', () => {
    expect(
      resolveProofClipEncoding({
        bitRate: 4_500_000,
        frameRate: 30,
        width: 1080,
        height: 1920,
      }),
    ).toEqual(PROOF_CLIP_DEFAULT_ENCODING);
  });

  it('falls back when dimensions are 4K', () => {
    expect(
      resolveProofClipEncoding({
        bitRate: 3_000_000,
        frameRate: 30,
        width: 2160,
        height: 3840,
      }),
    ).toEqual(PROOF_CLIP_DEFAULT_ENCODING);
  });

  it('falls back when the bitrate is invalid', () => {
    expect(
      resolveProofClipEncoding({
        bitRate: 0,
        frameRate: 30,
        width: 1080,
        height: 1920,
      }),
    ).toEqual(PROOF_CLIP_DEFAULT_ENCODING);
  });
});
