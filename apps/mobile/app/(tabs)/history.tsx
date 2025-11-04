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
import { useAuth } from '@/contexts/AuthContext';
import { ledgerApi } from '@/api/ledger';
import { TransactionRow } from '@/components/TransactionRow';
import { Loading } from '@/components/Loading';
import { EmptyState } from '@/components/EmptyState';
import { LedgerEntry, LedgerEntryType } from '@/types';
import { handleApiError } from '@/api/client';

type FilterType = 'ALL' | 'EARN' | 'REDEEM';

export default function HistoryScreen() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('ALL');

  useEffect(() => {
    loadTransactions();
  }, [user, filter]);

  const loadTransactions = async () => {
    if (!user) return;

    try {
      const response = await ledgerApi.getLedger(user.id, {
        limit: 50,
        order: 'desc',
      });

      let filteredTransactions = response.entries || [];

      if (filter !== 'ALL') {
        filteredTransactions = filteredTransactions.filter(
          (t) => t.type === filter
        );
      }

      setTransactions(filteredTransactions);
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
    loadTransactions();
  };

  const filters: { label: string; value: FilterType }[] = [
    { label: 'Todos', value: 'ALL' },
    { label: 'Ganhos', value: 'EARN' },
    { label: 'Resgates', value: 'REDEEM' },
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
        data={transactions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <TransactionRow transaction={item} />}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <EmptyState
            message="Nenhuma transação encontrada"
            description="Seu histórico de pontos aparecerá aqui"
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
