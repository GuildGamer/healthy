import type { MatchBoard } from '@product/client';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { InsetField } from '@/components/forms';
import { Confetti } from '@/components/celebration';
import { playMilestoneHaptic } from '@/lib/haptics';
import { playSound } from '@/lib/sound';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import {
  FlatList,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  DeckButton,
  DeckNoteCard,
  DeckPageNav,
  DeckSheetMessage,
  DeckSheetModal,
} from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { SHARE_POSTER_HEIGHT, SHARE_POSTER_WIDTH } from '@/components/challenges/SharePosterCard';
import { ProfilePhotoPreviewModal } from '@/components/profile/ProfilePhotoPreviewModal';
import {
  fitShareCard,
  SHARE_CARD_ASPECT,
  SHARE_PAGE_MARGIN,
  ShareDestinationRow,
  useShareDestinations,
} from '@/components/share';
import { apiClient } from '@/lib/api';
import { openPendingStickerAnnouncement } from '@/lib/open-pending-stickers';
import { markMatchResultSeen } from '@/lib/seen-match-results';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { ShareSentPill } from '@/components/share/ShareSentPill';
import { SheetDone } from './CreateRuleSheets';
import { GroupHonorsBoardCard } from './GroupHonorsBoardCard';
import { GroupPage } from './GroupPage';
import { GroupPodium } from './GroupPodium';
import { GROUP_RECAP_CARD_WIDTH, GroupRecapCard } from './GroupRecapCard';
import { GroupStandings } from './GroupStandings';
import { HonorShareCard } from './HonorShareCard';
import {
  honorCarouselSlides,
  honorSlideShareText,
  type HonorCarouselSlide,
} from './honor-carousel-slides';
import { resultSummary } from './group-history';
import { BOARD_COPY, GROUPS_COPY, RESULT_COPY } from './match-copy';
import { RunItBackSheet } from './RunItBackSheet';
import { useRunItBack } from './useRunItBack';

const PODIUM_PLACES = 3;
/** Keep in sync with `CREW_NAME_MAX` in `@product/contract`. */
const CREW_NAME_MAX = 40;

