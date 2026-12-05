import { fontSize, spacing } from '@product/brand';
import type { NativePoseGateDebug } from 'quickpose-camera';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import {
  DEFAULT_PUSHUP_GATE_CONFIG,
  type PushupGateConfig,
} from '@/lib/pose/pose-gate-lab';
import { type Theme, useThemedStyles } from '@/theme';

type PoseGateLabPanelProps = {
  config: PushupGateConfig;
  hudEnabled: boolean;
  gateDebug: NativePoseGateDebug | null;
  measure: number | null;
  onChangeConfig: (next: PushupGateConfig) => void;
  onToggleHud: (enabled: boolean) => void;
  onReset: () => void;
};

type KnobKey = keyof PushupGateConfig;

const KNOBS: { key: KnobKey; label: string; step: number }[] = [
  { key: 'returnFraction', label: 'return', step: 0.05 },
  { key: 'returnConfirmFrames', label: 'frames', step: 1 },
  { key: 'minRepIntervalMs', label: 'minMs', step: 20 },
  { key: 'enterThreshold', label: 'enter', step: 0.05 },
  { key: 'exitThreshold', label: 'exit', step: 0.05 },
];

function formatValue(key: KnobKey, value: number): string {
  if (key === 'returnConfirmFrames' || key === 'minRepIntervalMs') {
    return String(Math.round(value));
  }
  return value.toFixed(2);
}

/**
 * Preview-only overlay: gate knobs + live decision line. Not shown in production.
 */
export function PoseGateLabPanel({
  config,
  hudEnabled,
  gateDebug,
  measure,
  onChangeConfig,
  onToggleHud,
  onReset,
}: PoseGateLabPanelProps) {
  const styles = useThemedStyles(createStyles);

  function bump(key: KnobKey, delta: number) {
    onChangeConfig({ ...config, [key]: config[key] + delta });
  }

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title}>Gate lab</Text>
          <View style={styles.hudRow}>
            <Text style={styles.hudLabel}>HUD</Text>
            <Switch
              onValueChange={onToggleHud}
              style={styles.switch}
              value={hudEnabled}
            />
          </View>
          <Pressable accessibilityRole="button" onPress={onReset} style={styles.reset}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>

        {hudEnabled ? (
          <Text style={styles.debug}>
            m={measure == null ? '—' : measure.toFixed(2)} d=
            {gateDebug?.decision ?? '—'} latched={gateDebug?.returnLatched ? '1' : '0'} cf=
            {gateDebug?.confirmFrames ?? '—'} rise=
            {gateDebug?.riseFraction == null ? '—' : gateDebug.riseFraction.toFixed(2)}
          </Text>
        ) : null}

        {KNOBS.map((knob) => (
          <View key={knob.key} style={styles.knobRow}>
            <Text style={styles.knobLabel}>{knob.label}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => bump(knob.key, -knob.step)}
              style={styles.step}
            >
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.knobValue}>{formatValue(knob.key, config[knob.key])}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => bump(knob.key, knob.step)}
              style={styles.step}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
        ))}

        <Text style={styles.hint}>
          Defaults {DEFAULT_PUSHUP_GATE_CONFIG.returnFraction}/
          {DEFAULT_PUSHUP_GATE_CONFIG.returnConfirmFrames}/
          {DEFAULT_PUSHUP_GATE_CONFIG.minRepIntervalMs}. Change one knob per set.
        </Text>
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: spacing.sm,
      right: spacing.sm,
      bottom: '32%',
      zIndex: 20,
    },
    card: {
      backgroundColor: 'rgba(0,0,0,0.78)',
      borderRadius: 10,
      padding: spacing.sm,
      gap: 6,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    title: {
      color: theme.colors.text,
      fontSize: fontSize.sm,
      fontWeight: '600',
      flex: 1,
    },
    hudRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    hudLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
    },
    switch: {
      transform: [{ scaleX: 0.75 }, { scaleY: 0.75 }],
    },
    reset: {
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    resetText: {
      color: theme.colors.accent,
      fontSize: fontSize.xs,
      fontWeight: '600',
    },
    debug: {
      color: '#9fef9f',
      fontFamily: 'Courier',
      fontSize: 11,
    },
    knobRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    knobLabel: {
      color: theme.colors.muted,
      fontSize: fontSize.xs,
      width: 56,
    },
    step: {
      width: 28,
      height: 28,
      borderRadius: 6,
      backgroundColor: 'rgba(255,255,255,0.12)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    stepText: {
      color: theme.colors.text,
      fontSize: fontSize.md,
      fontWeight: '600',
    },
    knobValue: {
      color: theme.colors.text,
      fontSize: fontSize.xs,
      fontFamily: 'Courier',
      minWidth: 44,
      textAlign: 'center',
    },
    hint: {
      color: theme.colors.muted,
      fontSize: 10,
      marginTop: 2,
    },
  });
}
