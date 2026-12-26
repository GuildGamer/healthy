import { fontSize, fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import {
  DECK_KIND_GLYPH,
  DECK_NUMERAL_SIZE,
  DeckButton,
  DeckCardFrame,
  DeckEyebrow,
  DeckRoundButton,
} from '@/components/deck';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { BOOK_COPY } from './constants/book-copy';
import { BADGE_CARD_SIZE } from './constants';
import type { DetailContent } from './detail-content';
import { Badge } from './Badge';
import type { BadgeVisual } from './types';

/** Padding 40 + eyebrow, name gap, name, line, numeral and caption (~272) + foot 54, with room to breathe. */
const CARD_HEIGHT = 392;
const BADGE_TILT = '8deg';

interface BadgeDetailCardProps {
  content: DetailContent;
  visual: BadgeVisual;
  locked: boolean;
  pinned: boolean;
  onPrimary: () => void;
  onPin: () => void;
  hideBadge?: boolean;
}

/** The announcement card, settled: badge on the corner, one primary at the foot. */
export function BadgeDetailCard({
  content,
  visual,
  locked,
  pinned,
  onPrimary,
  onPin,
  hideBadge = false,
}: BadgeDetailCardProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const fill = content.kind === 'streak' ? theme.deckCards.streak : theme.deckCards[content.kind];
  const tone =
    content.kind === 'streak' ? theme.deckCards.streakTone : theme.deckCards.tones[content.kind];
  const glyph = content.kind === 'streak' ? undefined : DECK_KIND_GLYPH[content.kind];
  const primaryLabel =
    content.earned && !content.nextOpen ? BOOK_COPY.showTheGroup : BOOK_COPY.startASet;
  const showShare = content.earned && !content.nextOpen;

  return (
    <View style={styles.wrap}>
      <DeckCardFrame
        fill={fill}
        footer={
          content.gone ? null : (
            <View style={styles.foot}>
              <View style={styles.primary}>
                <DeckButton
                  glyph={showShare ? 'share' : undefined}
                  label={primaryLabel}
                  onPress={onPrimary}
                  testID="badge-detail-primary"
                />
              </View>
              {content.canPin ? (
                <DeckRoundButton
                  accessibilityLabel={pinned ? BOOK_COPY.unpin : BOOK_COPY.pin}
                  glyph="pin"
                  onPress={onPin}
                  round
                  testID="badge-detail-pin"
                />
              ) : null}
            </View>
          )
        }
        height={CARD_HEIGHT}
        railColor={theme.deckCards.hasToneRail ? tone : null}
        testID="badge-detail-card"
      >
        <DeckEyebrow glyph={glyph} label={content.eyebrow} labelColor={tone} />
        <Text style={styles.name}>{content.name}</Text>
        <Text style={styles.line}>{content.line}</Text>
        <View style={styles.numeralBlock}>
          <Text style={styles.numeral}>{content.numeral}</Text>
          <Text style={styles.caption}>{content.caption}</Text>
        </View>
      </DeckCardFrame>
      {hideBadge ? null : (
        <View pointerEvents="none" style={styles.badge}>
          <Badge
            count={content.count}
            level={content.level}
            shine={!locked}
            size={BADGE_CARD_SIZE}
            state={locked ? 'locked' : 'earned'}
            badge={visual}
          />
        </View>
      )}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    wrap: {
      marginTop: 28,
    },
    name: {
      marginTop: 62,
      color: theme.deckCards.text,
      fontSize: fontSize.headline,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
      lineHeight: 36,
    },
    line: {
      marginTop: 4,
      color: theme.deckCards.subtext,
      fontSize: fontSize.md,
      lineHeight: 22,
    },
    numeralBlock: {
      marginTop: 14,
    },
    numeral: {
      color: theme.deckCards.text,
      fontSize: DECK_NUMERAL_SIZE,
      fontWeight: fontWeight.semibold,
      letterSpacing: -4,
      lineHeight: DECK_NUMERAL_SIZE,
    },
    caption: {
      marginTop: 2,
      color: theme.deckCards.subtext,
      fontSize: 15,
      fontWeight: fontWeight.medium,
      lineHeight: 20,
    },
    foot: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    primary: {
      flex: 1,
    },
    badge: {
      position: 'absolute',
      right: -8,
      top: -18,
      transform: [{ rotate: BADGE_TILT }],
    },
  });
