import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Reward } from '@/types';
import { formatPoints } from '@/utils/formatters';
import { Card } from './Card';

interface RewardCardProps {
  reward: Reward;
  onPress: () => void;
}

export function RewardCard({ reward, onPress }: RewardCardProps) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <Card style={styles.container}>
        {reward.imageUrl ? (
          <Image
            source={{ uri: reward.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.imagePlaceholderText}>Sem imagem</Text>
          </View>
        )}
        <View style={styles.content}>
          <Text style={styles.name} numberOfLines={2}>
            {reward.name}
          </Text>
          {reward.partner && (
            <Text style={styles.partner} numberOfLines={1}>
              {reward.partner.name}
            </Text>
          )}
          <View style={styles.footer}>
            <View style={styles.pointsContainer}>
              <Text style={styles.points}>{formatPoints(reward.pointsCost)}</Text>
              <Text style={styles.pointsLabel}>pontos</Text>
            </View>
            {reward.stock !== undefined && reward.stock !== null && (
              <Text style={styles.stock}>
                {reward.stock > 0 ? `${reward.stock} disponíveis` : 'Esgotado'}
              </Text>
            )}
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: 160,
    backgroundColor: '#f3f4f6',
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  content: {
    padding: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  partner: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  points: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10b981',
    marginRight: 4,
  },
  pointsLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  stock: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
