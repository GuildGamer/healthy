import Foundation

/// Spec: apps/mobile/src/lib/pose/pushup-return-gate.ts
/// QuickPose's push-up score still arms a rep. The shoulders must travel down
/// and most of the way back to that person's own plank before the exit sample
/// is allowed to complete it.
final class PushupReturnGate {
  static let topStillEpsilon = 0.008
  static let topStillMs: Int64 = 200
  static let topBand = 0.015
  static let returnFraction = 0.75
  static let returnHoldMs: Int64 = 150
  static let shallowPromptMs: Int64 = 1000
  static let enterThreshold = ThresholdCounter.pushupEnter
  static let exitThreshold = ThresholdCounter.pushupExit
  static let goAllTheWayDown = "Go all the way down."
  private static let minDropFloor = 0.02
  private static let minDropCeiling = 0.055
  private static let minDropBodyFraction = 0.08
  private static let landmarkMinScore = 0.2
  private static let framingLandmarks = [
    "nose",
    "leftShoulder",
    "rightShoulder",
    "leftElbow",
    "rightElbow",
    "leftWrist",
    "rightWrist",
    "leftHip",
    "rightHip",
  ]

  struct Decision {
    let feedMeasure: Double?
    let abandon: Bool
    let showGoAllTheWayDown: Bool
  }

  private var topY: Double?
  private var bottomY: Double?
  private var lastShoulderY: Double?
  private var stillAnchorY: Double?
  private var stillSinceMs: Int64 = 0
  private var returnSinceMs: Int64?
  private var shallowUntilMs: Int64 = 0

  func reset() {
    topY = nil
    bottomY = nil
    lastShoulderY = nil
    stillAnchorY = nil
    stillSinceMs = 0
    returnSinceMs = nil
    shallowUntilMs = 0
  }

  func tick(
    measure: Double,
    shoulderY: Double?,
    bodyExtent: Double,
    nowMs: Int64,
    isEntered: Bool,
    mayDecide: Bool
  ) -> Decision {
    if let shoulderY {
      lastShoulderY = shoulderY
    }
    let shoulder = shoulderY ?? lastShoulderY

    if !isEntered && measure < Self.exitThreshold {
      learnTop(shoulder: shoulder, nowMs: nowMs)
    }

    if !mayDecide {
      return Decision(
        feedMeasure: nil,
        abandon: false,
        showGoAllTheWayDown: nowMs < shallowUntilMs
      )
    }

    if !isEntered {
      if measure > Self.enterThreshold {
        beginArmed(shoulder: shoulder)
        shallowUntilMs = 0
        return Decision(feedMeasure: measure, abandon: false, showGoAllTheWayDown: false)
      }
      return Decision(
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: nowMs < shallowUntilMs
      )
    }

    expandBottom(shoulder: shoulder)

    if measure >= Self.exitThreshold {
      returnSinceMs = nil
      return Decision(feedMeasure: measure, abandon: false, showGoAllTheWayDown: false)
    }

    return decideExit(measure: measure, shoulder: shoulder, bodyExtent: bodyExtent, nowMs: nowMs)
  }

  static func minShoulderDropForBody(_ bodyExtent: Double) -> Double {
    min(minDropCeiling, max(minDropFloor, bodyExtent * minDropBodyFraction))
  }

  static func shoulderY(from frame: PoseStance.Frame?) -> Double? {
    guard let frame else { return nil }
    return shoulderMid(frame)?.y
  }

  static func bodyExtent(from frame: PoseStance.Frame?) -> Double {
    guard let frame else { return 0 }
    var minY = 1.0
    var maxY = 0.0
    var count = 0
    for name in framingLandmarks {
      guard let point = usable(frame[name]) else { continue }
      minY = min(minY, point.y)
      maxY = max(maxY, point.y)
      count += 1
    }
    return count < 3 ? 0 : maxY - minY
  }

  private func learnTop(shoulder: Double?, nowMs: Int64) {
    guard let shoulder else { return }
    if stillAnchorY == nil || abs(shoulder - stillAnchorY!) > Self.topStillEpsilon {
      stillAnchorY = shoulder
      stillSinceMs = nowMs
      return
    }
    if nowMs - stillSinceMs < Self.topStillMs {
      return
    }
    tryUpdateTop(sampleY: shoulder)
  }

  private func tryUpdateTop(sampleY: Double) {
    guard let current = topY else {
      topY = sampleY
      return
    }
    if sampleY <= current {
      topY = sampleY
      return
    }
    if sampleY - current <= Self.topBand {
      topY = 0.8 * current + 0.2 * sampleY
    }
  }

  private func beginArmed(shoulder: Double?) {
    if topY == nil, let shoulder {
      topY = shoulder
    }
    bottomY = shoulder ?? topY
    returnSinceMs = nil
  }

  private func expandBottom(shoulder: Double?) {
    guard let shoulder else { return }
    if bottomY == nil || shoulder > bottomY! {
      bottomY = shoulder
    }
  }

  private func decideExit(
    measure: Double,
    shoulder: Double?,
    bodyExtent: Double,
    nowMs: Int64
  ) -> Decision {
    guard let topY, let bottomY, let shoulder else {
      return abandonShallow(nowMs: nowMs)
    }

    let drop = bottomY - topY
    let minDrop = Self.minShoulderDropForBody(bodyExtent)
    if drop < minDrop {
      return abandonShallow(nowMs: nowMs)
    }

    let rise = bottomY - shoulder
    if rise + 1e-9 < drop * Self.returnFraction {
      returnSinceMs = nil
      return Decision(feedMeasure: nil, abandon: false, showGoAllTheWayDown: false)
    }

    if returnSinceMs == nil {
      returnSinceMs = nowMs
    }
    if nowMs - returnSinceMs! < Self.returnHoldMs {
      return Decision(feedMeasure: nil, abandon: false, showGoAllTheWayDown: false)
    }

    return Decision(feedMeasure: measure, abandon: false, showGoAllTheWayDown: false)
  }

  private func abandonShallow(nowMs: Int64) -> Decision {
    bottomY = nil
    returnSinceMs = nil
    shallowUntilMs = nowMs + Self.shallowPromptMs
    return Decision(feedMeasure: nil, abandon: true, showGoAllTheWayDown: true)
  }

  private static func usable(_ point: PoseStance.Point?, scoreFloor: Double = landmarkMinScore)
    -> PoseStance.Point?
  {
    guard let point, point.score >= scoreFloor else { return nil }
    return point
  }

  private static func average(_ a: PoseStance.Point?, _ b: PoseStance.Point?) -> PoseStance.Point? {
    guard let left = usable(a) else { return usable(b) }
    guard let right = usable(b) else { return left }
    return PoseStance.Point(
      x: (left.x + right.x) / 2,
      y: (left.y + right.y) / 2,
      score: min(left.score, right.score)
    )
  }

  private static func shoulderMid(_ frame: PoseStance.Frame) -> PoseStance.Point? {
    average(frame["leftShoulder"], frame["rightShoulder"])
  }
}
