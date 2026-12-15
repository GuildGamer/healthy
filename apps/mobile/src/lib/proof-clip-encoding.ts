import { proofClipEncodingSchema } from '@product/contract/proof-clip-encoding-schema';
import {
  PROOF_CLIP_DEFAULT_BIT_RATE,
  PROOF_CLIP_DEFAULT_ENCODING,
  PROOF_CLIP_DEFAULT_FRAME_RATE,
  PROOF_CLIP_DEFAULT_HEIGHT,
  PROOF_CLIP_DEFAULT_WIDTH,
} from '@product/contract/proof-clip-limits';

export type ProofClipEncoding = typeof PROOF_CLIP_DEFAULT_ENCODING;

/**
 * Picks the encoder profile for a set. A valid reserve profile may only
 * tighten below the share ceiling (1080×1920 @ 3 Mbps / 30 fps). Oversized
 * or invalid payloads fall back so a fat API env cannot ship 4K clips.
 */
export function resolveProofClipEncoding(
  encoding: Partial<ProofClipEncoding> | null | undefined,
): ProofClipEncoding {
  const parsed = proofClipEncodingSchema.safeParse(encoding);
  if (!parsed.success) {
    return { ...PROOF_CLIP_DEFAULT_ENCODING };
  }

  return {
    bitRate: Math.min(parsed.data.bitRate, PROOF_CLIP_DEFAULT_BIT_RATE),
    frameRate: Math.min(parsed.data.frameRate, PROOF_CLIP_DEFAULT_FRAME_RATE),
    width: Math.min(parsed.data.width, PROOF_CLIP_DEFAULT_WIDTH),
    height: Math.min(parsed.data.height, PROOF_CLIP_DEFAULT_HEIGHT),
  };
}
