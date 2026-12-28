import { visualOf } from './types';
import type { MatchMetric, BadgePendingEvent } from '@product/contract';
import { fontSize, fontWeight, stagger } from '@product/brand';
import { useQueryClient } from '@tanstack/react-query';
import { type Href, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Confetti } from '@/components/celebration';
import { apiClient } from '@/lib/api';
import { goBackOrHome } from '@/lib/go-back';
import { playMilestoneHaptic, playTapHaptic } from '@/lib/haptics';
import {
  advanceBadgeAnnouncement,
  clearBadgeAnnouncements,
  currentBadgeAnnouncement,
  isBadgeAnnouncementPreview,
} from '@/lib/badge-announcement-session';
import { useReduceMotion } from '@/lib/use-reduce-motion';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { announcementContent } from './announcement-content';
import { ANNOUNCEMENT_COPY } from './constants/announcement-copy';
import { BOOK_QUERY_KEY, MATCHES_QUERY_KEY } from './constants/book-copy';
import { handoverScale } from './handover-sample';
import { HANDOVER, HANDOVER_BEAT_MS } from './handover-track';
import { HandoverGoat } from './HandoverGoat';
import { HandoverBadge } from './HandoverBadge';
import { BadgeAnnouncementCard } from './BadgeAnnouncementCard';

const TEXT_LINES = 7;
const DONE_AFTER_TEXT_MS = 700;
const SWIPE_CLOSE_DY = 80;

/** Hand it over: the goat throws the badge onto the card of the set that earned it. */
export function BadgeAnnouncementScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const theme = useTheme();
  const styles = useThemedStyles(createStyles);
  const reduceMotion = useReduceMotion();
  const queryClient = useQueryClient();
  const preview = isBadgeAnnouncementPreview();
  const [event, setEvent] = useState<BadgePendingEvent | null>(() => currentBadgeAnnouncement());
  const [contestMetric, setContestMetric] = useState<MatchMetric | undefined>();
  const [playKey, setPlayKey] = useState(0);

  useEffect(() => {
    if (event) {
      return;
    }

    goBackOrHome();
  }, [event]);

  useEffect(() => {
    if (!event || event.badge.tone !== 'contest') {
      setContestMetric(undefined);
      return;
    }

    if (event.sourceKind !== 'match_attempt' && event.sourceKind !== 'match_settled') {
      return;
    }

    let cancelled = false;
    void apiClient.getMatch({ matchId: event.sourceId }).then((board) => {
      if (!cancelled) {
        setContestMetric(board.metric);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [event]);

  const closeAndAdvance = useCallback(async () => {
    if (event && !preview) {
      try {
        await apiClient.badges.markSeen({ eventIds: [event.id] });
      } catch {
        // Leaving still has to work if the mark-seen write fails; the event stays pending.
      }
    }

    const next = advanceBadgeAnnouncement();
    if (next) {
      setEvent(next);
      setPlayKey((key) => key + 1);
      return;
    }

    clearBadgeAnnouncements();
    goBackOrHome();
  }, [event, preview]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          gesture.dy > 12 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderRelease: (_event, gesture) => {
          if (gesture.dy > SWIPE_CLOSE_DY) {
            void closeAndAdvance();
          }
        },
      }),
    [closeAndAdvance],
  );

  if (!event) {
    return <View style={styles.screen} />;
  }

  return (
    <View
      style={[styles.screen, { backgroundColor: theme.colors.background }]}
      testID="badge-announcement-screen"
      {...pan.panHandlers}
    >
      <HandoverMoment
        event={event}
        key={`${event.id}-${playKey}`}
        onDone={() => void closeAndAdvance()}
        onPin={() => void pinBadge(event, preview, queryClient)}
        onShare={() =>
          router.push({
            pathname: '/badges/share',
            params: {
              badgeId: event.badgeId,
              level: String(event.level),
              moment: 'unlock',
              ...(contestMetric ? { contestMetric } : {}),
            },
          } as unknown as Href)
        }
        originY={insets.top}
        reduceMotion={reduceMotion}
        scale={handoverScale(width)}
      />
    </View>
  );
}

async function pinBadge(
  event: BadgePendingEvent,
  preview: boolean,
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<void> {
  void playTapHaptic();
  if (preview) {
    return;
  }

  await apiClient.badges.pin({ badgeId: event.badgeId });
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: BOOK_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: MATCHES_QUERY_KEY }),
  ]);
}

