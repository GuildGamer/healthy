import Foundation

/// Native pose counting — ports JS threshold/hold/stance/framing so every
/// QuickPose success frame updates the counter without the JS bridge.
final class PoseCountEngine {
  static let insideFeature = "inside.wholeBody"
  static let insideReps = 0.95
  static let insideHold = 0.88
  static let comeAllTheWayUp = "Come all the way up."
  static let goAllTheWayDown = PushupReturnGate.goAllTheWayDown

  private static let lungesFeatures = ["fitness.lunges.left", "fitness.lunges.right"]
  private static let featureByMetric: [String: String] = [
    "pushups": "fitness.pushUps",
    "squats": "fitness.squats",
    "plank": "fitness.plank",
    "jumping_jacks": "fitness.jumpingJacks",
    "burpees": "fitness.burpees",
    "sit_ups": "fitness.sitUps",
    "mountain_climbers": "fitness.mountainClimbers",
    "lunges": "fitness.lunges.left",
  ]

  struct Snapshot {
    let count: Int
    let phase: String
    let bodyInFrame: Bool
    let tooClose: Bool
    let coachPrompt: String?
    let measure: Double?
    let countChanged: Bool
  }

  var metric: String = "pushups" {
    didSet {
      if oldValue != metric {
        rebuildCounters()
      }
    }
  }

  private var counter = ThresholdCounter.forMetric("pushups")
  private var hold = HoldTimer()
  private var plankMeasure = FrontPlankMeasure()
  private var sitUpMeasure = FrontSitUpMeasure()
  private var subjectLock = SubjectLock()
  private var returnGate = PushupReturnGate()
  private var lastOkStance = false
  private var lastTickMs: Int64 = 0
  /// Last remote knobs so rebuild/reset keeps them without a JS prop churn.
  private var lastPushupGateConfig: [String: Any]?

  func reset() {
    rebuildCounters()
    subjectLock.reset()
    lastOkStance = false
    lastTickMs = 0
  }

  /// Remote/admin: update knobs without clearing the live count.
  func applyPushupGateConfig(_ config: [String: Any]?) {
    lastPushupGateConfig = config
    guard let config else { return }
    let returnFraction = config["returnFraction"] as? Double
    let returnConfirmFrames = (config["returnConfirmFrames"] as? NSNumber)?.intValue
    let enterThreshold = config["enterThreshold"] as? Double
    let exitThreshold = config["exitThreshold"] as? Double
    let minRepIntervalMs = (config["minRepIntervalMs"] as? NSNumber)?.int64Value
    returnGate.applyConfig(
      returnFraction: returnFraction,
      returnConfirmFrames: returnConfirmFrames,
      enterThreshold: enterThreshold,
      exitThreshold: exitThreshold
    )
    if metric == "pushups" {
      counter.applyThresholds(
        enterThreshold: enterThreshold,
        exitThreshold: exitThreshold,
        minIntervalMs: minRepIntervalMs
      )
    }
  }

  func liveCount() -> Int {
    metric == "plank" ? hold.seconds : counter.count
  }

