import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { rewardsApi } from '@/api/rewards';
import { ledgerApi } from '@/api/ledger';
import { redemptionsApi } from '@/api/redemptions';
import { Loading } from '@/components/Loading';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Reward } from '@/types';
import { formatPoints } from '@/utils/formatters';
import { handleApiError } from '@/api/client';
import { Ionicons } from '@expo/vector-icons';

export default function RedeemConfirmScreen() {
  const router = useRouter();
  const { rewardId, quantity: quantityParam } = useLocalSearchParams<{
    rewardId: string;
    quantity: string;
  }>();
  const { user } = useAuth();
  const [reward, setReward] = useState<Reward | null>(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [redeeming, setRedeeming] = useState(false);

  const quantity = parseInt(quantityParam || '1', 10);

  useEffect(() => {
    loadData();
  }, [rewardId, user]);

  const loadData = async () => {
    if (!rewardId || !user) return;

    try {
      const [rewardData, balanceData] = await Promise.all([
        rewardsApi.getReward(rewardId),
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

  const handleConfirm = async () => {
    if (!reward) return;

    try {
      setRedeeming(true);

      const response = await redemptionsApi.createRedemption({
        rewardId: reward.id,
        quantity,
      });

      // Navigate to success screen
      router.replace({
        pathname: '/redeem/success',
        params: {
          redemptionId: response.redemption.id,
        },
      });
    } catch (error) {
      const message = handleApiError(error);
      Alert.alert('Erro ao resgatar', message);
    } finally {
      setRedeeming(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  if (!reward) {
    return null;
  }

  const totalPoints = reward.pointsCost * quantity;
  const newBalance = balance - totalPoints;

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#111827" />
      </TouchableOpacity>

      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Confirmar Resgate</Text>
          <Text style={styles.subtitle}>
            Revise as informações antes de confirmar
          </Text>
        </View>

        <Card style={styles.rewardCard}>
          {reward.imageUrl ? (
            <Image
              source={{ uri: reward.imageUrl }}
              style={styles.rewardImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.rewardImage, styles.imagePlaceholder]}>
              <Ionicons name="image-outline" size={48} color="#9ca3af" />
            </View>
          )}

          <View style={styles.rewardInfo}>
            <Text style={styles.rewardName}>{reward.name}</Text>
            {reward.partner && (
              <Text style={styles.rewardPartner}>{reward.partner.name}</Text>
            )}
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Resumo do Resgate</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Quantidade</Text>
            <Text style={styles.infoValue}>{quantity}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Pontos por unidade</Text>
            <Text style={styles.infoValue}>{formatPoints(reward.pointsCost)}</Text>
          </View>

          <View style={[styles.infoRow, styles.totalRow]}>
            <Text style={styles.totalLabel}>Total de Pontos</Text>
            <Text style={styles.totalValue}>{formatPoints(totalPoints)}</Text>
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Seu Saldo</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Saldo Atual</Text>
            <Text style={styles.infoValue}>{formatPoints(balance)} pontos</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Após o Resgate</Text>
            <Text style={[styles.infoValue, styles.newBalance]}>
              {formatPoints(newBalance)} pontos
            </Text>
          </View>
        </Card>

        <View style={styles.actions}>
          <Button
            title="Cancelar"
            onPress={() => router.back()}
            variant="outline"
            fullWidth
            style={styles.button}
          />
          <Button
            title="Confirmar Resgate"
            onPress={handleConfirm}
            loading={redeeming}
            fullWidth
            style={styles.button}
          />
        </View>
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
  content: {
    padding: 16,
    paddingTop: 80,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  rewardCard: {
    marginBottom: 16,
  },
  rewardImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
    marginBottom: 12,
  },
  imagePlaceholder: {
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardInfo: {
    alignItems: 'center',
  },
  rewardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 4,
  },
  rewardPartner: {
    fontSize: 14,
    color: '#6b7280',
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
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  totalRow: {
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 2,
    borderBottomWidth: 0,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10b981',
  },
  newBalance: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  button: {
    marginBottom: 0,
  },
});
