package expo.modules.quickposecamera

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * Spec: apps/mobile/src/lib/pose/pushup-return-gate.ts
 * QuickPose's push-up score still arms a rep. The shoulders must travel down
 * and most of the way back to that person's own plank before the exit sample
 * is allowed to complete it.
 */
internal class PushupReturnGate {
  data class Decision(
    val feedMeasure: Double?,
    val abandon: Boolean,
    val showGoAllTheWayDown: Boolean,
  )

  private var topY: Double? = null
  private var bottomY: Double? = null
  private var lastShoulderY: Double? = null
  private var stillAnchorY: Double? = null
  private var stillSinceMs: Long = 0
  private var returnSinceMs: Long? = null
  private var shallowUntilMs: Long = 0

  fun reset() {
    topY = null
    bottomY = null
    lastShoulderY = null
    stillAnchorY = null
    stillSinceMs = 0
    returnSinceMs = null
    shallowUntilMs = 0
  }

  fun tick(
    measure: Double,
    shoulderY: Double?,
    bodyExtent: Double,
    nowMs: Long,
    isEntered: Boolean,
    mayDecide: Boolean,
  ): Decision {
    if (shoulderY != null) {
      lastShoulderY = shoulderY
    }
    val shoulder = shoulderY ?: lastShoulderY

    if (!isEntered && measure < EXIT_THRESHOLD) {
      learnTop(shoulder, nowMs)
    }

    if (!mayDecide) {
      return Decision(
        feedMeasure = null,
        abandon = false,
        showGoAllTheWayDown = nowMs < shallowUntilMs,
      )
    }

    if (!isEntered) {
      if (measure > ENTER_THRESHOLD) {
        beginArmed(shoulder)
        shallowUntilMs = 0
        return Decision(feedMeasure = measure, abandon = false, showGoAllTheWayDown = false)
      }
      return Decision(
        feedMeasure = measure,
        abandon = false,
        showGoAllTheWayDown = nowMs < shallowUntilMs,
      )
    }

    expandBottom(shoulder)

    if (measure >= EXIT_THRESHOLD) {
      returnSinceMs = null
      return Decision(feedMeasure = measure, abandon = false, showGoAllTheWayDown = false)
    }

    return decideExit(measure, shoulder, bodyExtent, nowMs)
  }

  private fun learnTop(shoulder: Double?, nowMs: Long) {
    if (shoulder == null) {
      return
    }
    val anchor = stillAnchorY
    if (anchor == null || abs(shoulder - anchor) > TOP_STILL_EPSILON) {
      stillAnchorY = shoulder
      stillSinceMs = nowMs
      return
    }
    if (nowMs - stillSinceMs < TOP_STILL_MS) {
      return
    }
    tryUpdateTop(shoulder)
  }

  private fun tryUpdateTop(sampleY: Double) {
    val current = topY
    if (current == null) {
      topY = sampleY
      return
    }
    if (sampleY <= current) {
      topY = sampleY
      return
    }
    if (sampleY - current <= TOP_BAND) {
      topY = 0.8 * current + 0.2 * sampleY
    }
  }

  private fun beginArmed(shoulder: Double?) {
    if (topY == null && shoulder != null) {
      topY = shoulder
    }
    bottomY = shoulder ?: topY
    returnSinceMs = null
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

  private fun decideExit(
    measure: Double,
    shoulder: Double?,
    bodyExtent: Double,
    nowMs: Long,
  ): Decision {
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

    val rise = bottom - shoulder
    if (rise + 1e-9 < drop * RETURN_FRACTION) {
      returnSinceMs = null
      return Decision(feedMeasure = null, abandon = false, showGoAllTheWayDown = false)
    }

    if (returnSinceMs == null) {
      returnSinceMs = nowMs
    }
    if (nowMs - returnSinceMs!! < RETURN_HOLD_MS) {
      return Decision(feedMeasure = null, abandon = false, showGoAllTheWayDown = false)
    }

    return Decision(feedMeasure = measure, abandon = false, showGoAllTheWayDown = false)
  }

  private fun abandonShallow(nowMs: Long): Decision {
    bottomY = null
    returnSinceMs = null
    shallowUntilMs = nowMs + SHALLOW_PROMPT_MS
    return Decision(feedMeasure = null, abandon = true, showGoAllTheWayDown = true)
  }

  companion object {
    const val TOP_STILL_EPSILON = 0.008
    const val TOP_STILL_MS = 200L
    const val TOP_BAND = 0.015
    const val RETURN_FRACTION = 0.75
    const val RETURN_HOLD_MS = 150L
    const val SHALLOW_PROMPT_MS = 1000L
    const val ENTER_THRESHOLD = ThresholdCounter.PUSHUP_ENTER
    const val EXIT_THRESHOLD = ThresholdCounter.PUSHUP_EXIT
    const val GO_ALL_THE_WAY_DOWN = "Go all the way down."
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
