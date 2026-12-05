package expo.modules.quickposecamera

/**
 * Native pose counting — ports JS threshold/hold/stance/framing from
 * apps/mobile/src/lib/pose so every QuickPose success frame updates the
 * counter without the JS bridge.
 */
internal class PoseCountEngine {
  @Volatile
  var metric: String = "pushups"
    set(value) {
      if (field == value) return
      field = value
      rebuildCounters()
    }

  private var counter = ThresholdCounter.forMetric(metric)
  private var hold = HoldTimer()
  private var subjectLock = SubjectLock()
  private var returnGate = PushupReturnGate()
  private var lastOkStance = false
  private var lastTickMs = 0L
  /** Last gate-lab knobs so rebuild/reset keeps them without a JS prop churn. */
  private var lastPushupGateConfig: Map<String, Any?>? = null

  data class Snapshot(
    val count: Int,
    val phase: String,
    val bodyInFrame: Boolean,
    val tooClose: Boolean,
    val coachPrompt: String?,
    val measure: Double?,
    val countChanged: Boolean,
    /** Compact gate lab debug; null when lab debug is off or not push-ups. */
    val gateDebug: Map<String, Any>?,
  )

  @Volatile
  var gateDebugEnabled: Boolean = false

  fun reset() {
    rebuildCounters()
    subjectLock.reset()
    lastOkStance = false
    lastTickMs = 0L
  }

  /** Gate lab: update knobs without clearing the live count. */
  fun applyPushupGateConfig(config: Map<String, Any?>?) {
    lastPushupGateConfig = config
    if (config == null) {
      return
    }
    val returnFraction = (config["returnFraction"] as? Number)?.toDouble()
    val returnConfirmFrames = (config["returnConfirmFrames"] as? Number)?.toInt()
    val enterThreshold = (config["enterThreshold"] as? Number)?.toDouble()
    val exitThreshold = (config["exitThreshold"] as? Number)?.toDouble()
    val minRepIntervalMs = (config["minRepIntervalMs"] as? Number)?.toLong()
    returnGate.applyConfig(
      returnFraction = returnFraction,
      returnConfirmFrames = returnConfirmFrames,
      enterThreshold = enterThreshold,
      exitThreshold = exitThreshold,
    )
    if (metric == "pushups") {
      counter.applyThresholds(
        enterThreshold = enterThreshold,
        exitThreshold = exitThreshold,
        minIntervalMs = minRepIntervalMs,
      )
    }
  }

  fun process(
    results: Map<String, Double>,
    feedbacks: Map<String, String>,
    frame: PoseStanceFrame?,
    landmarksAvailable: Boolean,
    nowMs: Long,
  ): Snapshot {
    val holdMode = metric == "plank"
    val measure = exerciseMeasure(results)
    val insideMeasure = finite(results[INSIDE_FEATURE])
    val formFeedback = exerciseFormFeedback(feedbacks)
    val framingFeedback = feedbacks[INSIDE_FEATURE]?.takeIf { it.isNotEmpty() }
    val framing = framing(insideMeasure, holdMode)
    val stanceOk = PoseStance.resolve(metric, frame, landmarksAvailable)
    if (stanceOk) {
      lastOkStance = true
    }
    val stanceFeedback =
      if (landmarksAvailable && frame != null && !stanceOk) PoseStance.STANCE_COACH else null

    if (holdMode) {
      val deltaSeconds =
        if (lastTickMs > 0) minOf(0.25, (nowMs - lastTickMs) / 1000.0) else 0.0
      lastTickMs = nowMs
      val countChanged =
        hold.tick(
          measure = measure,
          bodyInFrame = framing.bodyInFrame,
          formFeedback = formFeedback,
          stanceOk = stanceOk,
          deltaSeconds = deltaSeconds,
        )
      val coach = formFeedback ?: framingFeedback ?: stanceFeedback
      return Snapshot(
        count = hold.seconds,
        phase = if (hold.isHolding) "down" else "up",
        bodyInFrame = framing.bodyInFrame,
        tooClose = framing.tooClose,
        coachPrompt = coach,
        measure = measure,
        countChanged = countChanged,
        gateDebug = null,
      )
    }

    val finishingRep = counter.isEntered
    val previousCount = counter.count
    val lock = subjectLock.tick(frame = frame, finishingRep = finishingRep, nowMs = nowMs)
    val lockFeedback =
      if (landmarksAvailable && frame != null && stanceOk && !lock.isLocked) {
        SubjectLock.COACH_PROMPT
      } else {
        null
      }
    var showGoAllTheWayDown = false
    if (measure != null) {
      val mayFeed =
        lock.mayFeedCounter &&
          shouldCountPoseRep(
            measure = measure,
            insideMeasure = insideMeasure,
            finishingRep = finishingRep,
            stanceOk = stanceOk,
            finishingStanceOk = lastOkStance,
          )
      if (metric == "pushups") {
        val decision =
          returnGate.tick(
            measure = measure,
            shoulderY = PushupReturnGate.shoulderY(frame),
            bodyExtent = PushupReturnGate.bodyExtent(frame),
            nowMs = nowMs,
            isEntered = finishingRep,
            mayDecide = mayFeed,
            topEligible = stanceOk && lock.isLocked,
            elbowAngleDegrees = PushupReturnGate.elbowAngleDegrees(frame),
          )
        showGoAllTheWayDown = decision.showGoAllTheWayDown
        if (mayFeed) {
          if (decision.abandon) {
            counter.abandon()
          } else if (decision.feedMeasure != null) {
            counter.tick(decision.feedMeasure, nowMs)
          }
        }
      } else if (mayFeed) {
        counter.tick(measure, nowMs)
      }
    }

    // Framing first, then lock-out / shallow-top coaches, then form/stance/lock.
    val coach =
      when {
        framingFeedback != null -> framingFeedback
        counter.isEntered -> COME_ALL_THE_WAY_UP
        showGoAllTheWayDown -> GO_ALL_THE_WAY_DOWN
        else -> formFeedback ?: stanceFeedback ?: lockFeedback
      }

    return Snapshot(
      count = counter.count,
      phase = if (counter.isEntered) "down" else "up",
      bodyInFrame = framing.bodyInFrame,
      tooClose = framing.tooClose,
      coachPrompt = coach,
      measure = measure,
      countChanged = counter.count != previousCount,
      gateDebug = gateDebugPayload(),
    )
  }

