import { fontSize, fontWeight, radii, spacing } from '@product/brand';
import { useKeepAwake } from 'expo-keep-awake';
import { useState } from 'react';
import { Confetti } from '@/components/celebration';
import {
  ActivityIndicator,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeckButton, DeckNavButton } from '@/components/deck';
import { ScreenLoader } from '@/components/feedback';
import { QUICKPOSE_SDK_KEY } from '@/lib/config';
import { type Theme, useTheme, useThemedStyles } from '@/theme';
import { POSE_COPY } from './constants/doing-copy';
import { PoseCountHud } from './PoseCountHud';
import { ProofClipActions } from './ProofClipActions';
import { ProofClipAudienceSheet } from './ProofClipAudienceSheet';
import {
  poseCameraPlacement,
  poseCoachBanner,
  poseReviewTitle,
  poseShortLine,
  PRACTICE_SESSION_TITLE,
} from './pose-session-copy';
import { saveFailedMessage } from './save-error';
import { type PoseSession, type PoseSessionProps, usePoseSession } from './usePoseSession';

export type PoseSessionScreenProps = PoseSessionProps;

/** Same geometry as the gym photo shutter (`CaptureCameraScreen`). */
const SHUTTER_SIZE = 78;
const SHUTTER_CORE = SHUTTER_SIZE - 16;
const STOP_SQUARE = 28;
const GUIDE_WIDTH = 230;
const GUIDE_TOP = '18%';
/** Fallback until the bottom panel reports its height. */
const GUIDE_BOTTOM_FALLBACK = '28%';
const GUIDE_GAP = 12;

function pillLabel(props: PoseSessionProps, target: number): string {
  if (props.mode === 'practice') {
    return 'Extra set';
  }

  return target > 0 ? `${POSE_COPY.goal} ${target}` : PRACTICE_SESSION_TITLE;
}

/** Push-ups counted by the camera. The screen is the camera, so it stays dark in either scheme. */
export function PoseSessionScreen(props: PoseSessionScreenProps) {
  // Phone is propped and untouched during setup and the set — keep the backlight on.
  useKeepAwake();

  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const session = usePoseSession(props);
  const [panelHeight, setPanelHeight] = useState(0);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  if (session.isLoading) {
    return <ScreenLoader />;
  }

  const isRecording = session.proofStatus === 'recording';

  return (
    <View
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout;
        setStageSize({ width, height });
      }}
      style={styles.screen}
      testID="pose-session-screen"
    >
      <PoseCamera session={session} />
      {session.phase === 'setup' ? (
        <BodyGuide fits={session.snapshot.bodyInFrame} panelHeight={panelHeight} />
      ) : null}
      {session.phase === 'counting' ? (
        <PoseCountHud
          count={session.count}
          meta={
            session.finishCountdown != null
              ? POSE_COPY.finishingIn(session.finishCountdown)
              : poseCoachBanner(session.snapshot)
          }
          target={session.hudTarget}
          targetPulseKey={session.targetPulseKey}
        />
      ) : null}
      {session.preCountDigit != null ? (
        <View pointerEvents="none" style={styles.preCountOverlay} testID="pose-pre-count">
          <Text style={styles.preCountDigit}>{session.preCountDigit}</Text>
        </View>
      ) : null}
      {session.confettiBurstKey > 0 ? (
        <Confetti
          burstKey={session.confettiBurstKey}
          colors={[colors.primary, colors.accent]}
          kind="full"
          origin={{
            x: stageSize.width / 2,
            y: Math.max(160, stageSize.height * 0.28),
          }}
          testID="pose-confetti"
        />
      ) : null}
      <PoseTopBar
        isRecording={isRecording}
        label={pillLabel(props, session.target)}
        onClose={session.leave}
      />
      <PoseBottom
        mode={props.mode}
        onPanelLayout={(event) => setPanelHeight(event.nativeEvent.layout.height)}
        session={session}
      />
      <ProofClipAudienceSheet
        onDismiss={session.closeAudienceSheet}
        onDone={session.confirmAudienceSheet}
        onSelect={session.setProofAudience}
        selected={session.proofAudience}
        visible={session.showAudienceSheet}
      />
    </View>
  );
}

