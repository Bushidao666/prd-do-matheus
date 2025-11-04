"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminRedemptions } from "@/lib/api/redemptions";
import { fetchUsers } from "@/lib/api/users";
import { toast } from "sonner";
import {
  PackageIcon,
  UsersIcon,
  CoinsIcon,
  ClockIcon,
  TrendingUpIcon,
  ArrowRightIcon
} from "lucide-react";
import Link from "next/link";

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [metrics, setMetrics] = useState({
    pendingRedemptions: 0,
    totalUsers: 0,
    activeMembers: 0
  });

  useEffect(() => {
    async function loadMetrics() {
      if (!user || user.role !== "ADMIN") {
        return;
      }

      setIsLoading(true);
      try {
        // Load pending redemptions
        const redemptionsData = await getAdminRedemptions({
          status: "REQUESTED",
          pageSize: 1
        });

        // Load users
        const usersData = await fetchUsers({
          pageSize: 1
        });

        // Load active members
        const membersData = await fetchUsers({
          role: "MEMBER",
          status: "ACTIVE",
          pageSize: 1
        });

        setMetrics({
          pendingRedemptions: redemptionsData.meta.total || 0,
          totalUsers: usersData.meta.total || 0,
          activeMembers: membersData.meta.total || 0
        });
      } catch (error) {
        console.error("Failed to load metrics:", error);
        toast.error("Erro ao carregar métricas");
      } finally {
        setIsLoading(false);
      }
    }

    loadMetrics();
  }, [user]);

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Administração</h1>
        <p className="text-sm text-muted-foreground">
          Ferramentas para configurar parceiros, recompensas e operações do programa.
        </p>
      </header>

      {/* Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Pending Redemptions Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resgates Pendentes</CardTitle>
            <ClockIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <>
                <div className="text-2xl font-bold">{metrics.pendingRedemptions}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Aguardando aprovação
                </p>
                <Link href="/redemptions?status=REQUESTED">
                  <Button variant="link" size="sm" className="mt-2 px-0">
                    Ver todos
                    <ArrowRightIcon className="ml-1 h-3 w-3" />
                  </Button>
                </Link>
              </>
            )}
          </CardContent>
        </Card>

        {/* Total Users Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
            <UsersIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <>
                <div className="text-2xl font-bold">{metrics.totalUsers}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Todos os usuários cadastrados
                </p>
                <Link href="/users">
                  <Button variant="link" size="sm" className="mt-2 px-0">
                    Gerenciar
                    <ArrowRightIcon className="ml-1 h-3 w-3" />
                  </Button>
                </Link>
              </>
            )}
          </CardContent>
        </Card>

        {/* Active Members Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Membros Ativos</CardTitle>
            <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <>
                <div className="text-2xl font-bold">{metrics.activeMembers}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Participantes do programa
                </p>
                <Link href="/users?role=MEMBER&status=ACTIVE">
                  <Button variant="link" size="sm" className="mt-2 px-0">
                    Ver detalhes
                    <ArrowRightIcon className="ml-1 h-3 w-3" />
                  </Button>
                </Link>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Ações Rápidas</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/redemptions">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <PackageIcon className="h-4 w-4" />
                  Gerenciar Resgates
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Aprovar, rejeitar e despachar resgates
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/points">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <CoinsIcon className="h-4 w-4" />
                  Gestão de Pontos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Ajustar pontos manualmente
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/users">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <UsersIcon className="h-4 w-4" />
                  Gerenciar Usuários
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Criar e editar usuários
                </p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/rewards">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <PackageIcon className="h-4 w-4" />
                  Recompensas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  Gerenciar catálogo de prêmios
                </p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </section>
  );
}
