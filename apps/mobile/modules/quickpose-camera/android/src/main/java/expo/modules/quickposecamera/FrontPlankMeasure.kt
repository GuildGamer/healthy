package expo.modules.quickposecamera

import kotlin.math.hypot

/**
 * Spec: apps/mobile/src/lib/pose/front-plank-measure.ts
 * Front-facing plank: shoulders and hips visible, not a stand, body still.
 * A missing landmark map returns null so the hold clock fails closed.
 */
internal class FrontPlankMeasure {
  private var lastShoulderX: Double? = null
  private var lastShoulderY: Double? = null
  private var lastHipX: Double? = null
  private var lastHipY: Double? = null

  fun reset() {
    lastShoulderX = null
    lastShoulderY = null
    lastHipX = null
    lastHipY = null
  }

  /** 0–1 hold measure. Null when the floor joints are missing. */
  fun tick(frame: PoseStanceFrame?): Double? {
    if (frame == null) {
      reset()
      return null
    }

    val framing = FrontFloorFraming.reading(frame)
    val shoulder = FrontFloorFraming.shoulderMid(frame)
    val hip = FrontFloorFraming.hipMid(frame)
    if (!framing.bodyInFrame || shoulder == null || hip == null) {
      reset()
      return if (framing.tooClose) 0.0 else null
    }

    if (FrontFloorFraming.looksLikeStandingUp(frame) ||
      FrontFloorFraming.looksLikeKneelingUpright(frame)
    ) {
      reset()
      return 0.0
    }

    val shoulderShift = midpointShift(lastShoulderX, lastShoulderY, shoulder.x, shoulder.y)
    val hipShift = midpointShift(lastHipX, lastHipY, hip.x, hip.y)
    lastShoulderX = shoulder.x
    lastShoulderY = shoulder.y
    lastHipX = hip.x
    lastHipY = hip.y

    if (shoulderShift == null || hipShift == null) {
      return HOLD_MEASURE
    }

    val still = shoulderShift <= STILL_MAX && hipShift <= STILL_MAX
    return if (still) HOLD_MEASURE else MOVING_MEASURE
  }

  private fun midpointShift(
    lastX: Double?,
    lastY: Double?,
    nextX: Double,
    nextY: Double,
  ): Double? {
    if (lastX == null || lastY == null) {
      return null
    }
    return hypot(nextX - lastX, nextY - lastY)
  }

  companion object {
    const val STILL_MAX = 0.035
    const val HOLD_MEASURE = 0.92
    const val MOVING_MEASURE = 0.2
  }
}
