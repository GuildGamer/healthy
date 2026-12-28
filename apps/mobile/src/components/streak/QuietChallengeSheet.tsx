import { fontSize, spacing } from '@product/brand';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';
import {
  DECK_KIND_GLYPH,
  DeckButton,
  deckCardKindFor,
  DeckSheetEyebrow,
  DeckSheetModal,
  DeckSheetSub,
  DeckSheetTitle,
} from '@/components/deck';
import { apiClient } from '@/lib/api';
import { useTheme } from '@/theme';
import { STREAK_COPY } from './streak-copy';

type Challenge = Parameters<typeof deckCardKindFor>[0] & { challengeId: string; title: string };

/** Where the "still want this one?" push lands: keep it, or take it off the list. */
export function QuietChallengeSheet({
  challenge,
  weeks,
  onClose,
  onKept,
}: {
  challenge: Challenge | null;
  weeks: number;
  onClose: () => void;
  onKept: (message: string) => void;
}) {
  const { colors, deckCards } = useTheme();
  const queryClient = useQueryClient();
  const answer = useMutation({
    mutationFn: async ({ challengeId, keep }: { challengeId: string; keep: boolean }) => {
      if (keep) {
        await apiClient.keepChallenge({ challengeId });
      } else {
        await apiClient.setChallengeEnrollment({ challengeId, isEnrolled: false });
      }
    },
    onSuccess: (_, { keep }) => {
      onClose();
      if (keep) {
        onKept(STREAK_COPY.kept);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['challenges'] }),
  });

  if (!challenge) {
    return null;
  }

  const kind = deckCardKindFor(challenge);
  const reply = (keep: boolean) => answer.mutate({ challengeId: challenge.challengeId, keep });

  return (
    <DeckSheetModal onDismiss={onClose} testID="home-quiet-sheet" visible>
      <DeckSheetEyebrow
        glyph={DECK_KIND_GLYPH[kind]}
        label={challenge.title}
        tone={deckCards.tones[kind]}
      />
      <DeckSheetTitle>{STREAK_COPY.quietTitle}</DeckSheetTitle>
      <DeckSheetSub>{STREAK_COPY.quietBody(weeks)}</DeckSheetSub>
      <View style={styles.actions}>
        <DeckButton
          disabled={answer.isPending}
          label={STREAK_COPY.keep}
          onPress={() => reply(true)}
        />
        <DeckButton
          disabled={answer.isPending}
          label={STREAK_COPY.remove}
          onPress={() => reply(false)}
          variant="quiet"
        />
        <Text style={[styles.note, { color: colors.muted }]}>{STREAK_COPY.quietNote}</Text>
      </View>
    </DeckSheetModal>
  );
}

const styles = StyleSheet.create({
  actions: { marginTop: 26, gap: spacing.sm },
  note: { fontSize: fontSize.meta, textAlign: 'center' },
});