function HandoverMoment({
  event,
  contestMetric,
  originY,
  scale,
  reduceMotion,
  onDone,
  onShare,
  onPin,
}: {
  event: BadgePendingEvent;
  contestMetric?: MatchMetric;
  originY: number;
  scale: number;
  reduceMotion: boolean;
  onDone: () => void;
  onShare: () => void;
  onPin: () => void;
}) {
  const theme = useTheme();
  const elapsedMs = useSharedValue(reduceMotion ? 10_000 : 0);
  const fade = useSharedValue(reduceMotion ? 0 : 1);
  const deal = useSharedValue(reduceMotion ? 1 : 0);
  const [textStep, setTextStep] = useState(reduceMotion ? TEXT_LINES : 0);
  const [doneVisible, setDoneVisible] = useState(reduceMotion);
  const [confettiKey, setConfettiKey] = useState(0);
  const [shine, setShine] = useState(reduceMotion);
  const slapped = useRef(false);
  const content = announcementContent(event, contestMetric);
  const tone =
    content.kind === 'streak' ? theme.deckCards.streakTone : theme.deckCards.tones[content.kind];
  const restX = HANDOVER.rest.x * scale;
  const restY = originY + HANDOVER.rest.y * scale;
  const slapMs = HANDOVER.slapBeat * HANDOVER_BEAT_MS;
  const textMs = HANDOVER.textBeat * HANDOVER_BEAT_MS;
  const visual = visualOf(event.badge);

  useEffect(() => {
    if (reduceMotion) {
      fade.value = withTiming(1, {
        duration: HANDOVER.reduceMotionFadeMs,
        easing: Easing.out(Easing.cubic),
      });
      void playMilestoneHaptic();
      return;
    }

    elapsedMs.value = 0;
    elapsedMs.value = withTiming(HANDOVER.goatClip.durationMs + 400, {
      duration: HANDOVER.goatClip.durationMs + 400,
      easing: Easing.linear,
    });
    deal.value = withTiming(1, {
      duration: HANDOVER.card.dealBeats * HANDOVER_BEAT_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [deal, elapsedMs, fade, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }

    const slapTimer = setTimeout(() => {
      if (slapped.current) {
        return;
      }

      slapped.current = true;
      void playMilestoneHaptic();
      setConfettiKey((key) => key + 1);
      setShine(true);
    }, slapMs);

    const textTimers = Array.from({ length: TEXT_LINES }, (_, index) =>
      setTimeout(() => setTextStep(index + 1), textMs + index * stagger),
    );
    const doneTimer = setTimeout(() => setDoneVisible(true), textMs + DONE_AFTER_TEXT_MS);

    return () => {
      clearTimeout(slapTimer);
      clearTimeout(doneTimer);
      textTimers.forEach(clearTimeout);
    };
  }, [reduceMotion, slapMs, textMs]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const dealStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, deal.value * 3),
    transform: [{ translateY: (1 - deal.value) * HANDOVER.card.dealFromY * scale }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: HANDOVER.card.x * scale,
            top: originY + HANDOVER.card.y * scale,
            width: HANDOVER.card.width * scale,
          },
          dealStyle,
        ]}
      >
        <BadgeAnnouncementCard
          event={event}
          height={HANDOVER.card.height * scale}
          onPin={onPin}
          onShare={onShare}
          rarityActive={textStep >= 5}
          textStep={textStep}
        />
      </Animated.View>
      {reduceMotion ? (
        <HandoverBadge
          elapsedMs={elapsedMs}
          layer="rest"
          level={content.level}
          originY={originY}
          scale={scale}
          shine={false}
          badge={visual}
        />
      ) : (
        <>
          <HandoverBadge
            elapsedMs={elapsedMs}
            layer="behind"
            level={content.level}
            originY={originY}
            scale={scale}
            shine={false}
            badge={visual}
          />
          <HandoverGoat originY={originY} play scale={scale} />
          <HandoverBadge
            elapsedMs={elapsedMs}
            layer="front"
            level={content.level}
            originY={originY}
            scale={scale}
            shine={shine}
            badge={visual}
          />
        </>
      )}
      <Confetti
        burstKey={confettiKey}
        colors={[theme.colors.primary, tone]}
        origin={{ x: restX, y: restY }}
        testID="badge-slap-confetti"
      />
      {doneVisible ? (
        <Pressable
          accessibilityRole="button"
          onPress={onDone}
          style={[stylesDone.done, { top: originY + 18 }]}
          testID="badge-announcement-done"
        >
          <DoneLabel />
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

function DoneLabel() {
  const styles = useThemedStyles(createStyles);
  return <Text style={styles.doneLabel}>{ANNOUNCEMENT_COPY.done}</Text>;
}

const stylesDone = StyleSheet.create({
  done: {
    position: 'absolute',
    right: 24,
  },
});

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
    },
    done: {
      position: 'absolute',
      right: 24,
    },
    doneLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.md,
      fontWeight: fontWeight.semibold,
    },
  });
