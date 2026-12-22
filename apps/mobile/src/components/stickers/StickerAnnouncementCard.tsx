import type { MatchMetric, StickerPendingEvent } from '@product/contract';
import { fontSize, fontWeight } from '@product/brand';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { usePop } from '@/components/celebration';
import {
  DECK_KIND_GLYPH,
  DECK_NUMERAL_SIZE,
  DeckButton,
  DeckCardFrame,
  DeckEyebrow,
  DeckRoundButton,
} from '@/components/deck';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { announcementContent, formatRarityPercent } from './announcement-content';
import { ANNOUNCEMENT_COPY } from './constants/announcement-copy';
import { HANDOVER } from './handover-track';
import { StickerLadder } from './StickerLadder';
import { useRarityCountdown } from './useRarityCountdown';

interface StickerAnnouncementCardProps {
  event: StickerPendingEvent;
  contestMetric?: MatchMetric;
  textStep: number;
  rarityActive: boolean;
  onShare: () => void;
  onPin: () => void;
  height: number;
}

/** The dealt deck card the sticker slaps onto. */
export function StickerAnnouncementCard({
  event,
  contestMetric,
  textStep,
  rarityActive,
  onShare,
  onPin,
  height,
}: StickerAnnouncementCardProps) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const content = announcementContent(event, contestMetric ?? undefined);
  const fill = content.kind === 'streak' ? theme.deckCards.streak : theme.deckCards[content.kind];
  const tone =
    content.kind === 'streak' ? theme.deckCards.streakTone : theme.deckCards.tones[content.kind];
  const glyph = content.kind === 'streak' ? undefined : DECK_KIND_GLYPH[content.kind];
  const rarityShare = useRarityCountdown(
    content.numeral.rarityShare,
    rarityActive,
    HANDOVER.countDownMs,
  );

  return (
    <DeckCardFrame
      fill={fill}
      footer={
        <PopLine trigger={textStep >= 7 ? 1 : 0} visible={textStep >= 7}>
          <View style={styles.foot}>
            <View style={styles.primary}>
              <DeckButton
                glyph="share"
                label={ANNOUNCEMENT_COPY.showTheGroup}
                onPress={onShare}
                testID="sticker-show-group"
              />
            </View>
            <DeckRoundButton
              accessibilityLabel={ANNOUNCEMENT_COPY.pin}
              glyph="pin"
              onPress={onPin}
              round
              testID="sticker-pin"
            />
          </View>
        </PopLine>
      }
      height={height}
      railColor={theme.deckCards.hasToneRail ? tone : null}
      testID="sticker-announcement-card"
    >
      <PopLine trigger={textStep >= 1 ? 1 : 0} visible={textStep >= 1}>
        <DeckEyebrow
          glyph={glyph}
          label={content.eyebrow}
          labelColor={theme.deckCards.hasToneRail ? tone : tone}
        />
      </PopLine>
      {content.ladder ? (
        <PopLine trigger={textStep >= 2 ? 1 : 0} visible={textStep >= 2}>
          <View style={styles.ladder}>
            <StickerLadder discs={content.ladder} />
          </View>
        </PopLine>
      ) : null}
      <PopLine trigger={textStep >= 3 ? 1 : 0} visible={textStep >= 3}>
        <Text style={styles.name}>{content.name}</Text>
      </PopLine>
      <PopLine trigger={textStep >= 4 ? 1 : 0} visible={textStep >= 4}>
        <Text style={styles.line}>{content.line}</Text>
      </PopLine>
      <PopLine trigger={textStep >= 5 ? 1 : 0} visible={textStep >= 5}>
        <View style={styles.numeralBlock}>
          <Text style={styles.numeral} testID="sticker-rarity">
            {rarityShare != null ? formatRarityPercent(rarityShare) : content.numeral.value}
          </Text>
          <Text style={styles.caption}>{content.numeral.caption}</Text>
        </View>
      </PopLine>
      <PopLine trigger={textStep >= 6 ? 1 : 0} visible={textStep >= 6}>
        <View style={styles.proof}>
          <Glyph color={theme.deckCards.subtext} name="check" size={15} />
          <Text style={styles.proofText}>{content.proof}</Text>
        </View>
      </PopLine>
    </DeckCardFrame>
  );
}

function PopLine({
  trigger,
  visible,
  children,
}: {
  trigger: number;
  visible: boolean;
  children: ReactNode;
}) {
  const popStyle = usePop(trigger);

  return (
    <Animated.View style={[popStyle, { opacity: visible ? 1 : 0 }]}>{children}</Animated.View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    ladder: {
      marginTop: 12,
    },
    name: {
      marginTop: 18,
      color: theme.deckCards.text,
      fontSize: 30,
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
      marginTop: 10,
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
    proof: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 18,
    },
    proofText: {
      color: theme.deckCards.subtext,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.medium,
    },
    foot: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    primary: {
      flex: 1,
    },
  });
