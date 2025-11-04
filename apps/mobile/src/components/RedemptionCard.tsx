import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Redemption } from '@/types';
import { formatPoints, formatDate, formatRedemptionStatus } from '@/utils/formatters';
import { Card } from './Card';

interface RedemptionCardProps {
  redemption: Redemption;
}

export function RedemptionCard({ redemption }: RedemptionCardProps) {
  const statusColor = getStatusColor(redemption.status);

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.rewardName} numberOfLines={2}>
          {redemption.reward?.name || 'Recompensa'}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>
            {formatRedemptionStatus(redemption.status)}
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Quantidade:</Text>
          <Text style={styles.detailValue}>{redemption.quantity}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total de pontos:</Text>
          <Text style={styles.detailValue}>{formatPoints(redemption.totalPoints)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Data:</Text>
          <Text style={styles.detailValue}>{formatDate(redemption.requestedAt)}</Text>
        </View>
      </View>

      {redemption.notes && (
        <View style={styles.notes}>
          <Text style={styles.notesLabel}>Observações:</Text>
          <Text style={styles.notesText}>{redemption.notes}</Text>
        </View>
      )}
    </Card>
  );
}

function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    REQUESTED: '#f59e0b',
    APPROVED: '#10b981',
    REJECTED: '#ef4444',
    CANCELLED: '#9ca3af',
    DISPATCHED: '#3b82f6',
  };

  return colorMap[status] || '#6b7280';
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  rewardName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginRight: 12,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  notes: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  notesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#374151',
  },
});
