import { fontWeight } from '@product/brand';
import { StyleSheet, Text, View } from 'react-native';
import { Glyph } from '@/components/icons';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import type { AnnouncementLadderDisc } from './announcement-content';
import { STICKER_RIMS } from './sticker-shapes';

const DISC = 26;
const GOLD_RING = '#E0A526';

interface StickerLadderProps {
  discs: readonly AnnouncementLadderDisc[];
}

/** Bronze, silver, gold discs; the level just earned wears a gold ring. */
export function StickerLadder({ discs }: StickerLadderProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.row} testID="sticker-ladder">
      {discs.map((disc, index) => (
        <LadderDisc disc={disc} key={disc.label} rim={rimAt(index)} />
      ))}
    </View>
  );
}

function LadderDisc({
  disc,
  rim,
}: {
  disc: AnnouncementLadderDisc;
  rim: 'bronze' | 'silver' | 'gold';
}) {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const fill = disc.held ? STICKER_RIMS[rim][1] : theme.deckCards.track;

  return (
    <View style={styles.discCol}>
      <View style={[styles.ring, disc.isNew ? styles.nowRing : null]}>
        <View style={[styles.disc, { backgroundColor: fill }]}>
          {disc.held ? <Glyph color="#FFFFFF" name="check" size={12} strokeWidth={3.4} /> : null}
        </View>
      </View>
      <Text style={[styles.label, disc.isNew ? styles.nowLabel : null]}>{disc.label}</Text>
    </View>
  );
}

function rimAt(index: number): 'bronze' | 'silver' | 'gold' {
  if (index === 0) {
    return 'bronze';
  }

  if (index === 1) {
    return 'silver';
  }

  return 'gold';
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 14,
    },
    discCol: {
      alignItems: 'center',
      gap: 5,
    },
    ring: {
      padding: 2,
      borderRadius: (DISC + 8) / 2,
    },
    nowRing: {
      borderWidth: 2,
      borderColor: GOLD_RING,
    },
    disc: {
      width: DISC,
      height: DISC,
      borderRadius: DISC / 2,
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.9)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: {
      color: theme.deckCards.subtext,
      fontSize: 11,
      fontWeight: fontWeight.medium,
    },
    nowLabel: {
      color: theme.deckCards.text,
      fontWeight: fontWeight.semibold,
    },
  });
