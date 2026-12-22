import { spacing } from '@product/brand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DeckNoteCard, DeckPageNav } from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { playTapHaptic } from '@/lib/haptics';
import { type Theme, useThemedStyles } from '@/theme';
import { BOOK_COPY, BOOK_QUERY_KEY, detailQueryKey } from './constants/book-copy';
import { detailContent } from './detail-content';
import { startSetHref } from './start-set-href';
import { StickerDetailCard } from './StickerDetailCard';
import { StickerDetailRows } from './StickerDetailRows';

const BOOK_HREF = '/stickers' as Href;

export function StickerDetailScreen({ stickerId }: { stickerId: string }) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const queryClient = useQueryClient();
  const detailQuery = useQuery({
    queryKey: detailQueryKey(stickerId),
    queryFn: () => apiClient.stickers.detail({ id: stickerId }),
  });
  const clipId = detailQuery.data?.proof?.proofClipId ?? null;
  const clipQuery = useQuery({
    queryKey: ['proof-clip', clipId],
    queryFn: () => apiClient.getProofClip({ clipId: clipId! }),
    enabled: Boolean(clipId),
  });

  if (detailQuery.isPending) {
    return <ScreenLoader testID="sticker-detail-loading" />;
  }

  if (!detailQuery.data) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen} testID="sticker-detail-missing">
        <View style={styles.nav}>
          <DeckPageNav onBack={() => goBackOrHome(BOOK_HREF)} title={BOOK_COPY.title} />
        </View>
        <DeckNoteCard
          action={{
            label: BOOK_COPY.tryAgain,
            onPress: () => void detailQuery.refetch(),
            testID: 'sticker-detail-retry',
          }}
          body={BOOK_COPY.loadFailedBody}
          glyph="offline"
          title={BOOK_COPY.detailFailedTitle}
        />
      </SafeAreaView>
    );
  }

  const detail = detailQuery.data;
  const content = detailContent(detail);

  async function onPin() {
    void playTapHaptic();
    await apiClient.stickers.pin({ stickerId });
    await queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEY });
  }

  async function onPrimary() {
    if (content.earned && !content.nextOpen) {
      router.push({
        pathname: '/stickers/share',
        params: {
          stickerId,
          level: String(detail.level),
          ...(content.contestMetric ? { contestMetric: content.contestMetric } : {}),
        },
      } as unknown as Href);
      return;
    }

    router.push(await startSetHref(detail.sticker.metric));
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen} testID="sticker-detail-screen">
      <View style={styles.nav}>
        <DeckPageNav onBack={() => goBackOrHome(BOOK_HREF)} title={BOOK_COPY.title} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <StickerDetailCard
          content={content}
          locked={!content.earned}
          onPin={() => void onPin()}
          onPrimary={() => void onPrimary()}
          visual={detail.sticker}
        />
        <StickerDetailRows
          content={content}
          onOpenProof={() => {
            if (!content.proofClipId) {
              return;
            }

            router.push({
              pathname: '/proof/[clipId]',
              params: { clipId: content.proofClipId },
            } as unknown as Href);
          }}
          posterUri={clipQuery.data?.posterUrl ?? null}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    nav: {
      paddingHorizontal: 20,
      paddingTop: spacing.sm,
    },
    content: {
      paddingHorizontal: 16,
      paddingBottom: spacing.xl,
    },
  });
