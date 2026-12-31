import type { MatchBoard } from '@product/client';
import { spacing } from '@product/brand';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';
import { GroupFace } from '../GroupFace';
import { RESULT_COPY } from '../match-copy';
import { resultEyebrow } from './result-lines';
import { ResultTitle } from './ResultTitle';

const FACES = 4;

/** Nobody took it, so there is nothing to celebrate: just the way back in. */
export function NobodyScored({ board }: { board: MatchBoard }) {
  const { colors } = useTheme();
  const people = board.standings.filter((row) => !row.isPending).slice(0, FACES);

  return (
    <View style={styles.page} testID="match-result-nobody">
      <View style={styles.faces}>
        {people.map((row) => (
          <GroupFace
            image={row.image}
            key={row.userId}
            look="off"
            name={row.displayName}
            size={56}
            userId={row.userId}
          />
        ))}
      </View>
      <ResultTitle
        color={colors.text}
        detail={RESULT_COPY.nobodyDetail}
        detailColor={colors.muted}
        eyebrow={resultEyebrow(board)}
        size={46}
        testID="match-result-headline"
        title={RESULT_COPY.nobodyWon}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: 80,
  },
  faces: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: 32,
  },
});
