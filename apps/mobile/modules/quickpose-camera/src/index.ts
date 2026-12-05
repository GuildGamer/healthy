import { requireNativeViewManager, requireOptionalNativeModule } from 'expo-modules-core';
import type { ComponentType } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** One joint from the native landmark bridge (normalized 0–1 image space). */
export type QuickPoseLandmarkPoint = {
  x: number;
  y: number;
  /** Visibility / confidence when the SDK provides it; JS defaults to 1. */
  score?: number;
};

export type QuickPoseLandmarks = Partial<
  Record<
    | 'nose'
    | 'leftShoulder'
    | 'rightShoulder'
    | 'leftElbow'
    | 'rightElbow'
    | 'leftWrist'
    | 'rightWrist'
    | 'leftHip'
    | 'rightHip'
    | 'leftKnee'
    | 'rightKnee'
    | 'leftAnkle'
    | 'rightAnkle',
    QuickPoseLandmarkPoint
  >
>;

/** Compact push-up gate lab debug from native. */
export type NativePoseGateDebug = {
  returnLatched: boolean;
  confirmFrames: number;
  riseFraction: number | null;
  decision: string;
};

/** Runtime knobs for the push-up return gate (preview lab). */
export type PushupGateConfigProp = {
  returnFraction: number;
  returnConfirmFrames: number;
  minRepIntervalMs: number;
  enterThreshold: number;
  exitThreshold: number;
};

/** Native-owned count snapshot (enriched onUpdate). */
export type NativePoseCountUpdate = {
  count: number;
  phase: 'up' | 'down';
  bodyInFrame: boolean;
  tooClose: boolean;
  /** Form / framing / stance coach; empty string from native means null. */
  coachPrompt: string | null;
  /** Fitness measure for HUD/debug; negative means missing. */
  measure: number | null;
  results: Record<string, number>;
  feedbacks: Record<string, string>;
  landmarks?: QuickPoseLandmarks;
  landmarksAvailable?: boolean;
  gateDebug?: NativePoseGateDebug | null;
};

export type QuickPoseCameraUpdateEvent = {
  nativeEvent: {
    results: Record<string, number>;
    feedbacks: Record<string, string>;
    /** Compact body joints; omitted joints are absent. */
    landmarks?: QuickPoseLandmarks;
    /** True when the SDK handed landmarks for this frame (may still be empty). */
    landmarksAvailable?: boolean;
    /** Native rep or whole-second hold count. */
    count?: number;
    phase?: 'up' | 'down';
    bodyInFrame?: boolean;
    tooClose?: boolean;
    coachPrompt?: string | null;
    measure?: number;
    gateDebug?: {
      returnLatched?: boolean;
      confirmFrames?: number;
      riseFraction?: number;
      decision?: string;
    };
  };
};

export type ProofRecordedEvent = {
  nativeEvent: {
    fileUri: string;
    sha256: string;
    byteSize: number;
    durationSeconds: number;
    posterUri?: string;
    /** Last ≤15s cut for Stories / Status when the full clip is longer. */
    socialFileUri?: string;
  };
};

export type ProofRecordingErrorEvent = {
  nativeEvent: {
    message: string;
  };
};

export type ProofRecordingConfig = {
  code: string;
  label: string;
  /** Frames past this are dropped so the clip stays within what the API accepts. */
  maxDurationSeconds: number;
  /** Average video bitrate in bits per second. */
  bitRate: number;
  /** Target frames per second for the written clip. */
  frameRate: number;
  /** Encoded frame width in pixels (even). */
  width: number;
  /** Encoded frame height in pixels (even). */
  height: number;
};

export type QuickPoseCameraViewProps = {
  sdkKey: string;
  features: string[];
  featureStyles?: Record<string, Record<string, unknown>>;
  useFrontCamera?: boolean;
  /** MatchMetric pose value — native threshold/hold/stance. */
  metric?: string;
  /** Increment to reset the native counter. */
  resetCountToken?: number;
  /** Gate lab knobs — applied on change only, not per frame. */
  pushupGateConfig?: PushupGateConfigProp | null;
  /** Include gateDebug on onUpdate (preview lab). */
  gateDebugEnabled?: boolean;
  style?: StyleProp<ViewStyle>;
  onUpdate?: (event: QuickPoseCameraUpdateEvent) => void;
  /** When set, the native view records a muted proof clip (H.264 on iOS and Android). */
  proofRecording?: ProofRecordingConfig | null;
  /** Optional overlay override (freeze/review). Live count is native-owned. */
  proofCount?: number;
  /** Increment to finish the in-flight recording (emits onProofRecorded). */
  finishProofToken?: number;
  /** Wall-clock ms of the last rep plus a short tail. Trim standing-up off the end. */
  finishProofEndAtMs?: number;
  onProofRecorded?: (event: ProofRecordedEvent) => void;
  onProofRecordingError?: (event: ProofRecordingErrorEvent) => void;
};

export const QuickPoseCameraView: ComponentType<QuickPoseCameraViewProps> =
  requireNativeViewManager('QuickPoseCamera');

const nativeModule = requireOptionalNativeModule<{ proofClipsDirectoryUri?: string }>(
  'QuickPoseCamera',
);

/** This install's folder for finished proof clips, or null where the native side does not record. */
export function proofClipsDirectoryUri(): string | null {
  return nativeModule?.proofClipsDirectoryUri || null;
}

/**
 * True when this binary ships the real QuickPose camera (exports
 * `proofClipsDirectoryUri`). Stale Android stubs expose the view manager but
 * no constants — mounting them with current JS props can crash the app.
 */
export function isPoseCameraAvailable(): boolean {
  return proofClipsDirectoryUri() !== null;
}

/** Whether this platform's camera view writes proof clips (iOS and Android; not web). */
export function canRecordProofClips(): boolean {
  return isPoseCameraAvailable();
}

function gateDebugFromEvent(
  raw: QuickPoseCameraUpdateEvent['nativeEvent']['gateDebug'],
): NativePoseGateDebug | null {
  if (raw == null || typeof raw !== 'object') {
    return null;
  }
  const rise = raw.riseFraction;
  return {
    returnLatched: raw.returnLatched === true,
    confirmFrames:
      typeof raw.confirmFrames === 'number' && Number.isFinite(raw.confirmFrames)
        ? raw.confirmFrames
        : 0,
    riseFraction: typeof rise === 'number' && Number.isFinite(rise) ? rise : null,
    decision: typeof raw.decision === 'string' && raw.decision.length > 0 ? raw.decision : 'idle',
  };
}

/** Map a native onUpdate event into the thin JS counter shape. */
export function nativePoseCountFromEvent(
  event: QuickPoseCameraUpdateEvent['nativeEvent'],
): NativePoseCountUpdate {
  const coach = event.coachPrompt;
  const measure = event.measure;
  return {
    count: typeof event.count === 'number' && Number.isFinite(event.count) ? event.count : 0,
    phase: event.phase === 'down' ? 'down' : 'up',
    bodyInFrame: event.bodyInFrame === true,
    tooClose: event.tooClose === true,
    coachPrompt: typeof coach === 'string' && coach.length > 0 ? coach : null,
    measure:
      typeof measure === 'number' && Number.isFinite(measure) && measure >= 0 ? measure : null,
    results: event.results ?? {},
    feedbacks: event.feedbacks ?? {},
    landmarks: event.landmarks,
    landmarksAvailable: event.landmarksAvailable === true,
    gateDebug: gateDebugFromEvent(event.gateDebug),
  };
}