function PoseCamera({ session }: { session: PoseSession }) {
  const styles = useThemedStyles(createStyles);
  const { QuickPoseCamera } = session.camera;
  const keepMountedForProof = session.proofStatus === 'finalizing';
  const isLive =
    (session.phase !== 'review' || keepMountedForProof) &&
    QuickPoseCamera !== null &&
    Boolean(QUICKPOSE_SDK_KEY);

  return (
    <View
      style={[
        styles.stage,
        session.phase === 'review' || keepMountedForProof ? styles.stageDimmed : null,
      ]}
      testID="pose-camera"
    >
      {isLive && QuickPoseCamera ? (
        <QuickPoseCamera
          key={session.cameraSessionKey}
          metric={session.metric}
          finishProofEndAtMs={session.finishProofEndAtMs}
          finishProofToken={session.finishProofToken}
          onProofRecorded={session.handleProofRecorded}
          onProofRecordingError={session.handleProofRecordingError}
          onUpdate={session.handleQuickPoseUpdate}
          proofCount={session.proofCount}
          proofRecording={session.proofRecording}
          pushupGateConfig={session.pushupGateConfig}
          resetCountToken={session.resetCountToken}
          sdkKey={QUICKPOSE_SDK_KEY}
        />
      ) : (
        <View style={styles.fallbackWrap}>
          <Text style={styles.fallback}>
            {session.phase === 'review' ? '' : session.camera.detail}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Where to be: dashed until you fit, then solid in the done colour. */
function BodyGuide({ fits, panelHeight }: { fits: boolean; panelHeight: number }) {
  const styles = useThemedStyles(createStyles);
  const bottom = panelHeight > 0 ? panelHeight + GUIDE_GAP : GUIDE_BOTTOM_FALLBACK;

  return (
    <View
      pointerEvents="none"
      style={[styles.guide, { bottom }, fits ? styles.guideFits : null]}
      testID="pose-guide"
    />
  );
}

function PoseTopBar({
  label,
  onClose,
  isRecording,
}: {
  label: string;
  onClose: () => void;
  isRecording: boolean;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View pointerEvents="box-none" style={[styles.topBar, { top: insets.top + spacing.sm }]}>
      <DeckNavButton
        accessibilityLabel="Close"
        glyph="close"
        onPress={onClose}
        overCamera
        testID="pose-back"
      />
      <View style={styles.topCentre}>
        <Text style={styles.pill}>{label}</Text>
        {isRecording ? (
          <View style={styles.recPill} testID="proof-recording-dot">
            <View style={styles.recordingDot} />
            <Text style={styles.recLabel}>{POSE_COPY.proofRecording}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.topSpacer} />
    </View>
  );
}

function PoseBottom({
  session,
  mode,
  onPanelLayout,
}: {
  session: PoseSession;
  mode: PoseSessionProps['mode'];
  onPanelLayout: (event: LayoutChangeEvent) => void;
}) {
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const paddingBottom = Math.max(insets.bottom, spacing.md) + spacing.md;

  if (session.phase === 'review') {
    return (
      <View
        onLayout={onPanelLayout}
        style={[styles.panel, { bottom: paddingBottom }]}
        testID="pose-review"
      >
        <PoseReview mode={mode} session={session} />
      </View>
    );
  }

  if (session.phase === 'counting') {
    const keepingGoing = session.finishCountdown != null;
    const filming = session.proofStatus === 'recording';

    return (
      <View
        onLayout={onPanelLayout}
        style={[styles.footSlim, { paddingBottom }]}
        testID="pose-counting-foot"
      >
        {keepingGoing ? (
          <DeckButton
            label={POSE_COPY.keepGoing}
            onPress={session.keepGoing}
            testID="keep-going-pose"
            variant="cameraGlass"
          />
        ) : (
          <StopShutter filming={filming} onPress={session.stopCounting} />
        )}
      </View>
    );
  }

  return (
    <View onLayout={onPanelLayout} style={[styles.footSlim, { paddingBottom }]}>
      <PoseSetupHint session={session} />
    </View>
  );
}

function PoseSetupHint({ session }: { session: PoseSession }) {
  const styles = useThemedStyles(createStyles);
  const placement = poseCameraPlacement(session.metric);
  const fits = session.snapshot.bodyInFrame;
  const showCoach = !fits || Boolean(session.sessionError) || !session.camera.isReady;
  const coach =
    session.sessionError ??
    (session.camera.isReady ? placement : session.camera.detail);

  if (!session.canRecordProof) {
    return (
      <>
        {showCoach ? (
          <Text style={styles.coach} testID="pose-status">
            {coach}
          </Text>
        ) : null}
        <DeckButton
          label={POSE_COPY.startNow}
          loading={session.isStarting}
          onPress={session.startNow}
          testID="start-pose"
          variant="quiet"
        />
      </>
    );
  }

  return (
    <>
      {showCoach ? (
        <Text style={styles.coach} testID="pose-status">
          {coach}
        </Text>
      ) : (
        <View testID="pose-status" />
      )}
      <RecordShutter loading={session.isStarting} onPress={session.startRecording} />
      <Pressable
        accessibilityLabel={POSE_COPY.countOnly}
        accessibilityRole="button"
        disabled={session.isStarting}
        onPress={session.startNow}
        style={({ pressed }) => [styles.countOnly, pressed ? styles.countOnlyPressed : null]}
        testID="start-pose"
      >
        <Text style={styles.countOnlyLabel}>{POSE_COPY.countOnly}</Text>
      </Pressable>
    </>
  );
}

function RecordShutter({ onPress, loading }: { onPress: () => void; loading: boolean }) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityLabel={POSE_COPY.recordSet}
      accessibilityRole="button"
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.shutter,
        pressed || loading ? styles.shutterPressed : null,
      ]}
      testID="record-pose"
    >
      <View style={styles.shutterCore} />
    </Pressable>
  );
}

function StopShutter({ onPress, filming }: { onPress: () => void; filming: boolean }) {
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityLabel={filming ? POSE_COPY.stopRecording : POSE_COPY.stop}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.shutter, pressed ? styles.shutterPressed : null]}
      testID="stop-pose"
    >
      <View style={styles.stopCore} />
    </Pressable>
  );
}

