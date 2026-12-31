package expo.modules.quickposecamera

import kotlin.math.max
import kotlin.math.min

/**
 * Spec: apps/mobile/src/lib/pose/front-situp-measure.ts
 * Front-facing sit-up: lying is a short torso with low shoulders; sitting
 * up raises the shoulders and lengthens the torso in frame.
 */
internal class FrontSitUpMeasure {
  private var lyingShoulderY: Double? = null
  private var lyingTorsoSpan: Double? = null

  fun reset() {
    lyingShoulderY = null
    lyingTorsoSpan = null
  }

  /** 0 = lying, 1 = sat up. Null when floor joints are missing. */
  fun tick(frame: PoseStanceFrame?): Double? {
    if (frame == null) {
      return null
    }

    val framing = FrontFloorFraming.reading(frame)
    val shoulder = FrontFloorFraming.shoulderMid(frame)
    val hip = FrontFloorFraming.hipMid(frame)
    if (!framing.bodyInFrame || shoulder == null || hip == null) {
      return if (framing.tooClose) 0.0 else null
    }

    if (FrontFloorFraming.looksLikeStandingUp(frame)) {
      return 0.0
    }

    val torsoSpan = hip.y - shoulder.y
    if (torsoSpan <= LYING_SPAN_MAX) {
      rememberLying(shoulder.y, torsoSpan)
    }

    val lyingY = lyingShoulderY
    val lyingSpan = lyingTorsoSpan
    if (lyingY == null || lyingSpan == null) {
      rememberLying(shoulder.y, torsoSpan)
      return 0.0
    }

    val rise = (lyingY - shoulder.y) / RISE_SPAN
    val spanGain = (torsoSpan - lyingSpan) / SPAN_GAIN
    return min(1.0, max(0.0, max(rise, spanGain)))
  }

  private fun rememberLying(shoulderY: Double, torsoSpan: Double) {
    if (lyingShoulderY == null || shoulderY > lyingShoulderY!!) {
      lyingShoulderY = shoulderY
    }
    if (lyingTorsoSpan == null || torsoSpan < lyingTorsoSpan!!) {
      lyingTorsoSpan = torsoSpan
    }
  }

  companion object {
    const val RISE_SPAN = 0.12
    const val SPAN_GAIN = 0.12
    const val LYING_SPAN_MAX = 0.34
  }
}
