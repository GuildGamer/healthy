package expo.modules.quickposecamera

import kotlin.math.acos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/**
 * Spec: apps/mobile/src/lib/pose/pushup-return-gate.ts
 * QuickPose's push-up score arms a rep at depth. A latched shoulder return
 * completes immediately via a synthetic exit — do not wait for the live
 * score to fall below the exit threshold. When the camera can see elbow bend
 * (side view), the arms must also return near lockout.
 */
internal class PushupReturnGate {
  data class Decision(
    val feedMeasure: Double?,
    val abandon: Boolean,
    val showGoAllTheWayDown: Boolean,
  )

  data class DebugSnapshot(
    val returnLatched: Boolean,
    val confirmFrames: Int,
    val riseFraction: Double?,
    val decision: String,
  )

  private data class TopSample(
    val y: Double,
    val atMs: Long,
  )

  private var topY: Double? = null
  private var bottomY: Double? = null
  private var lastShoulderY: Double? = null
  private var topSamples: MutableList<TopSample> = mutableListOf()
  private var returnConfirmFramesCount = 0
  private var returnLatched = false
  private var exitBelowSinceMs: Long? = null
  private var minElbowAngleDegrees: Double? = null
  private var shallowUntilMs: Long = 0

  private var returnFraction = 0.75
  private var returnConfirmFramesNeeded = 2
  private var enterThreshold = ThresholdCounter.PUSHUP_ENTER
  private var exitThreshold = ThresholdCounter.PUSHUP_EXIT
  private var lastDebug =
    DebugSnapshot(returnLatched = false, confirmFrames = 0, riseFraction = null, decision = "idle")

  fun reset() {
    topY = null
    bottomY = null
    lastShoulderY = null
    topSamples = mutableListOf()
    returnConfirmFramesCount = 0
    returnLatched = false
    exitBelowSinceMs = null
    minElbowAngleDegrees = null
    shallowUntilMs = 0
    lastDebug =
      DebugSnapshot(returnLatched = false, confirmFrames = 0, riseFraction = null, decision = "idle")
  }

  fun applyConfig(
    returnFraction: Double?,
    returnConfirmFrames: Int?,
    enterThreshold: Double?,
    exitThreshold: Double?,
  ) {
    if (returnFraction != null) {
      this.returnFraction = min(1.0, max(0.4, returnFraction))
    }
    if (returnConfirmFrames != null) {
      this.returnConfirmFramesNeeded = max(1, returnConfirmFrames)
    }
    if (enterThreshold != null) {
      this.enterThreshold = min(0.95, max(0.4, enterThreshold))
    }
    if (exitThreshold != null) {
      this.exitThreshold = min(this.enterThreshold - 0.05, max(0.05, exitThreshold))
    }
  }

  fun debugSnapshot(): DebugSnapshot = lastDebug

  fun tick(
    measure: Double,
    shoulderY: Double?,
    bodyExtent: Double,
    nowMs: Long,
    isEntered: Boolean,
    mayDecide: Boolean,
    topEligible: Boolean,
    elbowAngleDegrees: Double?,
  ): Decision {
    val previousShoulder = lastShoulderY
    if (shoulderY != null) {
      lastShoulderY = shoulderY
    }
    val shoulder = shoulderY ?: lastShoulderY

    if (!isEntered && measure < exitThreshold && topEligible && shoulder != null) {
      val sampleY =
        if (shoulderY != null && previousShoulder != null) {
          max(shoulderY, previousShoulder)
        } else {
          shoulder
        }
      recordTopSample(sampleY, nowMs)
    }

    if (!mayDecide) {
      setDebug("blocked", shoulder)
      return Decision(
        feedMeasure = null,
        abandon = false,
        showGoAllTheWayDown = nowMs < shallowUntilMs,
      )
    }

    if (!isEntered) {
      if (measure > enterThreshold) {
        beginArmed(shoulder)
        shallowUntilMs = 0
        setDebug("armed", shoulder)
        return Decision(feedMeasure = measure, abandon = false, showGoAllTheWayDown = false)
      }
      setDebug("idle", shoulder)
      return Decision(
        feedMeasure = measure,
        abandon = false,
        showGoAllTheWayDown = nowMs < shallowUntilMs,
      )
    }

    expandBottom(shoulder)
    trackElbow(elbowAngleDegrees)
    updateReturnLatch(shoulder, elbowAngleDegrees)

    armedGeometryAbandon(shoulder, bodyExtent, nowMs)?.let {
      setDebug("shallow", shoulder)
      return it
    }

    if (returnLatched) {
      setDebug("complete", shoulder)
      return feedLatchedExit()
    }

    if (measure >= exitThreshold) {
      exitBelowSinceMs = null
      setDebug("armed", shoulder)
      return Decision(feedMeasure = measure, abandon = false, showGoAllTheWayDown = false)
    }

    if (shoulder == null) {
      setDebug("shallow", null)
      return abandonShallow(nowMs)
    }
    return decideExit(shoulder, nowMs)
  }

