import type { MatchScoringMode } from '@product/client';
import {
  isScoringModeAllowedForMetric,
  matchScoringModeSchema,
} from '@product/contract/match-board';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DeckButton, DeckSheetModal } from '@/components/deck';
import type { GlyphName } from '@/components/icons';
import { ActivityGrid, WORKOUT_GUIDE_COPY, WorkoutGuide } from '@/components/mascot';
import { type GroupRules, scoringModeHint } from './group-rule-copy';
import { CREATE_COPY, MATCH_MODE_LABEL } from './match-copy';
import {
  MATCH_ANY_DAILY_CHOICE,
  MATCH_ANY_DAILY_LABEL,
  MATCH_METRIC_LABEL,
  MATCH_POSE_METRICS,
  type MatchActivityChoice,
} from './match-metric';
import { SheetChoice } from './SheetChoice';

const MODE_GLYPH: Record<MatchScoringMode, GlyphName> = {
  best_single: 'trophy',
  cumulative_total: 'strength',
  days_completed: 'flame',
};

interface RuleSheetProps {
  visible: boolean;
  onClose: () => void;
  rules: GroupRules;
}

/** The three ways to win, each with an example. One that cannot run here is dimmed, not hidden. */
export function HowYouWinSheet({
  visible,
  onClose,
  rules,
  onChoose,
}: RuleSheetProps & { onChoose: (mode: MatchScoringMode) => void }) {
  return (
    <DeckSheetModal
      footer={<SheetDone onClose={onClose} />}
      onDismiss={onClose}
      testID="match-create-mode-sheet"
      title={CREATE_COPY.howYouWinTitle}
      visible={visible}
    >
      {matchScoringModeSchema.options.map((mode) => (
        <SheetChoice
          glyph={MODE_GLYPH[mode]}
          hint={scoringModeHint(mode, rules)}
          isDisabled={!isScoringModeAllowedForMetric(rules.metric, mode)}
          isSelected={mode === rules.scoringMode}
          key={mode}
          onPress={() => onChoose(mode)}
          testID={`match-mode-${mode}`}
          title={MATCH_MODE_LABEL[mode]}
        />
      ))}
    </DeckSheetModal>
  );
}

const ACTIVITY_HINT: Record<MatchActivityChoice, string> = {
  walk: 'Walks you already track count',
  pushups: 'Sets counted by the camera',
  squats: 'Sets counted by the camera',
  plank: 'Hold timed by the camera',
  jumping_jacks: 'Sets counted by the camera',
  burpees: 'Sets counted by the camera',
  sit_ups: 'Sets counted by the camera',
  mountain_climbers: 'Sets counted by the camera',
  lunges: 'Left and right counted together',
  any_daily: 'Whatever each person is working on',
};

function activityTitle(choice: MatchActivityChoice): string {
  return choice === MATCH_ANY_DAILY_CHOICE ? MATCH_ANY_DAILY_LABEL : MATCH_METRIC_LABEL[choice];
}

/**
 * What counts. The goat shows each activity; a tap picks it and the i opens how
 * to do it and why it helps, in the same sheet. An open streak is only on offer
 * when the group is won on days.
 */
export function ActivitySheet({
  visible,
  onClose,
  rules,
  activityChoice,
  onChoose,
}: RuleSheetProps & {
  activityChoice: MatchActivityChoice;
  onChoose: (choice: MatchActivityChoice) => void;
}) {
  const [guideFor, setGuideFor] = useState<MatchActivityChoice | null>(null);
  const poseChoices: MatchActivityChoice[] = [...MATCH_POSE_METRICS];
  const choices: MatchActivityChoice[] =
    rules.scoringMode === 'days_completed'
      ? [MATCH_ANY_DAILY_CHOICE, ...poseChoices, 'walk']
      : [...poseChoices, 'walk'];

  useEffect(() => {
    if (!visible) {
      setGuideFor(null);
    }
  }, [visible]);

  const footer = guideFor ? (
    <View style={styles.done}>
      <DeckButton
        label={WORKOUT_GUIDE_COPY.choose(activityTitle(guideFor).toLowerCase())}
        onPress={() => {
          onChoose(guideFor);
          setGuideFor(null);
        }}
        testID="match-guide-choose"
      />
      <DeckButton
        label={WORKOUT_GUIDE_COPY.back}
        onPress={() => setGuideFor(null)}
        testID="match-guide-back"
        variant="quiet"
      />
    </View>
  ) : (
    <SheetDone onClose={onClose} />
  );

  return (
    <DeckSheetModal
      footer={footer}
      onDismiss={onClose}
      testID="match-create-activity-sheet"
      title={guideFor ? undefined : CREATE_COPY.activityTitle}
      visible={visible}
    >
      {guideFor ? (
        <WorkoutGuide
          activity={guideFor}
          countedBy={ACTIVITY_HINT[guideFor]}
          testID="match-activity-guide"
          title={activityTitle(guideFor)}
        />
      ) : (
        <ActivityGrid
          items={choices.map((choice) => ({
            activity: choice,
            title: activityTitle(choice),
            hint: ACTIVITY_HINT[choice],
          }))}
          onInfo={setGuideFor}
          onSelect={onChoose}
          selected={activityChoice}
          testID="match-activity-grid"
        />
      )}
    </DeckSheetModal>
  );
}

export function SheetDone({ onClose }: { onClose: () => void }) {
  return (
    <View style={styles.done}>
      <DeckButton label={CREATE_COPY.done} onPress={onClose} testID="match-sheet-done" />
    </View>
  );
}

const styles = StyleSheet.create({
  done: {
    marginTop: 18,
  },
});
