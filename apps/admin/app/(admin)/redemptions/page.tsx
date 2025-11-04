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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAdminRedemptions,
  Redemption,
  RedemptionStatus
} from "@/lib/api/redemptions";
import {
  SearchIcon,
  MoreVerticalIcon,
  CheckIcon,
  XIcon,
  SendIcon,
  EyeIcon,
  PackageIcon
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ApproveDialog } from "@/components/redemptions/approve-dialog";
import { RejectDialog } from "@/components/redemptions/reject-dialog";
import { DispatchDialog } from "@/components/redemptions/dispatch-dialog";
import { DetailModal } from "@/components/redemptions/detail-modal";

export default function RedemptionsPage() {
  const { user } = useAuth();
  const [redemptions, setRedemptions] = useState<Redemption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Dialog states
  const [selectedRedemption, setSelectedRedemption] = useState<Redemption | null>(null);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [dispatchDialogOpen, setDispatchDialogOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const PAGE_SIZE = 20;

  const loadRedemptions = async () => {
    if (!user || user.role !== "ADMIN") {
      toast.error("Acesso negado. Apenas administradores podem acessar esta página.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await getAdminRedemptions({
        status: statusFilter !== "all" ? (statusFilter as RedemptionStatus) : undefined,
        search: searchTerm || undefined,
        page: currentPage,
        pageSize: PAGE_SIZE
      });

      setRedemptions(data.data);
      // Fixed: Changed from pageCount to totalPages for consistency with Zod schemas
      setTotalPages(data.meta.totalPages || 1);
    } catch (error) {
      console.error("Failed to load redemptions:", error);
      toast.error("Erro ao carregar resgates");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRedemptions();
  }, [user, statusFilter, searchTerm, currentPage]);

  const getStatusBadgeVariant = (status: RedemptionStatus) => {
    switch (status) {
      case "REQUESTED":
        return "warning";
      case "APPROVED":
        return "default";
      case "REJECTED":
        return "destructive";
      case "CANCELLED":
        return "muted";
      case "DISPATCHED":
        return "success";
      default:
        return "secondary";
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy HH:mm", { locale: ptBR });
    } catch {
      return dateString;
    }
  };

  const handleApprove = (redemption: Redemption) => {
    setSelectedRedemption(redemption);
    setApproveDialogOpen(true);
  };

  const handleReject = (redemption: Redemption) => {
    setSelectedRedemption(redemption);
    setRejectDialogOpen(true);
  };

  const handleDispatch = (redemption: Redemption) => {
    setSelectedRedemption(redemption);
    setDispatchDialogOpen(true);
  };

  const handleViewDetails = (redemption: Redemption) => {
    setSelectedRedemption(redemption);
    setDetailModalOpen(true);
  };

  const handleDialogSuccess = () => {
    loadRedemptions();
  };

  return (
    <section className="flex flex-col gap-6">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">Gerenciar Resgates</h1>
          <p className="text-sm text-muted-foreground">
            Gerencie resgates de recompensas: aprovar, rejeitar e despachar.
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por usuário ou ID do resgate..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="REQUESTED">Solicitado</SelectItem>
            <SelectItem value="APPROVED">Aprovado</SelectItem>
            <SelectItem value="REJECTED">Rejeitado</SelectItem>
            <SelectItem value="CANCELLED">Cancelado</SelectItem>
            <SelectItem value="DISPATCHED">Despachado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Usuário</TableHead>
              <TableHead>Recompensa</TableHead>
              <TableHead>Quantidade</TableHead>
              <TableHead>Pontos</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-16" /></TableCell>
                </TableRow>
              ))
            ) : redemptions.length > 0 ? (
              redemptions.map((redemption) => (
                <TableRow key={redemption.id}>
                  <TableCell className="font-mono text-xs">
                    {redemption.id.substring(0, 8)}...
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-sm">{redemption.user?.name || "N/A"}</p>
                      {redemption.user?.email && (
                        <p className="text-xs text-muted-foreground">{redemption.user.email}</p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded bg-muted">
                        <PackageIcon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{redemption.reward.name}</p>
                        {redemption.partner && (
                          <p className="text-xs text-muted-foreground">{redemption.partner.name}</p>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{redemption.quantity}x</TableCell>
                  <TableCell className="text-sm font-medium">{redemption.totalPoints}</TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(redemption.status) as any}>
                      {redemption.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {formatDate(redemption.requestedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVerticalIcon className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleViewDetails(redemption)}>
                          <EyeIcon className="mr-2 h-4 w-4" />
                          Ver Detalhes
                        </DropdownMenuItem>
                        {redemption.status === "REQUESTED" && (
                          <>
                            <DropdownMenuItem onClick={() => handleApprove(redemption)}>
                              <CheckIcon className="mr-2 h-4 w-4" />
                              Aprovar
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleReject(redemption)}>
                              <XIcon className="mr-2 h-4 w-4" />
                              Rejeitar
                            </DropdownMenuItem>
                          </>
                        )}
                        {redemption.status === "APPROVED" && (
                          <DropdownMenuItem onClick={() => handleDispatch(redemption)}>
                            <SendIcon className="mr-2 h-4 w-4" />
                            Despachar
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="h-32 text-center">
                  <p className="text-sm text-muted-foreground">Nenhum resgate encontrado</p>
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

      {/* Dialogs */}
      <ApproveDialog
        redemption={selectedRedemption}
        open={approveDialogOpen}
        onOpenChange={setApproveDialogOpen}
        onSuccess={handleDialogSuccess}
      />
      <RejectDialog
        redemption={selectedRedemption}
        open={rejectDialogOpen}
        onOpenChange={setRejectDialogOpen}
        onSuccess={handleDialogSuccess}
      />
      <DispatchDialog
        redemption={selectedRedemption}
        open={dispatchDialogOpen}
        onOpenChange={setDispatchDialogOpen}
        onSuccess={handleDialogSuccess}
      />
      <DetailModal
        redemption={selectedRedemption}
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
      />
    </section>
  );
}
