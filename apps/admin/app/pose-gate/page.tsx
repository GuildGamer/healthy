'use client';

import {
  normalizePoseGateConfig,
  POSE_GATE_PUSHUPS_DEFAULTS,
  type PoseGateConfig,
  type UpsertAdminPoseGateSettingInput,
} from '@product/contract';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Shell } from '@/components/shell';
import { adminApi } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

const METRIC = 'pushups' as const;

type FormState = PoseGateConfig;

function toForm(config: PoseGateConfig): FormState {
  return normalizePoseGateConfig(config);
}

export default function PoseGatePage() {
  const queryClient = useQueryClient();
  const listQuery = useQuery({
    queryKey: ['admin', 'pose-gate'],
    queryFn: () => adminApi.listPoseGateSettings(),
  });

  const pushups = listQuery.data?.settings.find((item) => item.metric === METRIC);
  const [form, setForm] = useState<FormState>(() => toForm(POSE_GATE_PUSHUPS_DEFAULTS));
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (pushups) {
      setForm(toForm(pushups));
    }
  }, [pushups]);

  const saveMutation = useMutation({
    mutationFn: (input: UpsertAdminPoseGateSettingInput) =>
      adminApi.upsertPoseGateSetting(input),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pose-gate'] });
      setForm(toForm(result.setting));
      setMessage('Saved. Mobile picks this up on next bootstrap or foreground refresh.');
    },
  });

  const resetMutation = useMutation({
    mutationFn: () => adminApi.resetPoseGateSetting({ metric: METRIC }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'pose-gate'] });
      setForm(toForm(result.setting));
      setMessage('Reset to baked defaults.');
    },
  });

  const pending = saveMutation.isPending || resetMutation.isPending;
  const error =
    saveMutation.error ?? resetMutation.error ?? (listQuery.error ? listQuery.error : null);

  return (
    <Shell>
      <div className="page stack">
        <h1 style={{ fontFamily: 'Fraunces, Georgia, serif' }}>Pose gate</h1>
        <p className="muted">
          Push-up return-gate dials. Changes apply on the next mobile config fetch — no app
          rebuild once the native bridge binary is installed.
        </p>

        {error ? (
          <p className="error">{errorMessage(error, 'Could not load or save pose gate')}</p>
        ) : null}
        {message ? <p className="muted">{message}</p> : null}

        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>Push-ups</strong>
            <span className="muted">
              {pushups && pushups.updatedAt !== new Date(0).toISOString()
                ? `Updated ${new Date(pushups.updatedAt).toLocaleString()}`
                : 'Using baked defaults (not saved yet)'}
            </span>
          </div>

          <Knob
            label="Return fraction"
            help="How far back up (of the drop) before a rep latches. Higher = stricter return."
            max={1}
            min={0.4}
            step={0.05}
            value={form.returnFraction}
            onChange={(returnFraction) => setForm((current) => ({ ...current, returnFraction }))}
          />
          <Knob
            label="Return confirm frames"
            help="Consecutive frames that must clear the return before latch."
            max={30}
            min={1}
            step={1}
            value={form.returnConfirmFrames}
            onChange={(returnConfirmFrames) =>
              setForm((current) => ({ ...current, returnConfirmFrames }))
            }
          />
          <Knob
            label="Min rep interval (ms)"
            help="Floor between counted reps. Lower allows faster sets."
            max={5000}
            min={0}
            step={10}
            value={form.minRepIntervalMs}
            onChange={(minRepIntervalMs) =>
              setForm((current) => ({ ...current, minRepIntervalMs }))
            }
          />
          <Knob
            label="Enter threshold"
            help="Feature score to arm a down. Higher = must go deeper."
            max={0.95}
            min={0.4}
            step={0.05}
            value={form.enterThreshold}
            onChange={(enterThreshold) => setForm((current) => ({ ...current, enterThreshold }))}
          />
          <Knob
            label="Exit threshold"
            help="Feature score to leave the bottom. Must stay below enter."
            max={0.7}
            min={0.05}
            step={0.05}
            value={form.exitThreshold}
            onChange={(exitThreshold) => setForm((current) => ({ ...current, exitThreshold }))}
          />

          <div className="row" style={{ gap: 12 }}>
            <button
              className="btn btn-primary"
              disabled={pending || listQuery.isLoading}
              onClick={() => {
                setMessage(null);
                const next = normalizePoseGateConfig(form);
                setForm(next);
                saveMutation.mutate({ metric: METRIC, ...next });
              }}
              type="button"
            >
              {saveMutation.isPending ? 'Saving…' : 'Save'}
            </button>
            <button
              className="btn"
              disabled={pending || listQuery.isLoading}
              onClick={() => {
                setMessage(null);
                resetMutation.mutate();
              }}
              type="button"
            >
              {resetMutation.isPending ? 'Resetting…' : 'Reset to defaults'}
            </button>
          </div>
        </div>
      </div>
    </Shell>
  );
}

function Knob({
  label,
  help,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  help: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="stack" style={{ gap: 4 }}>
      <span>
        {label}: <strong>{value}</strong>
      </span>
      <span className="muted" style={{ fontSize: 13 }}>
        {help}
      </span>
      <input
        max={max}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        type="number"
        value={value}
      />
    </label>
  );
}
