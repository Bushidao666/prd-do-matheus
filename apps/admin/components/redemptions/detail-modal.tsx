"use client";

import { Redemption, RedemptionStatus } from "@/lib/api/redemptions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  PackageIcon,
  UserIcon,
  CoinsIcon,
  CalendarIcon,
  MessageSquareIcon,
  MailIcon,
  CheckCircle2Icon,
  XCircleIcon,
  ClockIcon,
  TruckIcon
} from "lucide-react";

interface DetailModalProps {
  redemption: Redemption | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DetailModal({ redemption, open, onOpenChange }: DetailModalProps) {
  if (!redemption) return null;

  const getStatusBadgeVariant = (status: RedemptionStatus) => {
    switch (status) {
      case "REQUESTED":
        return "secondary";
      case "APPROVED":
        return "default";
      case "REJECTED":
        return "destructive";
      case "CANCELLED":
        return "outline";
      case "DISPATCHED":
        return "default";
      default:
        return "secondary";
    }
  };

  const getStatusIcon = (status: RedemptionStatus) => {
    switch (status) {
      case "REQUESTED":
        return <ClockIcon className="h-4 w-4" />;
      case "APPROVED":
        return <CheckCircle2Icon className="h-4 w-4" />;
      case "REJECTED":
        return <XCircleIcon className="h-4 w-4" />;
      case "CANCELLED":
        return <XCircleIcon className="h-4 w-4" />;
      case "DISPATCHED":
        return <TruckIcon className="h-4 w-4" />;
      default:
        return <ClockIcon className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
    } catch {
      return dateString;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Detalhes do Resgate</DialogTitle>
          <DialogDescription>ID: {redemption.id}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Status */}
          <div className="flex items-center gap-2">
            <Badge variant={getStatusBadgeVariant(redemption.status)} className="gap-1">
              {getStatusIcon(redemption.status)}
              {redemption.status}
            </Badge>
          </div>

          {/* Reward Info */}
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <PackageIcon className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Recompensa</p>
                <p className="text-base font-semibold">{redemption.reward.name}</p>
                {redemption.partner && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Parceiro: {redemption.partner.name}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-3 border-t">
              <div>
                <p className="text-xs text-muted-foreground">Quantidade</p>
                <p className="text-sm font-medium">{redemption.quantity}x</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Custo Unitário</p>
                <p className="text-sm font-medium">{redemption.reward.pointsCost} pontos</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-muted-foreground">Total de Pontos</p>
                <p className="text-lg font-semibold">{redemption.totalPoints} pontos</p>
              </div>
            </div>
          </div>

          {/* User Info */}
          <div className="rounded-lg border p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900">
                <UserIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Usuário</p>
                <p className="text-base font-semibold">{redemption.user?.name || "N/A"}</p>
                {redemption.user?.email && (
                  <p className="text-xs text-muted-foreground mt-1">{redemption.user.email}</p>
                )}
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-lg border p-4 space-y-3">
            <p className="text-sm font-medium flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Histórico de Status
            </p>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                  <ClockIcon className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1 pt-0.5">
                  <p className="text-sm font-medium">Solicitado</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(redemption.requestedAt)}
                  </p>
                </div>
              </div>

              {redemption.approvedAt && (
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                    <CheckCircle2Icon className="h-3 w-3 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="flex-1 pt-0.5">
                    <p className="text-sm font-medium">Aprovado</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(redemption.approvedAt)}
                    </p>
                  </div>
                </div>
              )}

              {redemption.dispatchedAt && (
                <div className="flex items-start gap-3">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900">
                    <TruckIcon className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1 pt-0.5">
                    <p className="text-sm font-medium">Despachado</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(redemption.dispatchedAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          {redemption.notes && (
            <div className="rounded-lg border p-4 space-y-2">
              <p className="text-sm font-medium">Observações</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                {redemption.notes}
              </p>
            </div>
          )}

          {/* Dispatch Info */}
          {redemption.dispatch && (
            <div className="rounded-lg border p-4 space-y-2">
              <p className="text-sm font-medium">Informações de Despacho</p>
              <div className="flex items-center gap-2">
                {redemption.dispatch.channel === "WHATSAPP" && (
                  <MessageSquareIcon className="h-4 w-4 text-muted-foreground" />
                )}
                {redemption.dispatch.channel === "EMAIL" && (
                  <MailIcon className="h-4 w-4 text-muted-foreground" />
                )}
                <p className="text-sm text-muted-foreground">
                  Canal: {redemption.dispatch.channel}
                </p>
              </div>
            </div>
          )}

          {/* Partner Contact */}
          {redemption.partner && (
            <div className="rounded-lg border p-4 space-y-2">
              <p className="text-sm font-medium">Contato do Parceiro</p>
              <div className="space-y-1">
                {redemption.partner.whatsapp && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MessageSquareIcon className="h-3 w-3" />
                    WhatsApp: {redemption.partner.whatsapp}
                  </p>
                )}
                {redemption.partner.email && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MailIcon className="h-3 w-3" />
                    Email: {redemption.partner.email}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
