import type { MatchBoard } from '@product/client';
import { fontSize, fontWeight, lineHeight, spacing } from '@product/brand';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glyph } from '@/components/icons';
import { ProfilePhotoPreviewModal } from '@/components/profile/ProfilePhotoPreviewModal';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { GroupStandings } from '../GroupStandings';
import { RESULT_COPY, WEEK_COPY } from '../match-copy';
import { finalLineByUser } from '../week-podiums';
import { isWeekBoard } from '../week-round';
import {
  DOCK_BUTTON_SIZE,
  DOCK_MIN_FOOT,
  NAV_HEIGHT,
  NAV_TOP_GAP,
  RESULT_GUTTER,
} from './constants';
import { resultEyebrow } from './result-lines';
import type { ResultTapDirection } from './result-taps';
import { ResultTapZone } from './ResultTapZone';
import { groupTitle } from '../group-today';

interface ResultBoardProps {
  board: MatchBoard;
  isCrewSaved: boolean;
  onSaveCrew: () => void;
  onTap: (direction: ResultTapDirection) => void;
}

/**
 * Where everyone finished, each bar measured against the winner. Only the
 * heading and the empty page below take step taps; rows keep their own press.
 */
export function ResultBoard({ board, isCrewSaved, onSaveCrew, onTap }: ResultBoardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const week = isWeekBoard(board) ? board.weekInfo : null;
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const footRoom = Math.max(insets.bottom, DOCK_MIN_FOOT) + DOCK_BUTTON_SIZE + 12;

  return (
    <View style={[styles.page, { paddingBottom: footRoom }]} testID="match-result-board">
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + NAV_TOP_GAP + NAV_HEIGHT + spacing.md },
        ]}
      >
        <ResultTapZone onTap={onTap} testID="match-result-board-heading-tap">
          <Text accessibilityRole="header" style={styles.title}>
            {week ? WEEK_COPY.week(week.week) : RESULT_COPY.finalBoard}
          </Text>
          <Text numberOfLines={1} style={styles.meta}>
            {week
              ? `${groupTitle(board.standings, board)} · ${WEEK_COPY.weeksLeft(week.weekCount - week.week)}`
              : resultEyebrow(board)}
          </Text>
        </ResultTapZone>
        <View style={styles.list}>
          <GroupStandings
            accolades={finalLineByUser(board)}
            hasTitle={false}
            matchId={board.id}
            onPreviewPhoto={setPreviewUri}
            rules={board}
            standings={board.standings}
          />
        </View>
        {week?.nextTarget ? (
          <View style={styles.save} testID="match-week-number">
            <Glyph color={colors.muted} name="target" size={20} strokeWidth={2} />
            <Text style={styles.saveLabel}>
              {WEEK_COPY.yourNumber(week.week + 1, week.nextTarget)}
            </Text>
          </View>
        ) : null}
        {board.canSaveCrew ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isCrewSaved }}
            disabled={isCrewSaved}
            onPress={onSaveCrew}
            style={({ pressed }) => [styles.save, pressed ? styles.pressed : null]}
            testID="match-save-crew"
          >
            <Glyph
              color={isCrewSaved ? colors.accent : colors.muted}
              name={isCrewSaved ? 'check' : 'bookmark'}
              size={20}
              strokeWidth={2}
            />
            <Text style={styles.saveLabel}>
              {isCrewSaved ? RESULT_COPY.crewSaved : RESULT_COPY.saveCrewForNext}
            </Text>
          </Pressable>
        ) : null}
        <ResultTapZone
          onTap={onTap}
          style={styles.emptyPage}
          testID="match-result-board-foot-tap"
        />
      </ScrollView>
      {previewUri ? (
        <ProfilePhotoPreviewModal
          imageUri={previewUri}
          onClose={() => setPreviewUri(null)}
          visible
        />
      ) : null}
    </View>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    page: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: theme.colors.background,
    },
    content: {
      flexGrow: 1,
      paddingHorizontal: RESULT_GUTTER,
      paddingBottom: spacing.lg,
    },
    title: {
      color: theme.colors.text,
      fontSize: fontSize.headline,
      fontWeight: fontWeight.semibold,
      letterSpacing: -0.9,
      lineHeight: lineHeight.headline,
    },
    meta: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      lineHeight: lineHeight.row,
      marginTop: spacing.xs,
    },
    list: {
      marginTop: spacing.md,
      marginHorizontal: -spacing.sm,
    },
    save: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 10,
      minHeight: 48,
      marginTop: spacing.md,
    },
    saveLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.row,
      fontWeight: fontWeight.semibold,
    },
    emptyPage: {
      flex: 1,
    },
    pressed: {
      opacity: 0.7,
    },
  });
