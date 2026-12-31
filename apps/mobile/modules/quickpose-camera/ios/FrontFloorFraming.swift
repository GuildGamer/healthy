import Foundation

/// Spec: apps/mobile/src/lib/pose/front-floor-framing.ts
/// Floor work facing the phone is foreshortened. Face, shoulders, and hips
/// are enough — ankles often sit at the edge of a small room.
enum FrontFloorFraming {
  static let minScore = 0.2
  static let maxShoulderWidth = 0.44

  struct Reading {
    let bodyInFrame: Bool
    let tooClose: Bool
  }

  static func reading(_ frame: PoseStance.Frame?) -> Reading {
    guard let frame else {
      return Reading(bodyInFrame: false, tooClose: false)
    }

    let shoulders = shoulderMid(frame)
    let hips = hipMid(frame)
    let faceOrShoulders = faceVisible(frame) || shoulders != nil
    let width = shoulderWidth(frame)
    let tooClose = width != nil && width! > maxShoulderWidth

    return Reading(
      bodyInFrame: faceOrShoulders && hips != nil && shoulders != nil && !tooClose,
      tooClose: tooClose
    )
  }

  static func hipMid(_ frame: PoseStance.Frame) -> PoseStance.Point? {
    average(frame["leftHip"], frame["rightHip"])
  }

  static func shoulderMid(_ frame: PoseStance.Frame) -> PoseStance.Point? {
    average(frame["leftShoulder"], frame["rightShoulder"])
  }

  static func looksLikeStandingUp(_ frame: PoseStance.Frame) -> Bool {
    guard let shoulder = shoulderMid(frame), let hip = hipMid(frame) else { return false }
    return hip.y - shoulder.y >= 0.5
  }

  static func looksLikeKneelingUpright(_ frame: PoseStance.Frame) -> Bool {
    guard let shoulder = shoulderMid(frame), let hip = hipMid(frame) else { return false }
    if hip.y - shoulder.y < 0.28 { return false }
    guard let leftKnee = usable(frame["leftKnee"]),
          let rightKnee = usable(frame["rightKnee"])
    else { return false }
    return abs(leftKnee.y - hip.y) <= 0.14 && abs(rightKnee.y - hip.y) <= 0.14
  }

  private static func faceVisible(_ frame: PoseStance.Frame) -> Bool {
    usable(frame["nose"]) != nil
  }

  private static func shoulderWidth(_ frame: PoseStance.Frame) -> Double? {
    guard let left = usable(frame["leftShoulder"]),
          let right = usable(frame["rightShoulder"])
    else { return nil }
    return hypot(right.x - left.x, right.y - left.y)
  }

  private static func usable(_ point: PoseStance.Point?) -> PoseStance.Point? {
    guard let point, point.score >= minScore else { return nil }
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
}
