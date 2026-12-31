import type { PoseFrame, PosePoint } from './landmarks';
import { poseStance, resolveCountingStance } from './pose-stance';
import { syntheticFrontSitUpFrame } from './synthetic-front-situp';
import {
  hasPushupFraming,
  looksLikeKneelingUpright,
  MAX_SHOULDER_WIDTH,
  MIN_BODY_EXTENT,
} from './pushup-form';
import { syntheticFrontPushupFrame } from './synthetic-front-pushup';

function point(x: number, y: number, score = 0.95): PosePoint {
  return { x, y, score };
}

function kneelingWaveFrame(timestampMs = 0): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.22),
      leftShoulder: point(0.4, 0.32),
      rightShoulder: point(0.6, 0.32),
      leftElbow: point(0.35, 0.28),
      rightElbow: point(0.65, 0.28),
      leftWrist: point(0.3, 0.2),
      rightWrist: point(0.7, 0.2),
      leftHip: point(0.42, 0.62),
      rightHip: point(0.58, 0.62),
      leftKnee: point(0.42, 0.68),
      rightKnee: point(0.58, 0.68),
      leftAnkle: point(0.4, 0.9),
      rightAnkle: point(0.6, 0.9),
    },
  };
}

function standingFrame(timestampMs = 0): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.12),
      leftShoulder: point(0.4, 0.22),
      rightShoulder: point(0.6, 0.22),
      leftElbow: point(0.35, 0.35),
      rightElbow: point(0.65, 0.35),
      leftWrist: point(0.32, 0.48),
      rightWrist: point(0.68, 0.48),
      leftHip: point(0.44, 0.78),
      rightHip: point(0.56, 0.78),
      leftKnee: point(0.44, 0.88),
      rightKnee: point(0.56, 0.88),
      leftAnkle: point(0.44, 0.96),
      rightAnkle: point(0.56, 0.96),
    },
  };
}

function sitUpFrame(timestampMs = 0): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.55),
      leftShoulder: point(0.4, 0.58),
      rightShoulder: point(0.6, 0.58),
      leftElbow: point(0.35, 0.62),
      rightElbow: point(0.65, 0.62),
      leftWrist: point(0.32, 0.66),
      rightWrist: point(0.68, 0.66),
      leftHip: point(0.42, 0.72),
      rightHip: point(0.58, 0.72),
      leftKnee: point(0.4, 0.55),
      rightKnee: point(0.6, 0.55),
      leftAnkle: point(0.38, 0.4),
      rightAnkle: point(0.62, 0.4),
    },
  };
}

function squatFrame(timestampMs = 0): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.18),
      leftShoulder: point(0.4, 0.28),
      rightShoulder: point(0.6, 0.28),
      leftElbow: point(0.32, 0.4),
      rightElbow: point(0.68, 0.4),
      leftWrist: point(0.3, 0.5),
      rightWrist: point(0.7, 0.5),
      leftHip: point(0.42, 0.58),
      rightHip: point(0.58, 0.58),
      leftKnee: point(0.4, 0.75),
      rightKnee: point(0.6, 0.75),
      leftAnkle: point(0.4, 0.94),
      rightAnkle: point(0.6, 0.94),
    },
  };
}

/**
 * Deep squat bottom: hips rise toward the shoulders so torso span falls
 * below UPRIGHT_TORSO_MIN (0.22). The old looksLikeSquatStand gate rejected
 * this exact frame and blocked enter when QuickPose measure was high.
 */
function deepSquatBottomFrame(timestampMs = 0): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.28),
      leftShoulder: point(0.4, 0.36),
      rightShoulder: point(0.6, 0.36),
      leftElbow: point(0.3, 0.42),
      rightElbow: point(0.7, 0.42),
      leftWrist: point(0.28, 0.48),
      rightWrist: point(0.72, 0.48),
      leftHip: point(0.42, 0.5),
      rightHip: point(0.58, 0.5),
      leftKnee: point(0.38, 0.72),
      rightKnee: point(0.62, 0.72),
      leftAnkle: point(0.4, 0.94),
      rightAnkle: point(0.6, 0.94),
    },
  };
}

function lungeFrame(timestampMs = 0): PoseFrame {
  const frame = squatFrame(timestampMs);
  frame.points.leftKnee = point(0.4, 0.7);
  frame.points.rightKnee = point(0.6, 0.85);
  return frame;
}

function jackFrame(timestampMs = 0): PoseFrame {
  return standingFrame(timestampMs);
}

/**
 * Front plank with a longer 2D torso and wrists near the shoulders — the
 * MediaPipe shape that used to trip both kneeling (wristsHigh) and standing
 * (torsoSpan ≥ 0.3 + high wrists) on TestFlight.
 */