  private fun gateDebugPayload(): Map<String, Any>? {
    if (!gateDebugEnabled || metric != "pushups") {
      return null
    }
    val debug = returnGate.debugSnapshot()
    val payload =
      mutableMapOf<String, Any>(
        "returnLatched" to debug.returnLatched,
        "confirmFrames" to debug.confirmFrames,
        "decision" to debug.decision,
      )
    debug.riseFraction?.let { payload["riseFraction"] = it }
    return payload
  }

  /** Live count for proof burn-in (reps or whole hold seconds). */
  fun liveCount(): Int = if (metric == "plank") hold.seconds else counter.count

  private fun rebuildCounters() {
    counter = ThresholdCounter.forMetric(metric)
    hold = HoldTimer()
    subjectLock.reset()
    returnGate.reset()
    // ThresholdCounter is new; re-apply lab knobs without waiting for a prop change.
    lastPushupGateConfig?.let { applyPushupGateConfig(it) }
  }

  private fun exerciseMeasure(results: Map<String, Double>): Double? {
    if (metric == "lunges") {
      val sides =
        LUNGES_FEATURES.mapNotNull { key -> finite(results[key]) }
      return if (sides.isEmpty()) null else sides.maxOrNull()
    }
    val key = FEATURE_BY_METRIC[metric] ?: return null
    return finite(results[key])
  }

  private fun exerciseFormFeedback(feedbacks: Map<String, String>): String? {
    if (metric == "lunges") {
      for (key in LUNGES_FEATURES) {
        val prompt = feedbacks[key]
        if (!prompt.isNullOrEmpty()) {
          return prompt
        }
      }
      return null
    }
    val key = FEATURE_BY_METRIC[metric] ?: return null
    return feedbacks[key]?.takeIf { it.isNotEmpty() }
  }

  private data class Framing(val tooClose: Boolean, val bodyInFrame: Boolean)

  private fun framing(insideMeasure: Double?, holdMode: Boolean): Framing {
    if (insideMeasure == null) {
      return Framing(tooClose = false, bodyInFrame = false)
    }
    val threshold = if (holdMode) INSIDE_HOLD else INSIDE_REPS
    val wellFramed = insideMeasure >= threshold
    return Framing(tooClose = !wellFramed, bodyInFrame = wellFramed)
  }

  private fun shouldCountPoseRep(
    measure: Double,
    insideMeasure: Double?,
    finishingRep: Boolean,
    stanceOk: Boolean,
    finishingStanceOk: Boolean,
  ): Boolean {
    if (finishingRep) {
      return finishingStanceOk
    }
    if (!stanceOk) {
      return false
    }
    return insideMeasure != null && insideMeasure > 0
  }

  private fun finite(value: Double?): Double? =
    if (value != null && value.isFinite()) value else null

  companion object {
    const val INSIDE_FEATURE = "inside.wholeBody"
    const val INSIDE_REPS = 0.95
    const val INSIDE_HOLD = 0.88
    const val COME_ALL_THE_WAY_UP = "Come all the way up."
    const val GO_ALL_THE_WAY_DOWN = PushupReturnGate.GO_ALL_THE_WAY_DOWN

    private val LUNGES_FEATURES = listOf("fitness.lunges.left", "fitness.lunges.right")

    private val FEATURE_BY_METRIC =
      mapOf(
        "pushups" to "fitness.pushUps",
        "squats" to "fitness.squats",
        "plank" to "fitness.plank",
        "jumping_jacks" to "fitness.jumpingJacks",
        "burpees" to "fitness.burpees",
        "sit_ups" to "fitness.sitUps",
        "mountain_climbers" to "fitness.mountainClimbers",
        "lunges" to "fitness.lunges.left",
      )
  }
}
