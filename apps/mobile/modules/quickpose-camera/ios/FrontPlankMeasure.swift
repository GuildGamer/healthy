import Foundation

/// Spec: apps/mobile/src/lib/pose/front-plank-measure.ts
/// Front-facing plank: shoulders and hips visible, not a stand, body still.
/// A missing landmark map returns nil so the hold clock fails closed.
final class FrontPlankMeasure {
  static let stillMax = 0.035
  static let holdMeasure = 0.92
  static let movingMeasure = 0.2

  private var lastShoulderX: Double?
  private var lastShoulderY: Double?
  private var lastHipX: Double?
  private var lastHipY: Double?

  func reset() {
    lastShoulderX = nil
    lastShoulderY = nil
    lastHipX = nil
    lastHipY = nil
  }

  /// 0–1 hold measure. Nil when the floor joints are missing.
  func tick(frame: PoseStance.Frame?) -> Double? {
    guard let frame else {
      reset()
      return nil
    }

    let framing = FrontFloorFraming.reading(frame)
    let shoulder = FrontFloorFraming.shoulderMid(frame)
    let hip = FrontFloorFraming.hipMid(frame)
    if !framing.bodyInFrame || shoulder == nil || hip == nil {
      reset()
      return framing.tooClose ? 0 : nil
    }

    if FrontFloorFraming.looksLikeStandingUp(frame)
      || FrontFloorFraming.looksLikeKneelingUpright(frame)
    {
      reset()
      return 0
    }

    let shoulderPoint = shoulder!
    let hipPoint = hip!
    let shoulderShift = midpointShift(
      lastX: lastShoulderX,
      lastY: lastShoulderY,
      nextX: shoulderPoint.x,
      nextY: shoulderPoint.y
    )
    let hipShift = midpointShift(
      lastX: lastHipX,
      lastY: lastHipY,
      nextX: hipPoint.x,
      nextY: hipPoint.y
    )
    lastShoulderX = shoulderPoint.x
    lastShoulderY = shoulderPoint.y
    lastHipX = hipPoint.x
    lastHipY = hipPoint.y

    if shoulderShift == nil || hipShift == nil {
      return Self.holdMeasure
    }

    let still = shoulderShift! <= Self.stillMax && hipShift! <= Self.stillMax
    return still ? Self.holdMeasure : Self.movingMeasure
  }

  private func midpointShift(
    lastX: Double?,
    lastY: Double?,
    nextX: Double,
    nextY: Double
  ) -> Double? {
    guard let lastX, let lastY else { return nil }
    return hypot(nextX - lastX, nextY - lastY)
  }
}
