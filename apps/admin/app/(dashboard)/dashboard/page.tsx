"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { BalanceCard } from "@/components/shared/balance-card";
import { TransactionRow } from "@/components/shared/transaction-row";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchUserBalance, fetchUserLedger, type LedgerEntry } from "@/lib/api/users";
import { TrendingUpIcon, TrendingDownIcon, ActivityIcon } from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<number | undefined>();
  const [recentTransactions, setRecentTransactions] = useState<LedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      if (!user) return;

      setIsLoading(true);
      try {
        const [balanceData, ledgerData] = await Promise.all([
          fetchUserBalance(user.id),
          fetchUserLedger(user.id, { limit: 5, order: "desc" })
        ]);

        setBalance(balanceData.balance);
        setRecentTransactions(ledgerData.entries);
      } catch (error) {
        console.error("Failed to load dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [user]);

  // Calculate stats from transactions
  const totalEarned = recentTransactions
    .filter((t) => t.type === "EARN")
    .reduce((sum, t) => sum + t.points, 0);

  const totalRedeemed = recentTransactions
    .filter((t) => t.type === "REDEEM")
    .reduce((sum, t) => sum + Math.abs(t.points), 0);

  return (
    <section className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral do seu programa de fidelidade.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <BalanceCard balance={balance} isLoading={isLoading} />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <TrendingUpIcon className="h-4 w-4 text-success" />
              Ganhos Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-10 w-32" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-success">+{totalEarned.toLocaleString("pt-BR")}</span>
                <span className="text-sm text-muted-foreground">pontos</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <TrendingDownIcon className="h-4 w-4 text-destructive" />
              Resgates Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-10 w-32" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-destructive">-{totalRedeemed.toLocaleString("pt-BR")}</span>
                <span className="text-sm text-muted-foreground">pontos</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ActivityIcon className="h-5 w-5 text-primary" />
            Transações Recentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recentTransactions.length > 0 ? (
            <div className="space-y-2">
              {recentTransactions.map((entry) => (
                <TransactionRow key={entry.id} entry={entry} />
              ))}
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center rounded-lg border border-dashed">
              <p className="text-sm text-muted-foreground">Nenhuma transação recente</p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
