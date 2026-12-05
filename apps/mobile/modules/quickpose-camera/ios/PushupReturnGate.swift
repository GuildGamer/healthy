import Foundation

/// Spec: apps/mobile/src/lib/pose/pushup-return-gate.ts
/// QuickPose's push-up score arms a rep at depth. A latched shoulder return
/// completes immediately via a synthetic exit — do not wait for the live
/// score to fall below the exit threshold. When the camera can see elbow bend
/// (side view), the arms must also return near lockout.
final class PushupReturnGate {
  static let topWindowMs: Int64 = 1500
  static let returnStallMs: Int64 = 1000
  static let shallowPromptMs: Int64 = 1000
  static let goAllTheWayDown = "Go all the way down."
  /// Spec: PUSHUP_UP_ANGLE_DEG in pushup-form.ts
  static let upAngleDeg = 155.0
  /// Spec: PUSHUP_DOWN_ANGLE_DEG in pushup-form.ts
  static let downAngleDeg = 95.0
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

  struct DebugSnapshot {
    let returnLatched: Bool
    let confirmFrames: Int
    let riseFraction: Double?
    let decision: String
  }

  private struct TopSample {
    let y: Double
    let atMs: Int64
  }

  private var topY: Double?
  private var bottomY: Double?
  private var lastShoulderY: Double?
  private var topSamples: [TopSample] = []
  private var returnConfirmFramesCount = 0
  private var returnLatched = false
  private var exitBelowSinceMs: Int64?
  private var minElbowAngleDegrees: Double?
  private var shallowUntilMs: Int64 = 0

  private var returnFraction = 0.75
  private var returnConfirmFramesNeeded = 2
  private var enterThreshold = ThresholdCounter.pushupEnter
  private var exitThreshold = ThresholdCounter.pushupExit
  private var lastDebug = DebugSnapshot(
    returnLatched: false,
    confirmFrames: 0,
    riseFraction: nil,
    decision: "idle"
  )

  func reset() {
    topY = nil
    bottomY = nil
    lastShoulderY = nil
    topSamples = []
    returnConfirmFramesCount = 0
    returnLatched = false
    exitBelowSinceMs = nil
    minElbowAngleDegrees = nil
    shallowUntilMs = 0
    lastDebug = DebugSnapshot(
      returnLatched: false,
      confirmFrames: 0,
      riseFraction: nil,
      decision: "idle"
    )
  }

  func applyConfig(
    returnFraction: Double?,
    returnConfirmFrames: Int?,
    enterThreshold: Double?,
    exitThreshold: Double?
  ) {
    if let returnFraction { self.returnFraction = min(1, max(0.4, returnFraction)) }
    if let returnConfirmFrames { self.returnConfirmFramesNeeded = max(1, returnConfirmFrames) }
    if let enterThreshold { self.enterThreshold = min(0.95, max(0.4, enterThreshold)) }
    if let exitThreshold {
      self.exitThreshold = min(self.enterThreshold - 0.05, max(0.05, exitThreshold))
    }
  }

  func debugSnapshot() -> DebugSnapshot { lastDebug }

  func tick(
    measure: Double,
    shoulderY: Double?,
    bodyExtent: Double,
    nowMs: Int64,
    isEntered: Bool,
    mayDecide: Bool,
    topEligible: Bool,
    elbowAngleDegrees: Double?
  ) -> Decision {
    let previousShoulder = lastShoulderY
    if let shoulderY {
      lastShoulderY = shoulderY
    }
    let shoulder = shoulderY ?? lastShoulderY

    if !isEntered && measure < exitThreshold && topEligible, let shoulder {
      let sampleY: Double
      if let shoulderY, let previousShoulder {
        sampleY = max(shoulderY, previousShoulder)
      } else {
        sampleY = shoulder
      }
      recordTopSample(sampleY: sampleY, nowMs: nowMs)
    }

    if !mayDecide {
      setDebug(decision: "blocked", shoulder: shoulder)
      return Decision(
        feedMeasure: nil,
        abandon: false,
        showGoAllTheWayDown: nowMs < shallowUntilMs
      )
    }

    if !isEntered {
      if measure > enterThreshold {
        beginArmed(shoulder: shoulder)
        shallowUntilMs = 0
        setDebug(decision: "armed", shoulder: shoulder)
        return Decision(feedMeasure: measure, abandon: false, showGoAllTheWayDown: false)
      }
      setDebug(decision: "idle", shoulder: shoulder)
      return Decision(
        feedMeasure: measure,
        abandon: false,
        showGoAllTheWayDown: nowMs < shallowUntilMs
      )
    }

    expandBottom(shoulder: shoulder)
    trackElbow(elbowAngleDegrees)
    updateReturnLatch(shoulder: shoulder, elbowAngleDegrees: elbowAngleDegrees)

    if let abandon = armedGeometryAbandon(shoulder: shoulder, bodyExtent: bodyExtent, nowMs: nowMs) {
      setDebug(decision: "shallow", shoulder: shoulder)
      return abandon
    }

    if returnLatched {
      setDebug(decision: "complete", shoulder: shoulder)
      return feedLatchedExit()
    }

    if measure >= exitThreshold {
      exitBelowSinceMs = nil
      setDebug(decision: "armed", shoulder: shoulder)
      return Decision(feedMeasure: measure, abandon: false, showGoAllTheWayDown: false)
    }

    // Geometry check already abandoned when shoulder is missing.
    guard let shoulder else {
      setDebug(decision: "shallow", shoulder: nil)
      return abandonShallow(nowMs: nowMs)
    }
    return decideExit(shoulder: shoulder, nowMs: nowMs)
  }