function frontPlankHighWristsFrame(timestampMs = 0): PoseFrame {
  return {
    timestampMs,
    points: {
      nose: point(0.5, 0.18),
      leftShoulder: point(0.4, 0.28),
      rightShoulder: point(0.6, 0.28),
      leftElbow: point(0.36, 0.26),
      rightElbow: point(0.64, 0.26),
      leftWrist: point(0.34, 0.24),
      rightWrist: point(0.66, 0.24),
      leftHip: point(0.42, 0.6),
      rightHip: point(0.58, 0.6),
      leftKnee: point(0.42, 0.78),
      rightKnee: point(0.58, 0.78),
      leftAnkle: point(0.42, 0.92),
      rightAnkle: point(0.58, 0.92),
    },
  };
}

describe('looksLikeKneelingUpright', () => {
  it('flags kneeling when knees sit near the hips', () => {
    expect(looksLikeKneelingUpright(kneelingWaveFrame(), 0.2)).toBe(true);
  });

  it('does not flag a front-camera push-up plank', () => {
    expect(looksLikeKneelingUpright(syntheticFrontPushupFrame(0, 0.5), 0.2)).toBe(false);
  });

  it('does not flag a front plank whose wrists sit high in the frame', () => {
    expect(looksLikeKneelingUpright(frontPlankHighWristsFrame(), 0.2)).toBe(false);
  });
});

describe('poseStance', () => {
  it('fails closed without a frame', () => {
    expect(poseStance('pushups', null)).toEqual({ ok: false, reason: 'no_pose' });
  });

  it('accepts a front-camera push-up plank', () => {
    expect(poseStance('pushups', syntheticFrontPushupFrame(0, 0.4))).toEqual({ ok: true });
    expect(poseStance('plank', syntheticFrontPushupFrame(0, 0))).toEqual({ ok: true });
  });

  it('accepts a front plank with high wrists (TestFlight MediaPipe shape)', () => {
    const frame = frontPlankHighWristsFrame();
    expect(poseStance('pushups', frame)).toEqual({ ok: true });
    expect(poseStance('plank', frame)).toEqual({ ok: true });
  });

  it('still counts push-ups when framing would fail (TestFlight mid-rep / close framing)', () => {
    // Face-forward close-up: shoulders span past MAX_SHOULDER_WIDTH and body
    // extent is short — hasPushupFraming rejects, but the old gate then showed
    // "Get into position" and blocked QuickPose reps entirely.
    const wideShoulders: PoseFrame = {
      timestampMs: 0,
      points: {
        nose: point(0.5, 0.2),
        leftShoulder: point(0.2, 0.35),
        rightShoulder: point(0.8, 0.35),
        leftElbow: point(0.15, 0.4),
        rightElbow: point(0.85, 0.4),
        leftWrist: point(0.12, 0.45),
        rightWrist: point(0.88, 0.45),
        leftHip: point(0.35, 0.48),
        rightHip: point(0.65, 0.48),
        leftKnee: point(0.35, 0.55),
        rightKnee: point(0.65, 0.55),
        leftAnkle: point(0.35, 0.62),
        rightAnkle: point(0.65, 0.62),
      },
    };
    const shoulderWidth = Math.hypot(0.8 - 0.2, 0);
    expect(shoulderWidth).toBeGreaterThan(MAX_SHOULDER_WIDTH);
    expect(hasPushupFraming(wideShoulders, 0.2)).toBe(false);
    expect(poseStance('pushups', wideShoulders)).toEqual({ ok: true });
    expect(poseStance('plank', wideShoulders)).toEqual({ ok: true });

    const shortExtent: PoseFrame = {
      timestampMs: 0,
      points: {
        nose: point(0.5, 0.4),
        leftShoulder: point(0.42, 0.45),
        rightShoulder: point(0.58, 0.45),
        leftElbow: point(0.4, 0.48),
        rightElbow: point(0.6, 0.48),
        leftWrist: point(0.38, 0.5),
        rightWrist: point(0.62, 0.5),
        leftHip: point(0.44, 0.52),
        rightHip: point(0.56, 0.52),
        leftKnee: point(0.44, 0.56),
        rightKnee: point(0.56, 0.56),
        leftAnkle: point(0.44, 0.58),
        rightAnkle: point(0.58, 0.58),
      },
    };
    expect(hasPushupFraming(shortExtent, 0.2)).toBe(false);
    // Guard the fixture still represents "too short" framing.
    const ys = [0.4, 0.45, 0.48, 0.5, 0.52, 0.56, 0.58];
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(MIN_BODY_EXTENT);
    expect(poseStance('pushups', shortExtent)).toEqual({ ok: true });
  });

  it('rejects kneeling + waving for push-ups and plank', () => {
    const frame = kneelingWaveFrame();
    expect(poseStance('pushups', frame).ok).toBe(false);
    expect(poseStance('plank', frame).ok).toBe(false);
  });

  it('rejects standing for push-ups', () => {
    expect(poseStance('pushups', standingFrame()).ok).toBe(false);
  });

  it('accepts a seated sit-up top whose tall torso used to fail SUPINE_TORSO_MAX', () => {
    const frame = syntheticFrontSitUpFrame(0, 1);
    frame.points.leftShoulder = point(0.4, 0.28);
    frame.points.rightShoulder = point(0.6, 0.28);
    frame.points.leftHip = point(0.42, 0.68);
    frame.points.rightHip = point(0.58, 0.68);
    const torsoSpan = 0.68 - 0.28;
    expect(torsoSpan).toBeGreaterThan(0.32);
    expect(torsoSpan).toBeLessThan(0.5);
    expect(poseStance('sit_ups', frame)).toEqual({ ok: true });
  });

  it('rejects standing as a sit-up', () => {
    expect(poseStance('sit_ups', standingFrame()).ok).toBe(false);
  });

  it('accepts sit-up, squat, jack, lunge, and burpee phases', () => {
    expect(poseStance('sit_ups', sitUpFrame())).toEqual({ ok: true });
    expect(poseStance('squats', squatFrame())).toEqual({ ok: true });
    expect(poseStance('jumping_jacks', jackFrame())).toEqual({ ok: true });
    expect(poseStance('lunges', lungeFrame())).toEqual({ ok: true });
    expect(poseStance('burpees', squatFrame())).toEqual({ ok: true });
    expect(poseStance('burpees', syntheticFrontPushupFrame(0, 0.5))).toEqual({ ok: true });
  });

  it('accepts a deep squat bottom whose short torso used to fail looksLikeSquatStand', () => {
    const frame = deepSquatBottomFrame();
    const torsoSpan =
      ((frame.points.leftHip!.y + frame.points.rightHip!.y) / 2) -
      ((frame.points.leftShoulder!.y + frame.points.rightShoulder!.y) / 2);
    expect(torsoSpan).toBeLessThan(0.22);
    expect(poseStance('squats', frame)).toEqual({ ok: true });
  });

  it('still rejects kneeling without ankles as a squat', () => {
    const frame = kneelingWaveFrame();
    delete frame.points.leftAnkle;
    delete frame.points.rightAnkle;
    expect(poseStance('squats', frame)).toEqual({ ok: false, reason: 'seated' });
  });

  it('rejects kneeling wave as a burpee', () => {
    expect(poseStance('burpees', kneelingWaveFrame()).ok).toBe(false);
  });

  it('accepts mountain climbers in a plank base', () => {
    const frame = syntheticFrontPushupFrame(0, 0.3);
    frame.points.leftKnee = point(0.44, 0.55);
    frame.points.rightKnee = point(0.56, 0.7);
    expect(poseStance('mountain_climbers', frame)).toEqual({ ok: true });
  });
});

