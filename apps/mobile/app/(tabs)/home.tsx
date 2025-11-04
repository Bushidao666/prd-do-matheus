import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { ledgerApi } from '@/api/ledger';
import { BalanceCard } from '@/components/BalanceCard';
import { TransactionRow } from '@/components/TransactionRow';
import { Loading } from '@/components/Loading';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/Button';
import { LedgerEntry } from '@/types';
import { handleApiError } from '@/api/client';

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      const [balanceData, transactionsData] = await Promise.all([
        ledgerApi.getBalance(user.id),
        ledgerApi.getRecentTransactions(user.id),
      ]);

      setBalance(balanceData);
      setRecentTransactions(transactionsData);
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
    loadData();
  };

  if (loading) {
    return <Loading />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Olá, {user?.name?.split(' ')[0]}!</Text>
        <Text style={styles.subtitle}>Veja seu saldo e atividades recentes</Text>
      </View>

      <BalanceCard balance={balance} />

      <View style={styles.quickActions}>
        <Button
          title="Ver Catálogo"
          onPress={() => router.push('/(tabs)/catalog')}
          size="medium"
          style={styles.actionButton}
        />
        <Button
          title="Ver Histórico"
          onPress={() => router.push('/(tabs)/history')}
          variant="outline"
          size="medium"
          style={styles.actionButton}
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Atividades Recentes</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
            <Text style={styles.seeAll}>Ver todas</Text>
          </TouchableOpacity>
        </View>

        {recentTransactions.length === 0 ? (
          <EmptyState
            message="Nenhuma atividade ainda"
            description="Suas transações aparecerão aqui"
          />
        ) : (
          recentTransactions.map((transaction) => (
            <TransactionRow key={transaction.id} transaction={transaction} />
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  seeAll: {
    fontSize: 14,
    color: '#10b981',
    fontWeight: '600',
  },
});