  func process(
    results: [String: Double],
    feedbacks: [String: String],
    frame: PoseStance.Frame?,
    landmarksAvailable: Bool,
    nowMs: Int64
  ) -> Snapshot {
    let holdMode = metric == "plank"
    let sitUpMode = metric == "sit_ups"
    let floorWork = holdMode || sitUpMode
    let sdkInsideMeasure = finite(results[Self.insideFeature])
    let formFeedback = floorWork ? nil : exerciseFormFeedback(feedbacks)
    // Floor work ignores inside.wholeBody coaching — face and hips are enough.
    let framingFeedback =
      floorWork ? nil : feedbacks[Self.insideFeature].flatMap { $0.isEmpty ? nil : $0 }
    let framing: Framing
    let measure: Double?
    let insideMeasure: Double?
    if holdMode {
      let floor = FrontFloorFraming.reading(frame)
      framing = Framing(tooClose: floor.tooClose, bodyInFrame: floor.bodyInFrame)
      measure = plankMeasure.tick(frame: frame)
      insideMeasure = floor.bodyInFrame ? 1 : 0
    } else if sitUpMode {
      let floor = FrontFloorFraming.reading(frame)
      framing = Framing(tooClose: floor.tooClose, bodyInFrame: floor.bodyInFrame)
      measure = sitUpMeasure.tick(frame: frame)
      insideMeasure = floor.bodyInFrame ? 1 : 0
    } else {
      framing = Self.framing(insideMeasure: sdkInsideMeasure, holdMode: false)
      measure = exerciseMeasure(results)
      insideMeasure = sdkInsideMeasure
    }
    let stanceOk = PoseStance.resolve(
      metric: metric,
      frame: frame,
      landmarksAvailable: landmarksAvailable
    )
    if stanceOk {
      lastOkStance = true
    }
    let stanceFeedback: String? =
      (landmarksAvailable && frame != nil && !stanceOk) ? PoseStance.stanceCoach : nil

    if holdMode {
      let deltaSeconds: Double =
        lastTickMs > 0 ? min(0.25, Double(nowMs - lastTickMs) / 1000.0) : 0
      lastTickMs = nowMs
      let countChanged = hold.tick(
        measure: measure,
        bodyInFrame: framing.bodyInFrame,
        stanceOk: stanceOk,
        deltaSeconds: deltaSeconds
      )
      let coach = stanceFeedback
      return Snapshot(
        count: hold.seconds,
        phase: hold.isHolding ? "down" : "up",
        bodyInFrame: framing.bodyInFrame,
        tooClose: framing.tooClose,
        coachPrompt: coach,
        measure: measure,
        countChanged: countChanged
      )
    }

    let finishingRep = counter.isEntered
    let previousCount = counter.count
    let lock = subjectLock.tick(frame: frame, finishingRep: finishingRep, nowMs: nowMs)
    let lockFeedback: String? =
      (landmarksAvailable && frame != nil && stanceOk && !lock.isLocked)
      ? SubjectLock.coachPrompt : nil
    var showGoAllTheWayDown = false
    if let measure {
      let mayFeed =
        lock.mayFeedCounter
        && Self.shouldCountPoseRep(
          measure: measure,
          insideMeasure: insideMeasure,
          finishingRep: finishingRep,
          stanceOk: stanceOk,
          finishingStanceOk: lastOkStance
        )
      if metric == "pushups" {
        let decision = returnGate.tick(
          measure: measure,
          shoulderY: PushupReturnGate.shoulderY(from: frame),
          bodyExtent: PushupReturnGate.bodyExtent(from: frame),
          nowMs: nowMs,
          isEntered: finishingRep,
          mayDecide: mayFeed,
          topEligible: stanceOk && lock.isLocked,
          elbowAngleDegrees: PushupReturnGate.elbowAngleDegrees(from: frame)
        )
        showGoAllTheWayDown = decision.showGoAllTheWayDown
        if mayFeed {
          if decision.abandon {
            counter.abandon()
          } else if let feed = decision.feedMeasure {
            counter.tick(value: feed, nowMs: nowMs)
          }
        }
      } else if mayFeed {
        counter.tick(value: measure, nowMs: nowMs)
      }
    }

    // Framing first, then lock-out / shallow-top coaches, then form/stance/lock.
    let coach: String?
    if let framingFeedback {
      coach = framingFeedback
    } else if counter.isEntered {
      coach = Self.comeAllTheWayUp
    } else if showGoAllTheWayDown {
      coach = Self.goAllTheWayDown
    } else {
      coach = formFeedback ?? stanceFeedback ?? lockFeedback
    }

    return Snapshot(
      count: counter.count,
      phase: counter.isEntered ? "down" : "up",
      bodyInFrame: framing.bodyInFrame,
      tooClose: framing.tooClose,
      coachPrompt: coach,
      measure: measure,
      countChanged: counter.count != previousCount
    )
  }

  private func rebuildCounters() {
    counter = ThresholdCounter.forMetric(metric)
    hold = HoldTimer()
    plankMeasure.reset()
    sitUpMeasure.reset()
    subjectLock.reset()
    returnGate.reset()
    if let lastPushupGateConfig {
      applyPushupGateConfig(lastPushupGateConfig)
    }
  }

  private func exerciseMeasure(_ results: [String: Double]) -> Double? {
    if metric == "lunges" {
      let sides = Self.lungesFeatures.compactMap { finite(results[$0]) }
      return sides.max()
    }
    guard let key = Self.featureByMetric[metric] else { return nil }
    return finite(results[key])
  }

  private func exerciseFormFeedback(_ feedbacks: [String: String]) -> String? {
    if metric == "lunges" {
      for key in Self.lungesFeatures {
        if let prompt = feedbacks[key], !prompt.isEmpty {
          return prompt
        }
      }
      return nil
    }
    guard let key = Self.featureByMetric[metric],
          let prompt = feedbacks[key],
          !prompt.isEmpty
    else { return nil }
    return prompt
  }

  private struct Framing {
    let tooClose: Bool
    let bodyInFrame: Bool
  }

  private static func framing(insideMeasure: Double?, holdMode: Bool) -> Framing {
    guard let insideMeasure else {
      return Framing(tooClose: false, bodyInFrame: false)
    }
    let threshold = holdMode ? insideHold : insideReps
    let wellFramed = insideMeasure >= threshold
    return Framing(tooClose: !wellFramed, bodyInFrame: wellFramed)
  }

  private static func shouldCountPoseRep(
    measure: Double,
    insideMeasure: Double?,
    finishingRep: Bool,
    stanceOk: Bool,
    finishingStanceOk: Bool
  ) -> Bool {
    if finishingRep {
      return finishingStanceOk
    }
    if !stanceOk {
      return false
    }
    return insideMeasure != nil && insideMeasure! > 0
  }

  private func finite(_ value: Double?) -> Double? {
    guard let value, value.isFinite else { return nil }
    return value
  }
}