function PoseReview({ session, mode }: { session: PoseSession; mode: PoseSessionProps['mode'] }) {
  const { camera } = useTheme();
  const styles = useThemedStyles(createStyles);
  const count = session.count;
  const finalizing = session.proofStatus === 'finalizing';

  if (session.isSaving || finalizing) {
    return (
      <View style={styles.saving}>
        <ActivityIndicator color={camera.text} />
        <Text style={styles.panelSub}>
          {finalizing ? POSE_COPY.savingProof : POSE_COPY.saving}
        </Text>
      </View>
    );
  }

  const canSave = session.meetsTarget;
  const line = session.saveFailed
    ? saveFailedMessage(session.saveError)
    : canSave
      ? poseReviewTitle({ mode, count, meetsTarget: true })
      : session.target > 0
        ? poseShortLine({ count, target: session.target })
        : poseReviewTitle({ mode, count, meetsTarget: false });
  const showProof =
    !canSave && (Boolean(session.proofClipId) || session.proofFailed);
  const primaryAction = canSave || session.saveFailed ? session.save : session.retry;

  return (
    <>
      <Text style={styles.panelCount}>
        {count}
        {session.target > 0 ? <Text style={styles.panelOf}> of {session.target}</Text> : null}
      </Text>
      <Text style={styles.panelSub}>{line}</Text>
      {showProof ? (
        <ProofClipActions
          audience={session.proofAudience}
          clipId={session.proofClipId}
          failed={session.proofFailed && !session.proofClipId}
          isGroup={mode === 'match'}
        />
      ) : null}
      <View style={styles.panelAction}>
        <DeckButton
          label={POSE_COPY.tryAgain}
          onPress={primaryAction}
          testID={canSave || session.saveFailed ? 'submit-pose' : 'retry-pose'}
          variant="cameraSolid"
        />
      </View>
      <DeckButton
        label={POSE_COPY.notNow}
        onPress={session.leave}
        testID="pose-not-now"
        variant="quiet"
      />
    </>
  );
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: '#000000',
    },
    preCountOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.35)',
    },
    preCountDigit: {
      color: theme.camera.text,
      fontSize: 120,
      fontWeight: fontWeight.semibold,
      fontVariant: ['tabular-nums'],
    },
    stage: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: '#000000',
      overflow: 'hidden',
    },
    fallbackWrap: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
    },
    stageDimmed: {
      opacity: 0.6,
    },
    fallback: {
      color: theme.camera.subtext,
      fontSize: fontSize.sm,
      textAlign: 'center',
      paddingHorizontal: spacing.lg,
    },
    recordingDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#E5484D',
    },
    guide: {
      position: 'absolute',
      alignSelf: 'center',
      top: GUIDE_TOP,
      width: GUIDE_WIDTH,
      borderWidth: 2.5,
      borderStyle: 'dashed',
      borderColor: theme.camera.guide,
      borderTopLeftRadius: GUIDE_WIDTH / 2,
      borderTopRightRadius: GUIDE_WIDTH / 2,
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
    },
    guideFits: {
      borderStyle: 'solid',
      borderColor: theme.colors.primary,
    },
    topBar: {
      position: 'absolute',
      left: 18,
      right: 18,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    topCentre: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    pill: {
      color: theme.camera.text,
      backgroundColor: theme.camera.pill,
      fontSize: fontSize.sm,
      fontWeight: fontWeight.semibold,
      paddingHorizontal: 14,
      paddingVertical: spacing.sm,
      borderRadius: radii.full,
      overflow: 'hidden',
    },
    recPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: theme.camera.pill,
      paddingHorizontal: 10,
      paddingVertical: spacing.sm,
      borderRadius: radii.full,
    },
    recLabel: {
      color: theme.camera.text,
      fontSize: fontSize.xs,
      fontWeight: fontWeight.semibold,
      letterSpacing: 0.6,
    },
    topSpacer: {
      width: 40,
    },
    footSlim: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingTop: spacing.md,
      paddingHorizontal: 22,
      alignItems: 'center',
      gap: 10,
      backgroundColor: 'transparent',
    },
    coach: {
      color: theme.camera.text,
      fontSize: 14,
      fontWeight: fontWeight.medium,
      lineHeight: 19,
      textAlign: 'center',
      maxWidth: 280,
      textShadowColor: 'rgba(0,0,0,0.65)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 8,
      marginBottom: 2,
    },
    shutter: {
      width: SHUTTER_SIZE,
      height: SHUTTER_SIZE,
      borderRadius: SHUTTER_SIZE / 2,
      borderWidth: 4,
      borderColor: theme.camera.solid,
      alignItems: 'center',
      justifyContent: 'center',
    },
    shutterPressed: {
      opacity: 0.7,
    },
    shutterCore: {
      width: SHUTTER_CORE,
      height: SHUTTER_CORE,
      borderRadius: SHUTTER_CORE / 2,
      backgroundColor: '#E5484D',
    },
    stopCore: {
      width: STOP_SQUARE,
      height: STOP_SQUARE,
      borderRadius: 6,
      backgroundColor: '#E5484D',
    },
    countOnly: {
      minHeight: 40,
      paddingHorizontal: 12,
      paddingVertical: 8,
      justifyContent: 'center',
    },
    countOnlyPressed: {
      opacity: 0.7,
    },
    countOnlyLabel: {
      color: theme.camera.subtext,
      fontSize: 15,
      fontWeight: fontWeight.medium,
      letterSpacing: -0.2,
      textAlign: 'center',
    },
    panel: {
      position: 'absolute',
      left: 12,
      right: 12,
      borderRadius: 28,
      backgroundColor: theme.camera.panel,
      paddingHorizontal: 20,
      paddingTop: 22,
      paddingBottom: 18,
    },
    panelCount: {
      color: theme.camera.text,
      fontSize: 44,
      fontWeight: fontWeight.semibold,
      letterSpacing: -1.3,
    },
    panelOf: {
      color: theme.camera.subtext,
      fontSize: fontSize.lg,
      letterSpacing: 0,
    },
    panelSub: {
      color: theme.camera.subtext,
      fontSize: fontSize.sm,
      lineHeight: 21,
      marginTop: 6,
    },
    panelAction: {
      marginTop: 20,
    },
    saving: {
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
    },
  });
