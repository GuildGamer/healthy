import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('BadgeSheetRow', () => {
  // In a form sheet a dragged Pressable still fires on release, which pulled the
  // swiped badge straight back to the middle. Taps belong to useBadgeSheetSwipe.
  it('never makes a badge pressable', () => {
    const source = readFileSync(join(__dirname, 'BadgeSheetRow.tsx'), 'utf8');

    expect(source).not.toMatch(/Pressable|Touchable|onPress/);
  });
});