describe('resolveCountingStance', () => {
  it('fails open when landmarks are unavailable so reps still count', () => {
    expect(
      resolveCountingStance({
        metric: 'pushups',
        frame: null,
        landmarksAvailable: false,
      }),
    ).toEqual({ ok: true });
    expect(
      resolveCountingStance({
        metric: 'pushups',
        frame: null,
        landmarksAvailable: undefined,
      }),
    ).toEqual({ ok: true });
  });

  it('fails open when the landmark flag is set but no usable joints arrived', () => {
    expect(
      resolveCountingStance({
        metric: 'pushups',
        frame: null,
        landmarksAvailable: true,
      }),
    ).toEqual({ ok: true });
  });

  it('accepts a typical front-camera push-up when landmarks are present', () => {
    expect(
      resolveCountingStance({
        metric: 'pushups',
        frame: syntheticFrontPushupFrame(0, 0.4),
        landmarksAvailable: true,
      }),
    ).toEqual({ ok: true });
  });

  it('fails closed for plank and sit-ups when landmarks are unavailable', () => {
    expect(
      resolveCountingStance({
        metric: 'plank',
        frame: null,
        landmarksAvailable: false,
      }),
    ).toEqual({ ok: false, reason: 'no_pose' });
    expect(
      resolveCountingStance({
        metric: 'sit_ups',
        frame: null,
        landmarksAvailable: true,
      }),
    ).toEqual({ ok: false, reason: 'no_pose' });
  });

  it('still blocks kneeling + wave when landmarks are present', () => {
    expect(
      resolveCountingStance({
        metric: 'pushups',
        frame: kneelingWaveFrame(),
        landmarksAvailable: true,
      }).ok,
    ).toBe(false);
    expect(
      resolveCountingStance({
        metric: 'plank',
        frame: kneelingWaveFrame(),
        landmarksAvailable: true,
      }).ok,
    ).toBe(false);
  });
});
