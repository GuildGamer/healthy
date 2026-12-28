import type { TodayChallenge } from '@product/client';
import { fontSize, fontWeight, spacing } from '@product/brand';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isCountedOnCard } from '@/components/challenges/challenge-act';
import { anotherSetRoute } from '@/components/challenges/open-pose-contest';
import { canPracticeAgain } from '@/components/challenges/practice-entry';
import {
  attentionSetsLabel,
  ParkedSetsSheet,
  RefreshableScroll,
  syncingSetsLabel,
} from '@/components/feedback';
import { DeckToast } from '@/components/deck';
import { Glyph } from '@/components/icons';
import type { MatchSessionRoute } from '@/components/matches/match-metric';
import { waterGlassCount } from '@/components/challenges/water-glasses';
import { QuietChallengeSheet } from '@/components/streak/QuietChallengeSheet';
import { RecoveryPrompt } from '@/components/streak/RecoveryPrompt';
import { weekDaysLabel } from '@/components/streak/week-streak-view';
import { usePendingSync } from '@/lib/pending-sync-store';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { CardActsProvider, useCardActs } from './CardActsProvider';
import { CardToastBar } from './CardToastBar';
import { ChallengeDeckCard } from './ChallengeDeckCard';
import { FinishedDeckCard } from './FinishedDeckCard';
import { withFinishedCard } from './finished-deck';
import { STREAK_COPY } from '@/components/streak/streak-copy';
import { TODAY_COPY } from './constants/today-copy';
import { DayDoneCard } from './DayDoneCard';
import { dayShareParams } from './day-share-route';
import { DoneChips } from './DoneChips';
import { FirstRunCard } from './FirstRunCard';
import { GroupDeckCard } from './GroupDeckCard';
import { DeckErrorCard, DeckSkeleton } from './PlainDeckCards';
import { StartGroupDeckCard } from './StartGroupDeckCard';
import { TodayDeck } from './TodayDeck';
import { TodayHeader } from './TodayHeader';
import { dayMonthLabel, lastUpdatedLabel, tallyLabel, weekdayLabel } from './today-labels';
import { TodayTally } from './TodayTally';
import type { DeckItem, StreakPrompt, TallySegment, TodayFocus } from './types/today-deck';
import { usePendingBadgeAnnouncement } from './usePendingBadgeAnnouncement';
import { useDayFinishedPage } from './useDayFinishedPage';
import { useFinishedCard } from './useFinishedCard';
import { useFirstRunSuggestions } from './useFirstRunSuggestions';
import { useTodayQueries } from './useTodayQueries';

const SKELETON_SEGMENTS: readonly TallySegment[] = ['a', 'b', 'c', 'd'].map((id) => ({
  id,
  kind: 'walk',
  fill: 0,
  isDone: false,
}));

type TodayData = ReturnType<typeof useTodayQueries>;

