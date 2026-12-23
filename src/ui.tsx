import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

export const colors = {
  blue: '#2e66d0', text: '#111827', muted: '#6b7280', line: '#e5e7eb', soft: '#f1f5f9', back: '#f6f7f9',
  star: '#f59e0b', red: '#b91c1c', paleBlue: '#eef4ff',
};

export function Button({ title, onPress, primary, disabled, small }: {
  title: string; onPress: () => void; primary?: boolean; disabled?: boolean; small?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={[styles.button, primary && styles.primary, small && styles.small, disabled && styles.disabled]}>
      <Text style={[styles.buttonText, primary && styles.primaryText, small && styles.smallText]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress, disabled }: { label: string; on: boolean; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected: on, disabled }} onPress={onPress} disabled={disabled}
      style={[styles.chip, on && styles.chipOn, disabled && styles.disabled]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, error, ...input }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} style={[styles.input, input.multiline && styles.multiline]}
        placeholderTextColor="#9ca3af" {...input} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function Row({ left, right, strong }: { left: string; right: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLeft, strong && styles.strong]}>{left}</Text>
      <Text style={[styles.rowRight, strong && styles.strong]}>{right}</Text>
    </View>
  );
}

export function Box({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.box}>
      {title ? <Text style={styles.boxTitle} accessibilityRole="header">{title}</Text> : null}
      {children}
    </View>
  );
}

export function Loading() {
  return <View style={styles.center}><ActivityIndicator color={colors.blue} /></View>;
}

export function Message({ text, action }: { text: string; action?: { title: string; onPress: () => void } }) {
  return (
    <View style={styles.center}>
      <Text style={styles.muted}>{text}</Text>
      {action ? <View style={{ marginTop: 12 }}><Button title={action.title} onPress={action.onPress} /></View> : null}
    </View>
  );
}

export function ErrorText({ text }: { text: string | null }) {
  return text ? <Text accessibilityRole="alert" style={styles.errorBox}>{text}</Text> : null;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.back },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  button: {
    minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: colors.blue, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, flexGrow: 1,
  },
  primary: { backgroundColor: colors.blue },
  small: { minHeight: 36, flexGrow: 0, paddingHorizontal: 12 },
  disabled: { opacity: 0.45 },
  buttonText: { color: colors.blue, fontWeight: '700', fontSize: 16 },
  primaryText: { color: '#fff' },
  smallText: { fontSize: 14 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center', backgroundColor: '#fff' },
  chipOn: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { color: '#374151', fontSize: 14 },
  chipTextOn: { color: '#fff', fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  field: { marginBottom: 12 },
  label: { fontSize: 14, color: '#374151', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, minHeight: 46, fontSize: 16, backgroundColor: '#fff', color: colors.text },
  multiline: { minHeight: 96, paddingTop: 10, textAlignVertical: 'top' },
  error: { color: colors.red, fontSize: 13, marginTop: 4 },
  errorBox: { color: colors.red, backgroundColor: '#fef2f2', borderRadius: 8, padding: 10, marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, gap: 12 },
  rowLeft: { color: '#4b5563', fontSize: 15, flexShrink: 1 },
  rowRight: { color: colors.text, fontSize: 15, textAlign: 'right', flexShrink: 1 },
  strong: { fontWeight: '800', fontSize: 18, color: colors.text },
  box: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.line, padding: 16, marginBottom: 12 },
  boxTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10, color: colors.text },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  price: { fontSize: 24, fontWeight: '800', color: colors.text, marginTop: 6 },
  bottomBar: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderColor: colors.line, backgroundColor: '#fff' },
  stars: { color: colors.star },
  photo: { backgroundColor: '#e2e8f0' },
});
