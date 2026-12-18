import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LOW_STOCK_THRESHOLD } from '../utils/constants';
import { COLORS } from '../utils/theme';

export function StatusBadge({ status }) {
  const isActive = status === 'ACTIVE';
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: isActive ? '#dcfce7' : '#e2e8f0' },
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          { color: isActive ? COLORS.success : '#475569' },
        ]}
      >
        {status || 'ACTIVE'}
      </Text>
    </View>
  );
}

export function StockBadge({ quantity }) {
  const qty = Number(quantity || 0);

  let bg = '#dcfce7';
  let textColor = COLORS.success;
  let label = `In Stock (${qty})`;

  if (qty <= 0) {
    bg = '#fee2e2';
    textColor = COLORS.danger;
    label = 'Out of Stock (0)';
  } else if (qty <= LOW_STOCK_THRESHOLD) {
    bg = '#fef3c7';
    textColor = COLORS.warning;
    label = `Low Stock (${qty})`;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
