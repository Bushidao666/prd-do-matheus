import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatPoints } from '@/utils/formatters';

interface BalanceCardProps {
  balance: number;
  loading?: boolean;
}

export function BalanceCard({ balance, loading }: BalanceCardProps) {
  return (
    <LinearGradient
      colors={['#10b981', '#059669']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <Text style={styles.label}>Saldo Disponível</Text>
      <View style={styles.balanceContainer}>
        {loading ? (
          <Text style={styles.balance}>---</Text>
        ) : (
          <>
            <Text style={styles.balance}>{formatPoints(balance)}</Text>
            <Text style={styles.unit}>pontos</Text>
          </>
        )}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    color: '#ffffff',
    opacity: 0.9,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  balanceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  balance: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#ffffff',
    marginRight: 8,
  },
  unit: {
    fontSize: 18,
    color: '#ffffff',
    opacity: 0.9,
  },
});