  private fun feedLatchedExit(): Decision {
    exitBelowSinceMs = null
    return Decision(
      feedMeasure = exitThreshold - 1e-3,
      abandon = false,
      showGoAllTheWayDown = false,
    )
  }

  private fun armedGeometryAbandon(
    shoulder: Double?,
    bodyExtent: Double,
    nowMs: Long,
  ): Decision? {
    val top = topY
    val bottom = bottomY
    if (top == null || bottom == null || shoulder == null) {
      return abandonShallow(nowMs)
    }
    val drop = bottom - top
    val minDrop = minShoulderDropForBody(bodyExtent)
    if (drop < minDrop) {
      return abandonShallow(nowMs)
    }
    return null
  }

  private fun recordTopSample(sampleY: Double, nowMs: Long) {
    topSamples.add(TopSample(y = sampleY, atMs = nowMs))
    val cutoff = nowMs - TOP_WINDOW_MS
    topSamples = topSamples.filter { it.atMs >= cutoff }.toMutableList()
  }

  private fun peakTopFromWindow(): Double? {
    val first = topSamples.firstOrNull() ?: return null
    var peak = first.y
    for (sample in topSamples) {
      if (sample.y < peak) {
        peak = sample.y
      }
    }
    return peak
  }

  private fun beginArmed(shoulder: Double?) {
    topY = peakTopFromWindow() ?: shoulder
    bottomY = shoulder ?: topY
    returnConfirmFramesCount = 0
    returnLatched = false
    exitBelowSinceMs = null
    minElbowAngleDegrees = null
  }

  private fun expandBottom(shoulder: Double?) {
    if (shoulder == null) {
      return
    }
    val current = bottomY
    if (current == null || shoulder > current) {
      bottomY = shoulder
    }
  }

  private fun trackElbow(elbowAngleDegrees: Double?) {
    if (elbowAngleDegrees == null) {
      return
    }
    val current = minElbowAngleDegrees
    if (current == null || elbowAngleDegrees < current) {
      minElbowAngleDegrees = elbowAngleDegrees
    }
  }

  private fun lockoutRequired(): Boolean {
    val minAngle = minElbowAngleDegrees ?: return false
    return minAngle <= DOWN_ANGLE_DEG
  }

  private fun lockoutSatisfied(elbowAngleDegrees: Double?): Boolean {
    if (!lockoutRequired()) {
      return true
    }
    return elbowAngleDegrees != null && elbowAngleDegrees >= UP_ANGLE_DEG
  }

  private fun shouldersReturned(shoulder: Double): Boolean {
    val top = topY ?: return false
    val bottom = bottomY ?: return false
    val drop = bottom - top
    val rise = bottom - shoulder
    return rise + 1e-9 >= drop * returnFraction
  }

  private fun riseFraction(shoulder: Double?): Double? {
    val top = topY ?: return null
    val bottom = bottomY ?: return null
    if (shoulder == null) {
      return null
    }
    val drop = bottom - top
    if (drop <= 1e-9) {
      return null
    }
    return (bottom - shoulder) / drop
  }

  private fun updateReturnLatch(shoulder: Double?, elbowAngleDegrees: Double?) {
    if (returnLatched) {
      return
    }
    if (shoulder == null || !shouldersReturned(shoulder)) {
      returnConfirmFramesCount = 0
      return
    }
    if (!lockoutSatisfied(elbowAngleDegrees)) {
      return
    }
    returnConfirmFramesCount += 1
    if (returnConfirmFramesCount >= returnConfirmFramesNeeded) {
      returnLatched = true
      exitBelowSinceMs = null
    }
  }

  private fun decideExit(shoulder: Double, nowMs: Long): Decision {
    if (exitBelowSinceMs == null) {
      exitBelowSinceMs = nowMs
    }
    if (nowMs - exitBelowSinceMs!! >= RETURN_STALL_MS) {
      setDebug("stall", shoulder)
      return abandonStalled(shoulder, nowMs)
    }

    setDebug("waitingReturn", shoulder)
    return Decision(feedMeasure = null, abandon = false, showGoAllTheWayDown = false)
  }

  private fun setDebug(decision: String, shoulder: Double?) {
    lastDebug =
      DebugSnapshot(
        returnLatched = returnLatched,
        confirmFrames = returnConfirmFramesCount,
        riseFraction = riseFraction(shoulder),
        decision = decision,
      )
  }

  private fun abandonShallow(nowMs: Long): Decision {
    clearArmedGeometry()
    shallowUntilMs = nowMs + SHALLOW_PROMPT_MS
    return Decision(feedMeasure = null, abandon = true, showGoAllTheWayDown = true)
  }

  private fun abandonStalled(shoulder: Double?, nowMs: Long): Decision {
    val seedY = bottomY ?: shoulder
    clearArmedGeometry()
    topSamples = mutableListOf()
    topY = null
    if (seedY != null) {
      recordTopSample(seedY, nowMs)
    }
    return Decision(feedMeasure = null, abandon = true, showGoAllTheWayDown = false)
  }

  private fun clearArmedGeometry() {
    bottomY = null
    returnConfirmFramesCount = 0
    returnLatched = false
    exitBelowSinceMs = null
    minElbowAngleDegrees = null
  }

