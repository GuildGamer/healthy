import type { PoseGateByMetric } from '@product/contract';
import { poseGateByMetricSchema } from '@product/contract';
import type { MatchMetric } from '@product/contract/match-board';
import type { QueryClient } from '@tanstack/react-query';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as SecureStore from 'expo-secure-store';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { apiClient } from '@/lib/api';
import {
  DEFAULT_PUSHUP_GATE_CONFIG,
  normalizePushupGateConfig,
  type PushupGateConfig,
} from './pushup-gate-config';

/** Schema version in the key so poison/partial blobs are dropped on bump. */
export const POSE_GATE_STORAGE_KEY = 'pose_gate_config_v1';
export const POSE_GATE_QUERY_KEY = ['pose', 'gate-config'] as const;

/** Prefer remote pushups when present; otherwise baked defaults. */
export function resolvePushupGateConfig(
  poseGate: PoseGateByMetric | null | undefined,
): PushupGateConfig {
  if (poseGate?.pushups == null) {
    return { ...DEFAULT_PUSHUP_GATE_CONFIG };
  }
  return normalizePushupGateConfig(poseGate.pushups);
}

export async function readPoseGateLastGood(): Promise<PoseGateByMetric | null> {
  try {
    const raw = await SecureStore.getItemAsync(POSE_GATE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = poseGateByMetricSchema.safeParse(parsed);
    if (!result.success) {
      await SecureStore.deleteItemAsync(POSE_GATE_STORAGE_KEY);
      return null;
    }
    return result.data;
  } catch {
    return null;
  }
}

export async function writePoseGateLastGood(poseGate: PoseGateByMetric): Promise<void> {
  const parsed = poseGateByMetricSchema.safeParse(poseGate);
  if (!parsed.success) {
    return;
  }
  try {
    await SecureStore.setItemAsync(POSE_GATE_STORAGE_KEY, JSON.stringify(parsed.data));
  } catch {
    // SecureStore can fail on web/simulator; counting still uses in-memory / defaults.
  }
}

/** Seed React Query + last-good from bootstrap or dedicated GET. */
export function applyPoseGateToCache(
  queryClient: QueryClient,
  poseGate: PoseGateByMetric,
): void {
  const parsed = poseGateByMetricSchema.safeParse(poseGate);
  if (!parsed.success) {
    return;
  }
  queryClient.setQueryData(POSE_GATE_QUERY_KEY, parsed.data);
  void writePoseGateLastGood(parsed.data);
}

/** Load last-good into RQ when memory is empty (cold start / offline). */
export async function hydratePoseGateQuery(queryClient: QueryClient): Promise<void> {
  if (queryClient.getQueryData(POSE_GATE_QUERY_KEY) != null) {
    return;
  }
  const lastGood = await readPoseGateLastGood();
  if (lastGood) {
    queryClient.setQueryData(POSE_GATE_QUERY_KEY, lastGood);
  }
}

/**
 * Resolved push-up knobs for the camera prop. Returns `undefined` for other
 * metrics so the native view keeps its baked defaults.
 */
export function usePushupGateConfig(
  metric: MatchMetric,
): PushupGateConfig | undefined {
  const queryClient = useQueryClient();

  useEffect(() => {
    void hydratePoseGateQuery(queryClient);
  }, [queryClient]);

  const query = useQuery({
    queryKey: POSE_GATE_QUERY_KEY,
    queryFn: async () => {
      const data = await apiClient.getPoseGateConfig();
      applyPoseGateToCache(queryClient, data.poseGate);
      return data.poseGate;
    },
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void query.refetch();
      }
    });
    return () => subscription.remove();
  }, [query.refetch]);

  if (metric !== 'pushups') {
    return undefined;
  }

  return resolvePushupGateConfig(query.data);
}
