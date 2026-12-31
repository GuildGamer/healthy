package expo.modules.quickposecamera

import kotlin.math.abs
import kotlin.math.hypot

/**
 * Spec: apps/mobile/src/lib/pose/front-floor-framing.ts
 * Floor work facing the phone is foreshortened. Face, shoulders, and hips
 * are enough — ankles often sit at the edge of a small room.
 */
internal object FrontFloorFraming {
  const val MIN_SCORE = 0.2
  const val MAX_SHOULDER_WIDTH = 0.44

  data class Reading(val bodyInFrame: Boolean, val tooClose: Boolean)

  fun reading(frame: PoseStanceFrame?): Reading {
    if (frame == null) {
      return Reading(bodyInFrame = false, tooClose = false)
    }

    val shoulders = shoulderMid(frame)
    val hips = hipMid(frame)
    val faceOrShoulders = faceVisible(frame) || shoulders != null
    val width = shoulderWidth(frame)
    val tooClose = width != null && width > MAX_SHOULDER_WIDTH

    return Reading(
      bodyInFrame = faceOrShoulders && hips != null && shoulders != null && !tooClose,
      tooClose = tooClose,
    )
  }

  fun hipMid(frame: PoseStanceFrame): PoseStance.Point? =
    average(frame["leftHip"], frame["rightHip"])

  fun shoulderMid(frame: PoseStanceFrame): PoseStance.Point? =
    average(frame["leftShoulder"], frame["rightShoulder"])

  fun looksLikeStandingUp(frame: PoseStanceFrame): Boolean {
    val shoulder = shoulderMid(frame) ?: return false
    val hip = hipMid(frame) ?: return false
    return hip.y - shoulder.y >= 0.5
  }

  fun looksLikeKneelingUpright(frame: PoseStanceFrame): Boolean {
    val shoulder = shoulderMid(frame) ?: return false
    val hip = hipMid(frame) ?: return false
    if (hip.y - shoulder.y < 0.28) {
      return false
    }
    val leftKnee = usable(frame["leftKnee"]) ?: return false
    val rightKnee = usable(frame["rightKnee"]) ?: return false
    return abs(leftKnee.y - hip.y) <= 0.14 && abs(rightKnee.y - hip.y) <= 0.14
  }

  private fun faceVisible(frame: PoseStanceFrame): Boolean = usable(frame["nose"]) != null

  private fun shoulderWidth(frame: PoseStanceFrame): Double? {
    val left = usable(frame["leftShoulder"]) ?: return null
    val right = usable(frame["rightShoulder"]) ?: return null
    return hypot(right.x - left.x, right.y - left.y)
  }

  private fun usable(point: PoseStance.Point?): PoseStance.Point? =
    if (point != null && point.score >= MIN_SCORE) point else null

  private fun average(a: PoseStance.Point?, b: PoseStance.Point?): PoseStance.Point? {
    val left = usable(a) ?: return usable(b)
    val right = usable(b) ?: return left
    return PoseStance.Point((left.x + right.x) / 2, (left.y + right.y) / 2, minOf(left.score, right.score))
  }
}
