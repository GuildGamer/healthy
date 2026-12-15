/** Whole seconds announced before a manual camera set begins counting. */
export const POSE_PRE_COUNT_SECONDS = [3, 2, 1] as const;

/** Gap between pre-count ticks — short enough to feel snappy. */
export const POSE_PRE_COUNT_TICK_MS = 650;

/** Beat after "Go" before native counting opens. */
export const POSE_PRE_COUNT_GO_MS = 280;

/** Hold exercises tick once per second in this final window. */
export const POSE_HOLD_FINAL_SECONDS = 5;