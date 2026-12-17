import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { palette } from '../theme/theme';

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <View style={styles.row} accessibilityLabel="GigFlow">
      <View style={[styles.mark, light && styles.lightMark]}>
        <Ionicons
          name="checkmark"
          size={22}
          color={light ? palette.deep : palette.accent}
        />
      </View>
      <Text style={[styles.name, light && styles.lightName]}>
        GigFlow
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.forest,
  },
  lightMark: { backgroundColor: palette.accent },
  name: {
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -1,
    color: palette.ink,
  },
  lightName: { color: '#FFFFFF' },
});
