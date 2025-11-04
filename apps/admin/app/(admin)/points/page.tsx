"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { fetchUsers, User, UserRole, fetchUserBalance } from "@/lib/api/users";
import {
  SearchIcon,
  CoinsIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  EditIcon,
  HistoryIcon
} from "lucide-react";
import { toast } from "sonner";
import { PointsAdjustmentDialog } from "@/components/ledger/points-adjustment-dialog";

export default function PointsManagementPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [userBalances, setUserBalances] = useState<Record<string, number>>({});

  // Dialog states
  const [adjustDialogOpen, setAdjustDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | undefined>(undefined);

  const PAGE_SIZE = 20;

  const loadUsers = async () => {
    if (!user || user.role !== "ADMIN") {
      toast.error("Acesso negado. Apenas administradores podem acessar esta página.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await fetchUsers({
        role: roleFilter !== "all" ? (roleFilter as UserRole) : undefined,
        search: searchTerm || undefined,
        page: currentPage,
        pageSize: PAGE_SIZE
      });

      setUsers(data.data);
      setTotalPages(data.meta.totalPages);

      // Load balances for all users
      const balances: Record<string, number> = {};
      await Promise.all(
        data.data.map(async (u) => {
          try {
            const balanceData = await fetchUserBalance(u.id);
            balances[u.id] = balanceData.balance;
          } catch (error) {
            balances[u.id] = 0;
          }
        })
      );
      setUserBalances(balances);
    } catch (error) {
      console.error("Failed to load users:", error);
      toast.error("Erro ao carregar usuários");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [user, roleFilter, searchTerm, currentPage]);

  const handleAdjustPoints = (userId: string) => {
    setSelectedUserId(userId);
    setAdjustDialogOpen(true);
  };

  const handleDialogSuccess = () => {
    loadUsers();
  };

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Gestão de Pontos</h1>
          <p className="text-sm text-muted-foreground">
            Visualize e ajuste pontos dos usuários manualmente.
          </p>
        </div>
        <Button onClick={() => {
          setSelectedUserId(undefined);
          setAdjustDialogOpen(true);
        }}>
          <CoinsIcon className="mr-2 h-4 w-4" />
          Ajustar Pontos
        </Button>
      </header>

      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome, email ou CPF..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Função" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas funções</SelectItem>
            <SelectItem value="MEMBER">Membro</SelectItem>
            <SelectItem value="PARTNER">Parceiro</SelectItem>
            <SelectItem value="ADMIN">Administrador</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuário</TableHead>
              <TableHead>CPF</TableHead>
              <TableHead>Função</TableHead>
              <TableHead>Saldo Atual</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-48" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                </TableRow>
              ))
            ) : users.length > 0 ? (
              users.map((user) => {
                const balance = userBalances[user.id] ?? 0;
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{user.name}</p>
                        {user.email && (
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{user.cpf}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {user.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <CoinsIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold">{balance}</span>
                        <span className="text-sm text-muted-foreground">pontos</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAdjustPoints(user.id)}
                        >
                          <EditIcon className="mr-2 h-4 w-4" />
                          Ajustar
                        </Button>
                        <Button variant="ghost" size="sm" disabled>
                          <HistoryIcon className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-32 text-center">
                  <p className="text-sm text-muted-foreground">Nenhum usuário encontrado</p>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Página {currentPage} de {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Próxima
            </Button>
          </div>
        </div>
      )}

      {/* Points Adjustment Dialog */}
      <PointsAdjustmentDialog
        open={adjustDialogOpen}
        onOpenChange={setAdjustDialogOpen}
        preselectedUserId={selectedUserId}
        onSuccess={handleDialogSuccess}
      />
    </section>
  );
}
