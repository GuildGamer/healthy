import type { MatchMetric } from '@product/contract/match-board';
import {
  nativePoseCountFromEvent,
  QuickPoseCameraView,
  type NativePoseCountUpdate,
  type ProofRecordedEvent,
  type ProofRecordingConfig,
  type ProofRecordingErrorEvent,
  type PushupGateConfigProp,
} from 'quickpose-camera';
import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import {
  QUICKPOSE_INSIDE_FEATURE,
  QUICKPOSE_OVERLAY_FEATURE,
  quickPoseFeaturesFor,
} from '@/lib/pose/quickpose-exercise';
import { useTheme } from '@/theme';

export type { NativePoseCountUpdate };

type QuickPoseExerciseCameraProps = {
  sdkKey: string;
  metric: MatchMetric;
  /** Bump to reset native count (non-preserve session start). */
  resetCountToken?: number;
  /** Preview gate lab knobs — omit in production. */
  pushupGateConfig?: PushupGateConfigProp | null;
  gateDebugEnabled?: boolean;
  onUpdate: (update: NativePoseCountUpdate) => void;
  proofRecording?: ProofRecordingConfig | null;
  /** Optional freeze/review overlay override; live count is native-owned. */
  proofCount?: number;
  finishProofToken?: number;
  finishProofEndAtMs?: number;
  onProofRecorded?: (event: ProofRecordedEvent['nativeEvent']) => void;
  onProofRecordingError?: (message: string) => void;
};

/**
 * Mounts the QuickPose native camera for a pose metric. Do not import this
 * module except from a pose session — QuickPose bills monthly active devices
 * when the native SDK runs.
 */
export function QuickPoseExerciseCamera({
  sdkKey,
  metric,
  resetCountToken = 0,
  pushupGateConfig = null,
  gateDebugEnabled = false,
  onUpdate,
  proofRecording = null,
  proofCount = 0,
  finishProofToken = 0,
  finishProofEndAtMs = 0,
  onProofRecorded,
  onProofRecordingError,
}: QuickPoseExerciseCameraProps) {
  const { colors } = useTheme();
  const features = useMemo(() => [...quickPoseFeaturesFor(metric)], [metric]);
  const featureStyles = useMemo(
    () => ({
      [QUICKPOSE_OVERLAY_FEATURE]: {
        color: colors.accent,
        relativeLineWidth: 1.2,
      },
      [QUICKPOSE_INSIDE_FEATURE]: {
        edgeInsets: { top: 0.1, left: 0.1, bottom: 0.1, right: 0.1 },
        relativeLineWidth: 2,
        cornerRadius: 16,
        color: colors.danger,
        conditionalColors: [{ min: 0.95, color: colors.accent }],
      },
    }),
    [colors],
  );

  return (
    <QuickPoseCameraView
      features={features}
      featureStyles={featureStyles}
      gateDebugEnabled={gateDebugEnabled}
      metric={metric}
      onProofRecorded={(event: ProofRecordedEvent) => {
        onProofRecorded?.(event.nativeEvent);
      }}
      onProofRecordingError={(event: ProofRecordingErrorEvent) => {
        onProofRecordingError?.(event.nativeEvent.message);
      }}
      onUpdate={(event) => {
        onUpdate(nativePoseCountFromEvent(event.nativeEvent));
      }}
      finishProofEndAtMs={finishProofEndAtMs}
      finishProofToken={finishProofToken}
      proofCount={proofCount}
      proofRecording={proofRecording}
      pushupGateConfig={pushupGateConfig}
      resetCountToken={resetCountToken}
      sdkKey={sdkKey}
      style={styles.camera}
      useFrontCamera
    />
  );
}

const styles = StyleSheet.create({
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
});
