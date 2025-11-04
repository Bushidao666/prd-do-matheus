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
import { fetchRewards, type Reward, type RewardStatus } from "@/lib/api/rewards";
import { fetchPartners, type Partner } from "@/lib/api/partners";
import { PlusIcon, SearchIcon, GiftIcon, Edit2Icon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { RewardCreateDialog } from "@/components/rewards/reward-create-dialog";
import { RewardEditDialog } from "@/components/rewards/reward-edit-dialog";
import { RewardDeleteDialog } from "@/components/rewards/reward-delete-dialog";
import { useDebounce } from "@/hooks/use-debounce";

export default function RewardsPage() {
  const { user } = useAuth();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [partnerFilter, setPartnerFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);

  const PAGE_SIZE = 20;

  async function loadData() {
    if (!user || user.role !== "ADMIN") {
      toast.error("Acesso negado. Apenas administradores podem acessar esta página.");
      return;
    }

    setIsLoading(true);
    try {
      const [rewardsData, partnersData] = await Promise.all([
        fetchRewards({
          status: statusFilter !== "all" ? (statusFilter as RewardStatus) : undefined,
          partnerId: partnerFilter !== "all" ? partnerFilter : undefined,
          search: debouncedSearchTerm || undefined,
          page: currentPage,
          pageSize: PAGE_SIZE
        }),
        fetchPartners({ status: "ACTIVE" })
      ]);

      setRewards(rewardsData.data);
      setPartners(partnersData.data);
      setTotalPages(rewardsData.meta.totalPages);
    } catch (error) {
      console.error("Failed to load rewards:", error);
      toast.error("Erro ao carregar recompensas");
    } finally {
      setIsLoading(false);
    }
  }

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  useEffect(() => {
    loadData();
  }, [user, statusFilter, partnerFilter, debouncedSearchTerm, currentPage]);

  function handleEdit(reward: Reward) {
    setSelectedReward(reward);
    setEditDialogOpen(true);
  }

  function handleDelete(reward: Reward) {
    setSelectedReward(reward);
    setDeleteDialogOpen(true);
  }

  function handleSuccess() {
    loadData();
  }

  const getStatusBadgeVariant = (status: RewardStatus) => {
    switch (status) {
      case "ACTIVE":
        return "success";
      case "INACTIVE":
        return "muted";
      case "OUT_OF_STOCK":
        return "warning";
      case "ARCHIVED":
        return "outline";
      default:
        return "secondary";
    }
  };

  const getPartnerName = (partnerId: string) => {
    const partner = partners.find((p) => p.id === partnerId);
    return partner?.name || partnerId;
  };

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Gerenciar Recompensas</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie recompensas e suas informações.
          </p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <PlusIcon className="mr-2 h-4 w-4" />
          Nova Recompensa
        </Button>
      </header>

      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou descrição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={partnerFilter} onValueChange={setPartnerFilter}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="Parceiro" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos parceiros</SelectItem>
            {partners.map((partner) => (
              <SelectItem key={partner.id} value={partner.id}>
                {partner.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full md:w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos status</SelectItem>
            <SelectItem value="ACTIVE">Ativo</SelectItem>
            <SelectItem value="INACTIVE">Inativo</SelectItem>
            <SelectItem value="OUT_OF_STOCK">Esgotado</SelectItem>
            <SelectItem value="ARCHIVED">Arquivado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Recompensa</TableHead>
              <TableHead>Parceiro</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Custo</TableHead>
              <TableHead>Estoque</TableHead>
              <TableHead>Status</TableHead>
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
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                </TableRow>
              ))
            ) : rewards.length > 0 ? (
              rewards.map((reward) => (
                <TableRow key={reward.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                        <GiftIcon className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium">{reward.name}</p>
                        {reward.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {reward.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {getPartnerName(reward.partnerId)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {reward.category ? (
                      <Badge variant="outline">{reward.category}</Badge>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="font-semibold text-primary">
                      {reward.pointsCost.toLocaleString("pt-BR")}
                    </span>
                    <span className="ml-1 text-xs text-muted-foreground">pts</span>
                  </TableCell>
                  <TableCell className="text-sm">
                    {reward.stock !== null ? reward.stock : "Ilimitado"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(reward.status) as any}>
                      {reward.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(reward)}>
                        <Edit2Icon className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(reward)}>
                        <Trash2Icon className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-32 text-center">
                  <p className="text-sm text-muted-foreground">Nenhuma recompensa encontrada</p>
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

      <RewardCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSuccess={handleSuccess}
      />

      <RewardEditDialog
        rewardId={selectedReward?.id || null}
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        onSuccess={handleSuccess}
      />

      <RewardDeleteDialog
        reward={selectedReward}
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onSuccess={handleSuccess}
      />
    </section>
  );
}
