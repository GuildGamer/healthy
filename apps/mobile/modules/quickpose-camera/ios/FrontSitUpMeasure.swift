import Foundation

/// Spec: apps/mobile/src/lib/pose/front-situp-measure.ts
/// Front-facing sit-up: lying is a short torso with low shoulders; sitting
/// up raises the shoulders and lengthens the torso in frame.
final class FrontSitUpMeasure {
  static let riseSpan = 0.12
  static let spanGain = 0.12
  static let lyingSpanMax = 0.34

  private var lyingShoulderY: Double?
  private var lyingTorsoSpan: Double?

  func reset() {
    lyingShoulderY = nil
    lyingTorsoSpan = nil
  }

  /// 0 = lying, 1 = sat up. Nil when floor joints are missing.
  func tick(frame: PoseStance.Frame?) -> Double? {
    guard let frame else { return nil }

    let framing = FrontFloorFraming.reading(frame)
    let shoulder = FrontFloorFraming.shoulderMid(frame)
    let hip = FrontFloorFraming.hipMid(frame)
    if !framing.bodyInFrame || shoulder == nil || hip == nil {
      return framing.tooClose ? 0 : nil
    }

    if FrontFloorFraming.looksLikeStandingUp(frame) {
      return 0
    }

    let shoulderPoint = shoulder!
    let hipPoint = hip!
    let torsoSpan = hipPoint.y - shoulderPoint.y
    if torsoSpan <= Self.lyingSpanMax {
      rememberLying(shoulderY: shoulderPoint.y, torsoSpan: torsoSpan)
    }

    if lyingShoulderY == nil || lyingTorsoSpan == nil {
      rememberLying(shoulderY: shoulderPoint.y, torsoSpan: torsoSpan)
      return 0
    }

    let rise = (lyingShoulderY! - shoulderPoint.y) / Self.riseSpan
    let spanGain = (torsoSpan - lyingTorsoSpan!) / Self.spanGain
    return min(1, max(0, max(rise, spanGain)))
  }

  private func rememberLying(shoulderY: Double, torsoSpan: Double) {
    if lyingShoulderY == nil || shoulderY > lyingShoulderY! {
      lyingShoulderY = shoulderY
    }
    if lyingTorsoSpan == nil || torsoSpan < lyingTorsoSpan! {
      lyingTorsoSpan = torsoSpan
    }
  }
}