  companion object {
    const val TOP_WINDOW_MS = 1500L
    const val RETURN_STALL_MS = 1000L
    const val SHALLOW_PROMPT_MS = 1000L
    const val GO_ALL_THE_WAY_DOWN = "Go all the way down."
    /** Spec: PUSHUP_UP_ANGLE_DEG in pushup-form.ts */
    const val UP_ANGLE_DEG = 155.0
    /** Spec: PUSHUP_DOWN_ANGLE_DEG in pushup-form.ts */
    const val DOWN_ANGLE_DEG = 95.0
    private const val MIN_DROP_FLOOR = 0.02
    private const val MIN_DROP_CEILING = 0.055
    private const val MIN_DROP_BODY_FRACTION = 0.08
    private const val LANDMARK_MIN_SCORE = 0.2

    private val FRAMING_LANDMARKS =
      listOf(
        "nose",
        "leftShoulder",
        "rightShoulder",
        "leftElbow",
        "rightElbow",
        "leftWrist",
        "rightWrist",
        "leftHip",
        "rightHip",
      )

    fun minShoulderDropForBody(bodyExtent: Double): Double =
      min(MIN_DROP_CEILING, max(MIN_DROP_FLOOR, bodyExtent * MIN_DROP_BODY_FRACTION))

    fun shoulderY(frame: PoseStanceFrame?): Double? {
      if (frame == null) {
        return null
      }
      return shoulderMid(frame)?.y
    }

    fun bodyExtent(frame: PoseStanceFrame?): Double {
      if (frame == null) {
        return 0.0
      }
      var minY = 1.0
      var maxY = 0.0
      var count = 0
      for (name in FRAMING_LANDMARKS) {
        val point = usable(frame[name]) ?: continue
        minY = min(minY, point.y)
        maxY = max(maxY, point.y)
        count += 1
      }
      return if (count < 3) 0.0 else maxY - minY
    }

    /** Best-arm elbow angle in degrees; mirrors bestElbowReading in pushup-form.ts. */
    fun elbowAngleDegrees(frame: PoseStanceFrame?): Double? {
      if (frame == null) {
        return null
      }
      val strict = max(0.15, LANDMARK_MIN_SCORE)
      val relaxed = max(0.12, LANDMARK_MIN_SCORE * 0.65)
      for (scoreFloor in listOf(strict, relaxed)) {
        val left = armElbowReading("left", frame, scoreFloor)
        val right = armElbowReading("right", frame, scoreFloor)
        if (left == null && right == null) {
          continue
        }
        if (left != null && right != null) {
          return if (left.meanScore >= right.meanScore) left.angleDegrees else right.angleDegrees
        }
        return left?.angleDegrees ?: right?.angleDegrees
      }
      return null
    }

    private data class ArmElbowReading(
      val angleDegrees: Double,
      val meanScore: Double,
    )

    private fun armElbowReading(
      side: String,
      frame: PoseStanceFrame,
      scoreFloor: Double,
    ): ArmElbowReading? {
      val shoulder = usable(frame["${side}Shoulder"], scoreFloor) ?: return null
      val elbow = usable(frame["${side}Elbow"], scoreFloor) ?: return null
      val wrist = usable(frame["${side}Wrist"], scoreFloor) ?: return null
      return ArmElbowReading(
        angleDegrees = jointAngleDegrees(shoulder, elbow, wrist),
        meanScore = (shoulder.score + elbow.score + wrist.score) / 3,
      )
    }

    private fun jointAngleDegrees(
      proximal: PoseStance.Point,
      vertex: PoseStance.Point,
      distal: PoseStance.Point,
    ): Double {
      val proximalVectorX = proximal.x - vertex.x
      val proximalVectorY = proximal.y - vertex.y
      val distalVectorX = distal.x - vertex.x
      val distalVectorY = distal.y - vertex.y
      val proximalLength = hypot(proximalVectorX, proximalVectorY)
      val distalLength = hypot(distalVectorX, distalVectorY)
      if (proximalLength < 1e-6 || distalLength < 1e-6) {
        return 180.0
      }
      val cosine =
        (proximalVectorX * distalVectorX + proximalVectorY * distalVectorY) /
          (proximalLength * distalLength)
      val clamped = min(1.0, max(-1.0, cosine))
      return acos(clamped) * 180.0 / Math.PI
    }

    private fun usable(point: PoseStance.Point?, scoreFloor: Double = LANDMARK_MIN_SCORE): PoseStance.Point? =
      if (point != null && point.score >= scoreFloor) point else null

    private fun average(a: PoseStance.Point?, b: PoseStance.Point?): PoseStance.Point? {
      val left = usable(a) ?: return usable(b)
      val right = usable(b) ?: return left
      return PoseStance.Point(
        (left.x + right.x) / 2,
        (left.y + right.y) / 2,
        min(left.score, right.score),
      )
    }

    private fun shoulderMid(frame: PoseStanceFrame): PoseStance.Point? =
      average(frame["leftShoulder"], frame["rightShoulder"])
  }
}