/** Plays once, the first time a finished group is opened. Closing it leaves the board as the record. */
export function MatchResultScreen({ matchId }: { matchId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const matchQuery = useQuery({
    queryKey: ['matches', 'detail', matchId],
    queryFn: () => apiClient.getMatch({ matchId }),
  });

  useEffect(() => {
    void markMatchResultSeen(matchId).then(() =>
      queryClient.setQueryData(['matches', 'result-seen', matchId], true),
    );
  }, [matchId, queryClient]);

  const close = () => {
    void openPendingStickerAnnouncement().then((opened) => {
      if (!opened) {
        router.replace(`/matches/${matchId}`);
      }
    });
  };

  if (matchQuery.isPending) {
    return <ScreenLoader testID="match-result-loading" />;
  }

  if (!matchQuery.data) {
    return (
      <GroupPage nav={<DeckPageNav isClose onBack={close} />} testID="match-result-missing">
        <DeckNoteCard
          action={{ label: GROUPS_COPY.tryAgain, onPress: () => void matchQuery.refetch() }}
          body={GROUPS_COPY.loadFailedBody}
          glyph="offline"
          title={BOARD_COPY.loadFailedTitle}
        />
      </GroupPage>
    );
  }

  return <ResultMoment board={matchQuery.data} onClose={close} />;
}

function ResultMoment({ board, onClose }: { board: MatchBoard; onClose: () => void }) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const rerun = useRunItBack(board);
  const youWon = board.standings.some((row) => row.isYou && row.userId === board.winnerUserId);
  const [winConfettiKey, setWinConfettiKey] = useState(0);
  const playedWin = useRef(false);
  const viewerId = board.standings.find((row) => row.isYou)?.userId ?? '';
  const slides = useMemo(() => honorCarouselSlides(board, viewerId), [board, viewerId]);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSlide = slides[activeIndex] ?? slides[0] ?? { type: 'recap' as const };
  const shareText = honorSlideShareText(board, activeSlide);
  const honorShare = useShareDestinations({
    buildPayload: () => ({
      caption: shareText,
      inviteUrl: board.inviteUrl,
      artifact: { kind: 'image' },
    }),
  });
  const [isRerunOpen, setIsRerunOpen] = useState(false);
  const [isNameCrewOpen, setIsNameCrewOpen] = useState(false);
  const [crewName, setCrewName] = useState('');
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const summary = resultSummary(board);
  const hasPodium = board.winnerUserId !== null;
  const listRef = useRef<FlatList<HonorCarouselSlide>>(null);
  const [pageWidth, setPageWidth] = useState(0);
  const [confettiOrigin, setConfettiOrigin] = useState({ x: 0, y: 120 });
  // Same 4:5 card as every other share, laid out at real size — no transform.
  const cardSize = (() => {
    if (pageWidth <= 0) {
      return { width: SHARE_POSTER_WIDTH, height: SHARE_POSTER_HEIGHT };
    }
    const maxWidth = Math.max(pageWidth - SHARE_PAGE_MARGIN * 2, 0);
    return fitShareCard(maxWidth, maxWidth / SHARE_CARD_ASPECT);
  })();

  const onCarouselLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth <= 0) {
      return;
    }
    setPageWidth((current) => (current === nextWidth ? current : nextWidth));
    setConfettiOrigin({ x: nextWidth / 2, y: 140 });
  };

  useEffect(() => {
    if (!youWon || playedWin.current) {
      return;
    }

    playedWin.current = true;
    void playMilestoneHaptic();
    void playSound('win');
    if (!reduceMotion) {
      setWinConfettiKey((key) => key + 1);
    }
  }, [reduceMotion, youWon]);

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (pageWidth <= 0) {
      return;
    }
    const next = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    if (next >= 0 && next < slides.length) {
      setActiveIndex(next);
    }
  };

  return (
    <>
      <Confetti
        burstKey={winConfettiKey}
        colors={[colors.primary, colors.accent]}
        origin={confettiOrigin}
        testID="match-result-confetti"
      />
      <GroupPage
        dock={
          <ResultDock
            canSaveCrew={board.canSaveCrew}
            hasCrewSaveFailed={rerun.hasCrewSaveFailed}
            isCrewSaved={rerun.isCrewSaved}
            onNameAndSave={() => setIsNameCrewOpen(true)}
            onRunItBack={() => setIsRerunOpen(true)}
            onSaveCrew={() => rerun.saveCrew()}
            isSharing={honorShare.isBusy}
            onSelectDestination={honorShare.select}
            showSentPill={honorShare.showSentPill}
          />
        }
        nav={<DeckPageNav isClose onBack={onClose} />}
        testID="match-result-screen"
      >
        <View style={styles.head}>
          <Text style={styles.lengthLine}>{summary.lengthLine}</Text>
          <Text accessibilityRole="header" style={styles.headline} testID="match-result-headline">
            {summary.headline}
          </Text>
          {summary.sentence ? <Text style={styles.sentence}>{summary.sentence}</Text> : null}
        </View>
        {slides.length > 0 ? (
          <View
            onLayout={onCarouselLayout}
            style={[styles.carousel, pageWidth > 0 ? { width: pageWidth } : null]}
            testID="match-honors-carousel"
          >
            {pageWidth > 0 ? (
              <FlatList
                ref={listRef}
                data={slides}
                extraData={pageWidth}
                getItemLayout={(_, index) => ({
                  length: pageWidth,
                  offset: pageWidth * index,
                  index,
                })}
                horizontal
                style={{ width: pageWidth }}
                keyExtractor={(item, index) =>
                  item.type === 'honor'
                    ? `${item.honor.kind}-${item.honor.userId}`
                    : `${item.type}-${index}`
                }
                onMomentumScrollEnd={onScrollEnd}
                pagingEnabled
                renderItem={({ item }) => (
                  <View style={[styles.slide, { width: pageWidth }]}>
                    <HonorSlidePreview
                      board={board}
                      height={cardSize.height}
                      slide={item}
                      width={cardSize.width}
                    />
                  </View>
                )}
                showsHorizontalScrollIndicator={false}
              />
            ) : null}
            {slides.length > 1 ? (
              <>
                <View style={styles.dots}>
                  {slides.map((slide, index) => (
                    <View
                      key={`dot-${index}`}
                      style={[styles.dot, index === activeIndex ? styles.dotOn : null]}
                    />
                  ))}
                </View>
                <Text style={styles.swipeHint}>{RESULT_COPY.swipeHonors}</Text>
              </>
            ) : null}
          </View>
        ) : null}
        {hasPodium ? <GroupPodium rules={board} standings={board.standings} /> : null}
        <GroupStandings
          hasTitle={false}
          matchId={board.id}
          onPreviewPhoto={setPreviewUri}
          rules={board}
          skipTop={hasPodium ? PODIUM_PLACES : 0}
          standings={board.standings}
        />
      </GroupPage>
      <RunItBackSheet
        board={board}
        hasFailed={rerun.hasRerunFailed}
        isBusy={rerun.isBusy}
        onChange={rerun.change}
        onClose={() => setIsRerunOpen(false)}
        onStart={rerun.start}
        visible={isRerunOpen}
      />
      <DeckSheetModal
        footer={
          <>
            <DeckButton
              disabled={crewName.trim().length === 0}
              label={RESULT_COPY.saveCrew}
              onPress={() => {
                rerun.saveCrew(crewName);
                setIsNameCrewOpen(false);
                setCrewName('');
              }}
              testID="match-name-crew-save"
            />
            <SheetDone onClose={() => setIsNameCrewOpen(false)} />
          </>
        }
        onDismiss={() => setIsNameCrewOpen(false)}
        testID="match-name-crew-sheet"
        title={RESULT_COPY.nameAndSaveCrew}
        visible={isNameCrewOpen}
      >
        <InsetField
          label={RESULT_COPY.crewNamePlaceholder}
          maxLength={CREW_NAME_MAX}
          onChangeText={setCrewName}
          testID="match-name-crew-input"
          value={crewName}
        />
      </DeckSheetModal>
      {previewUri ? (
        <ProfilePhotoPreviewModal
          imageUri={previewUri}
          onClose={() => setPreviewUri(null)}
          visible
        />
      ) : null}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.offscreenShot}
      >
        <View collapsable={false} ref={honorShare.shotRef}>
          <HonorSlidePreview
            board={board}
            forCapture
            height={SHARE_POSTER_HEIGHT}
            slide={activeSlide}
            width={SHARE_POSTER_WIDTH}
          />
        </View>
      </View>
    </>
  );
}

