import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { rewardsApi } from '@/api/rewards';
import { ledgerApi } from '@/api/ledger';
import { Loading } from '@/components/Loading';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Reward } from '@/types';
import { formatPoints } from '@/utils/formatters';
import { handleApiError } from '@/api/client';
import { Ionicons } from '@expo/vector-icons';

export default function RewardDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [reward, setReward] = useState<Reward | null>(null);
  const [balance, setBalance] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [id, user]);

  const loadData = async () => {
    if (!id || !user) return;

    try {
      const [rewardData, balanceData] = await Promise.all([
        rewardsApi.getReward(id),
        ledgerApi.getBalance(user.id),
      ]);

      setReward(rewardData);
      setBalance(balanceData);
    } catch (error) {
      const message = handleApiError(error);
      Alert.alert('Erro', message);
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleQuantityChange = (delta: number) => {
    const newQuantity = quantity + delta;
    if (newQuantity >= 1 && (!reward?.stock || newQuantity <= reward.stock)) {
      setQuantity(newQuantity);
    }
  };

  const handleRedeem = () => {
    if (!reward) return;

    const totalPoints = reward.pointsCost * quantity;

    if (totalPoints > balance) {
      Alert.alert(
        'Saldo insuficiente',
        'Você não possui pontos suficientes para este resgate.'
      );
      return;
    }

    router.push({
      pathname: '/redeem/confirm',
      params: {
        rewardId: reward.id,
        quantity: quantity.toString(),
      },
    });
  };

  if (loading) {
    return <Loading />;
  }

  if (!reward) {
    return null;
  }

  const totalPoints = reward.pointsCost * quantity;
  const hasEnoughPoints = balance >= totalPoints;

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#111827" />
      </TouchableOpacity>

      {reward.imageUrl ? (
        <Image
          source={{ uri: reward.imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Ionicons name="image-outline" size={64} color="#9ca3af" />
        </View>
      )}

      <View style={styles.content}>
        <Text style={styles.name}>{reward.name}</Text>

        {reward.partner && (
          <View style={styles.partnerRow}>
            <Ionicons name="storefront-outline" size={16} color="#6b7280" />
            <Text style={styles.partner}>{reward.partner.name}</Text>
          </View>
        )}

        {reward.category && (
          <View style={styles.categoryRow}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{reward.category}</Text>
            </View>
          </View>
        )}

        {reward.description && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Descrição</Text>
            <Text style={styles.description}>{reward.description}</Text>
          </Card>
        )}

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Informações</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Custo</Text>
            <View style={styles.pointsContainer}>
              <Text style={styles.points}>{formatPoints(reward.pointsCost)}</Text>
              <Text style={styles.pointsLabel}>pontos</Text>
            </View>
          </View>

          {reward.stock !== undefined && reward.stock !== null && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Estoque</Text>
              <Text style={styles.infoValue}>
                {reward.stock > 0 ? `${reward.stock} disponíveis` : 'Esgotado'}
              </Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Seu saldo</Text>
            <Text style={styles.infoValue}>{formatPoints(balance)} pontos</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Quantidade</Text>

          <View style={styles.quantityContainer}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => handleQuantityChange(-1)}
              disabled={quantity <= 1}
            >
              <Ionicons
                name="remove"
                size={24}
                color={quantity <= 1 ? '#d1d5db' : '#111827'}
              />
            </TouchableOpacity>

            <Text style={styles.quantityValue}>{quantity}</Text>

            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => handleQuantityChange(1)}
              disabled={!!reward.stock && quantity >= reward.stock}
            >
              <Ionicons
                name="add"
                size={24}
                color={
                  reward.stock && quantity >= reward.stock ? '#d1d5db' : '#111827'
                }
              />
            </TouchableOpacity>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <View style={styles.pointsContainer}>
              <Text style={styles.totalPoints}>{formatPoints(totalPoints)}</Text>
              <Text style={styles.pointsLabel}>pontos</Text>
            </View>
          </View>
        </Card>

        {!hasEnoughPoints && (
          <View style={styles.warningBox}>
            <Ionicons name="warning-outline" size={20} color="#f59e0b" />
            <Text style={styles.warningText}>
              Você não possui pontos suficientes para este resgate
            </Text>
          </View>
        )}

        <Button
          title="Resgatar Agora"
          onPress={handleRedeem}
          fullWidth
          size="large"
          disabled={!hasEnoughPoints || (!!reward.stock && reward.stock === 0)}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  backButton: {
    position: 'absolute',
    top: 48,
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 300,
  },
  imagePlaceholder: {
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  partner: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 4,
  },
  categoryRow: {
    marginBottom: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#dbeafe',
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  pointsContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  points: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10b981',
    marginRight: 4,
  },
  pointsLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  quantityButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginHorizontal: 32,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  totalPoints: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10b981',
    marginRight: 4,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#92400e',
    marginLeft: 8,
  },
});
