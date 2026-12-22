import { stickerDefinitionById } from '@product/contract';
import { Sticker } from './Sticker';

const PINNED_SIZE = 20;

/** The sticker a member pinned next to their name, 20 pt on a group board. */
export function PinnedSticker({ stickerId }: { stickerId: string | null | undefined }) {
  if (!stickerId) {
    return null;
  }

  const sticker = stickerDefinitionById(stickerId);
  if (!sticker) {
    return null;
  }

  return (
    <Sticker
      accessibilityLabel={sticker.name}
      contestMetric={sticker.metric ?? undefined}
      level={0}
      size={PINNED_SIZE}
      state="earned"
      sticker={sticker}
    />
  );
}
