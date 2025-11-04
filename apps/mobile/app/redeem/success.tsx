import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { Ionicons } from '@expo/vector-icons';

export default function RedeemSuccessScreen() {
  const router = useRouter();
  const { redemptionId } = useLocalSearchParams<{ redemptionId: string }>();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="checkmark-circle" size={120} color="#10b981" />
        </View>

        <Text style={styles.title}>Resgate Realizado!</Text>

        <Text style={styles.message}>
          Seu pedido foi recebido com sucesso e está sendo processado.
        </Text>

        <Text style={styles.submessage}>
          Em breve você receberá uma confirmação e as instruções para retirar
          sua recompensa.
        </Text>

        {redemptionId && (
          <View style={styles.codeContainer}>
            <Text style={styles.codeLabel}>Código do pedido:</Text>
            <Text style={styles.code}>{redemptionId.substring(0, 8).toUpperCase()}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <Button
            title="Ver Meus Resgates"
            onPress={() => {
              router.replace('/(tabs)/redemptions');
            }}
            fullWidth
            size="large"
          />

          <Button
            title="Voltar ao Catálogo"
            onPress={() => {
              router.replace('/(tabs)/catalog');
            }}
            variant="outline"
            fullWidth
            size="large"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconContainer: {
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 16,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 24,
  },
  submessage: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 20,
  },
  codeContainer: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
    borderWidth: 2,
    borderColor: '#10b981',
    borderStyle: 'dashed',
  },
  codeLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
    textAlign: 'center',
  },
  code: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10b981',
    textAlign: 'center',
    letterSpacing: 2,
  },
  actions: {
    width: '100%',
    gap: 12,
  },
});
