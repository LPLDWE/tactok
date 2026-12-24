import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';

type StatListProps = { stats: { label: string; value: string | number }[] };

export function StatList({ stats }: StatListProps) {
  return (
    <View style={styles.list}>
      {stats.map(({ label, value }, index) => (
        <View
          key={label}
          style={[styles.row, index > 0 && styles.divider]}
          accessible
          accessibilityLabel={`${label}: ${value}`}
        >
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    minHeight: 46,
    paddingVertical: 8,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  label: {
    flexShrink: 1,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  value: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
});