  private func feedLatchedExit() -> Decision {
    exitBelowSinceMs = nil
    return Decision(
      feedMeasure: exitThreshold - 1e-3,
      abandon: false,
      showGoAllTheWayDown: false
    )
  }

  private func armedGeometryAbandon(
    shoulder: Double?,
    bodyExtent: Double,
    nowMs: Int64
  ) -> Decision? {
    guard let topY, let bottomY, let shoulder else {
      return abandonShallow(nowMs: nowMs)
    }
    let drop = bottomY - topY
    let minDrop = Self.minShoulderDropForBody(bodyExtent)
    if drop < minDrop {
      return abandonShallow(nowMs: nowMs)
    }
    return nil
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

  /// Best-arm elbow angle in degrees; mirrors bestElbowReading in pushup-form.ts.
  static func elbowAngleDegrees(from frame: PoseStance.Frame?) -> Double? {
    guard let frame else { return nil }
    let strict = max(0.15, landmarkMinScore)
    let relaxed = max(0.12, landmarkMinScore * 0.65)
    for scoreFloor in [strict, relaxed] {
      let left = armElbowReading(side: "left", frame: frame, scoreFloor: scoreFloor)
      let right = armElbowReading(side: "right", frame: frame, scoreFloor: scoreFloor)
      if left == nil && right == nil {
        continue
      }
      if let left, let right {
        return left.meanScore >= right.meanScore ? left.angleDegrees : right.angleDegrees
      }
      return left?.angleDegrees ?? right?.angleDegrees
    }
    return nil
  }

  private func recordTopSample(sampleY: Double, nowMs: Int64) {
    topSamples.append(TopSample(y: sampleY, atMs: nowMs))
    let cutoff = nowMs - Self.topWindowMs
    topSamples = topSamples.filter { $0.atMs >= cutoff }
  }

  private func peakTopFromWindow() -> Double? {
    guard let first = topSamples.first else { return nil }
    var peak = first.y
    for sample in topSamples where sample.y < peak {
      peak = sample.y
    }
    return peak
  }

  private func beginArmed(shoulder: Double?) {
    topY = peakTopFromWindow() ?? shoulder
    bottomY = shoulder ?? topY
    returnConfirmFramesCount = 0
    returnLatched = false
    exitBelowSinceMs = nil
    minElbowAngleDegrees = nil
  }

  private func expandBottom(shoulder: Double?) {
    guard let shoulder else { return }
    if bottomY == nil || shoulder > bottomY! {
      bottomY = shoulder
    }
  }

  private func trackElbow(_ elbowAngleDegrees: Double?) {
    guard let elbowAngleDegrees else { return }
    if minElbowAngleDegrees == nil || elbowAngleDegrees < minElbowAngleDegrees! {
      minElbowAngleDegrees = elbowAngleDegrees
    }
  }

  private func lockoutRequired() -> Bool {
    guard let minElbowAngleDegrees else { return false }
    return minElbowAngleDegrees <= Self.downAngleDeg
  }

  private func lockoutSatisfied(_ elbowAngleDegrees: Double?) -> Bool {
    if !lockoutRequired() {
      return true
    }
    guard let elbowAngleDegrees else { return false }
    return elbowAngleDegrees >= Self.upAngleDeg
  }

  private func shouldersReturned(_ shoulder: Double) -> Bool {
    guard let topY, let bottomY else { return false }
    let drop = bottomY - topY
    let rise = bottomY - shoulder
    return rise + 1e-9 >= drop * returnFraction
  }

  private func riseFraction(_ shoulder: Double?) -> Double? {
    guard let topY, let bottomY, let shoulder else { return nil }
    let drop = bottomY - topY
    if drop <= 1e-9 { return nil }
    return (bottomY - shoulder) / drop
  }

  private func updateReturnLatch(shoulder: Double?, elbowAngleDegrees: Double?) {
    if returnLatched {
      return
    }
    guard let shoulder, shouldersReturned(shoulder) else {
      returnConfirmFramesCount = 0
      return
    }
    if !lockoutSatisfied(elbowAngleDegrees) {
      return
    }
    returnConfirmFramesCount += 1
    if returnConfirmFramesCount >= returnConfirmFramesNeeded {
      returnLatched = true
      exitBelowSinceMs = nil
    }
  }

  private func decideExit(shoulder: Double, nowMs: Int64) -> Decision {
    if exitBelowSinceMs == nil {
      exitBelowSinceMs = nowMs
    }
    if nowMs - exitBelowSinceMs! >= Self.returnStallMs {
      setDebug(decision: "stall", shoulder: shoulder)
      return abandonStalled(shoulder: shoulder, nowMs: nowMs)
    }

    setDebug(decision: "waitingReturn", shoulder: shoulder)
    return Decision(feedMeasure: nil, abandon: false, showGoAllTheWayDown: false)
  }

  private func setDebug(decision: String, shoulder: Double?) {
    lastDebug = DebugSnapshot(
      returnLatched: returnLatched,
      confirmFrames: returnConfirmFramesCount,
      riseFraction: riseFraction(shoulder),
      decision: decision
    )
  }

  private func abandonShallow(nowMs: Int64) -> Decision {
    clearArmedGeometry()
    shallowUntilMs = nowMs + Self.shallowPromptMs
    return Decision(feedMeasure: nil, abandon: true, showGoAllTheWayDown: true)
  }

  private func abandonStalled(shoulder: Double?, nowMs: Int64) -> Decision {
    let seedY = bottomY ?? shoulder
    clearArmedGeometry()
    topSamples = []
    topY = nil
    if let seedY {
      recordTopSample(sampleY: seedY, nowMs: nowMs)
    }
    return Decision(feedMeasure: nil, abandon: true, showGoAllTheWayDown: false)
  }

  private func clearArmedGeometry() {
    bottomY = nil
    returnConfirmFramesCount = 0
    returnLatched = false
    exitBelowSinceMs = nil
    minElbowAngleDegrees = nil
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

  private struct ArmElbowReading {
    let angleDegrees: Double
    let meanScore: Double
  }

  private static func armElbowReading(
    side: String,
    frame: PoseStance.Frame,
    scoreFloor: Double
  ) -> ArmElbowReading? {
    guard let shoulder = usable(frame["\(side)Shoulder"], scoreFloor: scoreFloor),
          let elbow = usable(frame["\(side)Elbow"], scoreFloor: scoreFloor),
          let wrist = usable(frame["\(side)Wrist"], scoreFloor: scoreFloor)
    else { return nil }
    return ArmElbowReading(
      angleDegrees: jointAngleDegrees(proximal: shoulder, vertex: elbow, distal: wrist),
      meanScore: (shoulder.score + elbow.score + wrist.score) / 3
    )
  }

  private static func jointAngleDegrees(
    proximal: PoseStance.Point,
    vertex: PoseStance.Point,
    distal: PoseStance.Point
  ) -> Double {
    let proximalVectorX = proximal.x - vertex.x
    let proximalVectorY = proximal.y - vertex.y
    let distalVectorX = distal.x - vertex.x
    let distalVectorY = distal.y - vertex.y
    let proximalLength = hypot(proximalVectorX, proximalVectorY)
    let distalLength = hypot(distalVectorX, distalVectorY)
    if proximalLength < 1e-6 || distalLength < 1e-6 {
      return 180
    }
    let cosine =
      (proximalVectorX * distalVectorX + proximalVectorY * distalVectorY)
      / (proximalLength * distalLength)
    let clamped = min(1, max(-1, cosine))
    return acos(clamped) * 180 / .pi
  }
}