export function HomeScreen({
  focus = null,
  prompt = null,
}: {
  focus?: TodayFocus | null;
  prompt?: StreakPrompt | null;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  const today = useTodayQueries();
  const now = new Date();
  const sync = usePendingSync();
  const [showParked, setShowParked] = useState(false);
  const [groupToast, setGroupToast] = useState<string | null>(null);
  const syncStatus =
    sync.parkedCount > 0
      ? {
          tone: 'attention' as const,
          label: attentionSetsLabel(sync.parkedCount),
          onPress: () => setShowParked(true),
        }
      : sync.pendingCount > 0
        ? { tone: 'syncing' as const, label: syncingSetsLabel(sync.pendingCount) }
        : null;

  return (
    <CardActsProvider>
      <View style={styles.container}>
        <RefreshableScroll
          contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
          onPullRefresh={today.refetchAll}
          style={styles.scroll}
          testID="home-screen"
        >
          <TodayHeader
            date={dayMonthLabel(now)}
            onOpenInbox={() => router.push('/notifications')}
            streak={
              today.me?.weekStreak
                ? {
                    weeks: today.me.weekStreak.weeks,
                    onPress: () => router.navigate('/(tabs)/profile'),
                  }
                : null
            }
            syncStatus={syncStatus}
            unreadCount={today.unreadCount}
            weekday={weekdayLabel(now)}
          />
          <TodayBody
            focus={focus}
            onGroupToast={setGroupToast}
            prompt={prompt}
            today={today}
            weekday={weekdayLabel(now)}
          />
        </RefreshableScroll>
        <ParkedSetsSheet
          entries={sync.parked}
          onDismiss={() => setShowParked(false)}
          visible={showParked}
        />
        <CardToastBar />
        {groupToast ? (
          <DeckToast
            message={groupToast}
            onDismiss={() => setGroupToast(null)}
            testID="home-group-toast"
          />
        ) : null}
      </View>
    </CardActsProvider>
  );
}

function TodayBody({
  today,
  weekday,
  focus,
  prompt,
  onGroupToast,
}: {
  today: TodayData;
  weekday: string;
  focus: TodayFocus | null;
  prompt: StreakPrompt | null;
  onGroupToast: (message: string) => void;
}) {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { challengesQuery, deck } = today;
  const isDayEmpty = challengesQuery.isSuccess && deck.totalCount === 0;
  const firstRun = useFirstRunSuggestions(isDayEmpty, today.categories);

  if (challengesQuery.isPending) {
    return (
      <View style={styles.section}>
        <TodayTally label={null} runLabel={null} segments={SKELETON_SEGMENTS} winLineAfter={null} />
        <DeckSkeleton />
      </View>
    );
  }

  if (challengesQuery.isError && !challengesQuery.data) {
    return (
      <View style={styles.section}>
        <DeckErrorCard onRetry={() => void challengesQuery.refetch()} />
      </View>
    );
  }

  if (isDayEmpty) {
    return (
      <View style={styles.section}>
        <Text style={styles.sentence}>{TODAY_COPY.emptySentence}</Text>
        <FirstRunCard
          isEnrolling={firstRun.isEnrolling}
          isStartingSet={firstRun.isStartingSet}
          onAdd={firstRun.enroll}
          onDoSet={() => void firstRun.startPushupSet()}
          onSeeAll={() => router.push('/manage-challenges')}
          suggestions={firstRun.suggestions}
        />
      </View>
    );
  }

  return (
    <DeckSection
      focus={focus}
      onGroupToast={onGroupToast}
      prompt={prompt}
      today={today}
      weekday={weekday}
    />
  );
}

function DeckSection({
  today,
  weekday,
  focus,
  prompt,
  onGroupToast,
}: {
  today: TodayData;
  weekday: string;
  focus: TodayFocus | null;
  prompt: StreakPrompt | null;
  onGroupToast: (message: string) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { deck, me, challengesQuery } = today;
  const streak = me?.weekStreak;
  const quietChallenge =
    challengesQuery.data?.challenges.find(
      (challenge) => challenge.challengeId === prompt?.quietChallengeId,
    ) ?? null;
  const finished = useFinishedCard();
  const renderItem = useDeckItemRenderer(today, weekday, finished, onGroupToast);
  const opensDayPage = useDayFinishedPage(finished.finish, deck.items, finished.dismiss);
  usePendingBadgeAnnouncement(finished.finish == null && !opensDayPage);
  const items =
    finished.finish && !opensDayPage ? withFinishedCard(deck.items, finished.finish) : deck.items;
  const openDoneChallenge = useOpenDoneChallenge(today.liveGroups);
  const isShowingStaleCopy = challengesQuery.isError && challengesQuery.data !== undefined;

  return (
    <View style={styles.section}>
      {streak?.endedLastWeek && streak.weeks === 0 ? (
        <Text style={styles.sentence} testID="home-lapsed">
          {STREAK_COPY.fresh}
        </Text>
      ) : null}
      <TodayTally
        label={tallyLabel(deck)}
        runLabel={weekDaysLabel(streak)}
        weekDots={streak ? { filled: streak.activeDayKeys.length, total: streak.targetDays } : null}
        segments={deck.segments}
        updatedLabel={isShowingStaleCopy ? lastUpdatedLabel(challengesQuery.dataUpdatedAt) : null}
        winLineAfter={deck.winLineAfter}
      />
      <RecoveryPrompt
        forceOpen={prompt?.isRecovery ?? false}
        onForceHandled={prompt?.onHandled}
        streak={streak}
        todayKey={today.dayKey}
      />
      <QuietChallengeSheet
        challenge={quietChallenge}
        onClose={() => prompt?.onHandled()}
        onKept={onGroupToast}
        weeks={prompt?.quietWeeks ?? 0}
      />
      <TodayDeck
        doneCount={deck.isDayDone ? 0 : deck.done.length}
        focus={focus}
        items={items}
        key={items[0]?.type === 'finished' ? items[0].key : 'deck'}
        renderItem={renderItem}
      />
      {deck.isDayDone ? null : <DoneChips items={deck.done} onOpen={openDoneChallenge} />}
      {deck.showsMembershipLine ? <MembershipLine /> : null}
    </View>
  );
}

function useOpenChallenge() {
  const router = useRouter();
  return (challengeId: string) => router.navigate(`/challenge/${challengeId}`);
}

/** A finished camera exercise goes straight to another set; anything else opens its page. */
function useOpenDoneChallenge(liveGroups: Parameters<typeof anotherSetRoute>[2]) {
  const router = useRouter();
  const openChallenge = useOpenChallenge();
  return (challenge: TodayChallenge) => {
    if (canPracticeAgain(challenge)) {
      router.push(anotherSetRoute(challenge.challengeId, challenge.capture?.metric, liveGroups));
      return;
    }

    openChallenge(challenge.challengeId);
  };
}

function useDeckItemRenderer(
  today: TodayData,
  weekday: string,
  finished: Pick<ReturnType<typeof useFinishedCard>, 'dismiss' | 'hold'>,
  onGroupToast: (message: string) => void,
) {
  const router = useRouter();
  const openChallenge = useOpenChallenge();
  const cardActs = useCardActs();
  const { deck, me } = today;
  const streakWeeks = me?.weekStreak?.weeks ?? 0;

  function actOnGroup(matchId: string, session: MatchSessionRoute | null) {
    router.push(session ? `/matches/${matchId}/${session}` : `/matches/${matchId}`);
  }

  function openDayShare() {
    router.push({
      pathname: '/share/day',
      params: dayShareParams({
        weekday,
        dateLabel: dayMonthLabel(new Date()),
        completedCount: deck.win.filled,
        totalCount: deck.win.target,
        pointsToday: deck.pointsToday,
        streakWeeks,
        kinds: deck.done.map((item) => item.kind),
      }),
    });
  }

  return function renderDeckItem(item: DeckItem) {
    if (item.type === 'finished') {
      return <FinishedDeckCard item={item} onHold={finished.hold} onNext={finished.dismiss} />;
    }

    if (item.type === 'dayDone') {
      return (
        <DayDoneCard
          completedCount={deck.win.filled}
          onShare={openDayShare}
          pointsToday={deck.pointsToday}
          todayKey={today.dayKey}
          weekStreak={me?.weekStreak}
          tomorrowTip={today.tomorrowTip}
          totalCount={deck.win.target}
          weekday={weekday}
          weeklyRank={today.weeklyRank}
          weeklyRankAtDayStart={today.weeklyRankAtDayStart}
        />
      );
    }

    if (item.type === 'group') {
      return (
        <GroupDeckCard
          item={item}
          now={new Date()}
          onAct={(session) => actOnGroup(item.match.id, session)}
          onOpen={() => router.push(`/matches/${item.match.id}`)}
          onToast={onGroupToast}
          senderName={me?.name ?? TODAY_COPY.you}
        />
      );
    }

    if (item.type === 'startGroup') {
      return <StartGroupDeckCard onStart={() => router.push('/matches/create')} />;
    }

    return (
      <ChallengeDeckCard
        isBusy={cardActs.isActing(item.challenge.id)}
        item={item}
        onAct={() => cardActs.act(item.challenge)}
        onDecrement={
          isCountedOnCard(item.challenge) && waterGlassCount(item.challenge) > 0
            ? () => cardActs.removeGlass(item.challenge)
            : null
        }
        onOpen={() => openChallenge(item.challenge.challengeId)}
        phoneSteps={deck.phoneSteps}
        todayKey={today.dayKey}
        totalCount={deck.totalCount}
        weekDayKeys={deck.weekDayKeys}
      />
    );
  };
}

function MembershipLine() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push('/membership')}
      style={styles.membership}
      testID="home-membership-line"
    >
      <Glyph color={colors.muted} name="lock" size={15} />
      <Text style={styles.membershipText}>
        {TODAY_COPY.membershipLine}{' '}
        <Text style={styles.membershipLink}>{TODAY_COPY.membershipLink}</Text>
      </Text>
    </Pressable>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scroll: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    content: {
      paddingHorizontal: 20,
      paddingBottom: spacing.xl,
    },
    section: {
      marginTop: 20,
      gap: spacing.md,
    },
    sentence: {
      color: theme.colors.text,
      fontSize: fontSize.row,
      lineHeight: 21,
      paddingHorizontal: spacing.xs,
    },
    sentenceMuted: {
      color: theme.colors.muted,
    },
    membership: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: spacing.xs,
    },
    membershipText: {
      flex: 1,
      color: theme.colors.muted,
      fontSize: fontSize.meta,
    },
    membershipLink: {
      color: theme.colors.text,
      fontWeight: fontWeight.medium,
    },
  });
