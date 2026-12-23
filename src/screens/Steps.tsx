import { StyleSheet, Text, View } from 'react-native';
import type { Step } from '../steps';
import { colors } from '../ui';

export function Steps({ steps, compact }: { steps: Step[]; compact?: boolean }) {
  if (steps.length === 0) {
    return null;
  }
  return (
    <View style={local.row} accessibilityLabel={`진행: ${steps.find(step => step.current)?.label ?? ''}`}>
      {steps.map(step => (
        <Text key={step.label} numberOfLines={1}
          style={[local.step, compact && local.compact, step.done && local.done, step.current && local.current]}>
          {step.label}
        </Text>
      ))}
    </View>
  );
}

const local = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, marginTop: 10 },
  step: { flex: 1, textAlign: 'center', paddingVertical: 8, borderRadius: 6, backgroundColor: colors.soft, color: '#9ca3af', fontSize: 13, overflow: 'hidden' },
  compact: { paddingVertical: 4, fontSize: 11 },
  done: { backgroundColor: '#dbeafe', color: '#1e40af' },
  current: { backgroundColor: colors.blue, color: '#fff', fontWeight: '700' },
});
