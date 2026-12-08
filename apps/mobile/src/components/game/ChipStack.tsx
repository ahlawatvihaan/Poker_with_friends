import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';

function Chip({ size, tone }: { size: number; tone: 'brass' | 'oxblood' }) {
  return (
    <View
      style={[
        styles.chip,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: tone === 'brass' ? colors.chipDark : '#4A1018',
          backgroundColor: tone === 'brass' ? colors.chip : colors.chipRed,
        },
      ]}
    >
      <View
        style={[
          styles.chipInner,
          {
            width: size * 0.58,
            height: size * 0.58,
            borderRadius: size * 0.29,
            borderColor: tone === 'brass' ? colors.chipLight : '#B65B62',
          },
        ]}
      />
    </View>
  );
}

export function ChipStack({
  amount,
  size = 1,
  tone = 'brass',
  columns = 2,
  showAmount = false,
}: {
  amount?: number;
  size?: number;
  tone?: 'brass' | 'oxblood';
  columns?: 1 | 2 | 3;
  showAmount?: boolean;
}) {
  const chip = Math.max(9, Math.round(13 * size));
  const lift = Math.max(2, Math.round(3 * size));
  const heights = columns === 1 ? [4] : columns === 2 ? [4, 3] : [5, 3, 4];
  const width = chip + (columns - 1) * Math.round(chip * 0.62);
  const height = chip + 5 * lift;

  return (
    <View style={styles.wrap}>
      <View style={{ width, height }}>
        {heights.map((count, column) => (
          <View
            key={column}
            style={[
              styles.stack,
              {
                left: column * Math.round(chip * 0.62),
                bottom: 0,
              },
            ]}
          >
            {Array.from({ length: count }).map((_, index) => (
              <View
                key={index}
                style={{ marginTop: index === 0 ? 0 : -chip + lift }}
              >
                <Chip size={chip} tone={tone} />
              </View>
            ))}
          </View>
        ))}
      </View>
      {showAmount && amount ? (
        <Text style={[styles.amount, { fontSize: Math.max(10, 11 * size) }]}>
          {amount.toLocaleString()}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 3,
  },
  stack: {
    position: 'absolute',
    bottom: 0,
  },
  chip: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.black,
    shadowOpacity: 0.5,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  chipInner: {
    borderWidth: 1,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  amount: {
    fontFamily: fonts.headingMedium,
    color: colors.accentStrong,
    textShadowColor: 'rgba(0,0,0,0.9)',
    textShadowRadius: 3,
  },
});
