import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { redemptionsApi } from '@/api/redemptions';
import { RedemptionCard } from '@/components/RedemptionCard';
import { Loading } from '@/components/Loading';
import { EmptyState } from '@/components/EmptyState';
import { Redemption } from '@/types';
import { handleApiError } from '@/api/client';

type FilterStatus = 'ALL' | 'REQUESTED' | 'APPROVED' | 'DISPATCHED';

export default function RedemptionsScreen() {
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterStatus>('ALL');

  useEffect(() => {
    loadRedemptions();
  }, [filter]);

  const loadRedemptions = async () => {
    try {
      const response = await redemptionsApi.getMyRedemptions(
        filter !== 'ALL' ? { status: filter } : {}
      );
      setRedemptions(response.data);
    } catch (error) {
      const message = handleApiError(error);
      Alert.alert('Erro', message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadRedemptions();
  };

  const filters: { label: string; value: FilterStatus }[] = [
    { label: 'Todos', value: 'ALL' },
    { label: 'Solicitados', value: 'REQUESTED' },
    { label: 'Aprovados', value: 'APPROVED' },
    { label: 'Enviados', value: 'DISPATCHED' },
  ];

  if (loading) {
    return <Loading />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterContainer}>
        {filters.map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[
              styles.filterButton,
              filter === item.value && styles.filterButtonActive,
            ]}
            onPress={() => setFilter(item.value)}
          >
            <Text
              style={[
                styles.filterText,
                filter === item.value && styles.filterTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={redemptions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RedemptionCard redemption={item} />}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <EmptyState
            message="Nenhum resgate encontrado"
            description="Suas recompensas resgatadas aparecerão aqui"
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  filterContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterButtonActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
});
