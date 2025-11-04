import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LedgerEntry } from '@/types';
import { formatPoints, formatDate, formatLedgerType } from '@/utils/formatters';
import { Card } from './Card';

interface TransactionRowProps {
  transaction: LedgerEntry;
}

export function TransactionRow({ transaction }: TransactionRowProps) {
  const isPositive = transaction.type === 'EARN' || transaction.points > 0;

  return (
    <Card style={styles.container}>
      <View style={styles.content}>
        <View style={styles.leftContent}>
          <Text style={styles.type}>{formatLedgerType(transaction.type)}</Text>
          <Text style={styles.description} numberOfLines={2}>
            {transaction.description || 'Sem descrição'}
          </Text>
          <Text style={styles.date}>{formatDate(transaction.createdAt)}</Text>
        </View>
        <View style={styles.rightContent}>
          <Text style={[styles.points, isPositive ? styles.positive : styles.negative]}>
            {isPositive ? '+' : ''}{formatPoints(Math.abs(transaction.points))}
          </Text>
          <Text style={styles.pointsLabel}>pontos</Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftContent: {
    flex: 1,
    marginRight: 16,
  },
  rightContent: {
    alignItems: 'flex-end',
  },
  type: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  description: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  date: {
    fontSize: 12,
    color: '#9ca3af',
  },
  points: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  positive: {
    color: '#10b981',
  },
  negative: {
    color: '#ef4444',
  },
  pointsLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
});