function HonorSlidePreview({
  board,
  slide,
  width,
  height,
  forCapture = false,
}: {
  board: MatchBoard;
  slide: HonorCarouselSlide;
  width: number;
  height: number;
  forCapture?: boolean;
}) {
  const corners = forCapture ? 'square' : 'round';
  if (slide.type === 'honor') {
    return (
      <HonorShareCard
        board={board}
        corners={corners}
        height={height}
        honor={slide.honor}
        isHolder={slide.isYours}
        width={width}
      />
    );
  }
  if (slide.type === 'board') {
    return <GroupHonorsBoardCard board={board} corners={corners} height={height} width={width} />;
  }
  return (
    <GroupRecapCard
      board={board}
      corners={corners}
      height={height}
      testID={forCapture ? 'match-recap-card' : 'match-recap-card-preview'}
      width={width}
    />
  );
}

function ResultDock({
  canSaveCrew,
  isCrewSaved,
  hasCrewSaveFailed,
  isSharing,
  onRunItBack,
  onSaveCrew,
  onNameAndSave,
  onSelectDestination,
  showSentPill,
}: {
  canSaveCrew: boolean;
  isCrewSaved: boolean;
  hasCrewSaveFailed: boolean;
  isSharing: boolean;
  onRunItBack: () => void;
  onSaveCrew: () => void;
  onNameAndSave: () => void;
  onSelectDestination: ReturnType<typeof useShareDestinations>['select'];
  showSentPill: boolean;
}) {
  const styles = useThemedStyles(createStyles);

  return (
    <>
      {hasCrewSaveFailed ? <DeckSheetMessage message={RESULT_COPY.crewSaveFailed} /> : null}
      <View testID="match-result-share">
        <ShareDestinationRow disabled={isSharing} onSelect={onSelectDestination} />
        <ShareSentPill visible={showSentPill} />
      </View>
      <DeckButton
        glyph="repeat"
        label={RESULT_COPY.runItBack}
        onPress={onRunItBack}
        testID="match-run-it-back"
        variant="tonal"
      />
      {canSaveCrew ? (
        <View style={styles.quietRow}>
          <DeckButton
            disabled={isCrewSaved}
            glyph={isCrewSaved ? 'check' : 'bookmark'}
            isFlexible
            label={isCrewSaved ? RESULT_COPY.crewSaved : RESULT_COPY.saveCrew}
            onPress={onSaveCrew}
            testID="match-save-crew"
            variant="tonal"
          />
        </View>
      ) : null}
      {canSaveCrew && !isCrewSaved ? (
        <DeckButton
          label={RESULT_COPY.nameAndSaveCrew}
          onPress={onNameAndSave}
          testID="match-name-save-crew"
          variant="quiet"
        />
      ) : null}
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    head: {
      alignItems: 'center',
      marginTop: 20,
    },
    lengthLine: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
    },
    headline: {
      color: theme.colors.text,
      fontSize: 38,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1,
      lineHeight: 44,
      marginTop: spacing.sm,
    },
    sentence: {
      color: theme.colors.muted,
      fontSize: fontSize.sm + 0.5,
      lineHeight: 21,
      marginTop: 6,
      textAlign: 'center',
    },
    carousel: {
      marginTop: spacing.lg,
      marginBottom: spacing.md,
      overflow: 'hidden',
    },
    slide: {
      alignItems: 'center',
      overflow: 'hidden',
    },
    dots: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
      marginTop: 12,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.colors.border,
    },
    dotOn: {
      backgroundColor: theme.colors.text,
    },
    swipeHint: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      textAlign: 'center',
      marginTop: 8,
    },
    quietRow: {
      flexDirection: 'row',
      gap: 10,
    },
    /** Laid out off the page so it can be captured; `opacity: 0` would capture blank. */
    offscreenShot: {
      position: 'absolute',
      top: 0,
      left: -GROUP_RECAP_CARD_WIDTH * 4,
      width: GROUP_RECAP_CARD_WIDTH,
    },
  });
