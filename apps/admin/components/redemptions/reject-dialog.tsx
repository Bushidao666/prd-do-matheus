"use client";

import { useState } from "react";
import { Redemption, rejectRedemption } from "@/lib/api/redemptions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2Icon, XIcon, AlertTriangleIcon } from "lucide-react";

interface RejectDialogProps {
  redemption: Redemption | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function RejectDialog({
  redemption,
  open,
  onOpenChange,
  onSuccess
}: RejectDialogProps) {
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleReject = async () => {
    if (!redemption) return;

    if (!reason.trim()) {
      toast.error("Por favor, informe o motivo da rejeição");
      return;
    }

    if (reason.trim().length < 10) {
      toast.error("O motivo deve ter pelo menos 10 caracteres");
      return;
    }

    setIsLoading(true);
    try {
      await rejectRedemption(redemption.id, { reason: reason.trim() });
      toast.success("Resgate rejeitado com sucesso!");
      onOpenChange(false);
      setReason("");
      onSuccess?.();
    } catch (error) {
      console.error("Failed to reject redemption:", error);
      toast.error("Erro ao rejeitar resgate");
    } finally {
      setIsLoading(false);
    }
  };

  if (!redemption) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Rejeitar Resgate</DialogTitle>
          <DialogDescription>
            Informe o motivo da rejeição do resgate.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border p-4 space-y-2">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium">Recompensa</p>
                <p className="text-sm text-muted-foreground">{redemption.reward.name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">Quantidade</p>
                <p className="text-sm text-muted-foreground">{redemption.quantity}x</p>
              </div>
            </div>
            <div className="flex items-start justify-between pt-2 border-t">
              <div className="space-y-1">
                <p className="text-sm font-medium">Usuário</p>
                <p className="text-sm text-muted-foreground">
                  {redemption.user?.name || "N/A"}
                </p>
                {redemption.user?.email && (
                  <p className="text-xs text-muted-foreground">{redemption.user.email}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-sm font-medium">Pontos</p>
                <p className="text-sm text-muted-foreground">{redemption.totalPoints}</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">
              Motivo da Rejeição <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              placeholder="Motivo da rejeição (será enviado ao usuário)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              className={reason.trim() && reason.trim().length < 10 ? "border-destructive" : ""}
            />
            <p className="text-xs text-muted-foreground">
              Mínimo 10 caracteres ({reason.length}/10)
            </p>
          </div>

          <div className="rounded-lg bg-yellow-50 dark:bg-yellow-950 p-3 flex gap-2">
            <AlertTriangleIcon className="h-5 w-5 text-yellow-800 dark:text-yellow-200 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Atenção
              </p>
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                Os pontos serão reembolsados ao usuário e ele será notificado do motivo da rejeição.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={handleReject}
            disabled={isLoading || !reason.trim() || reason.trim().length < 10}
          >
            {isLoading ? (
              <>
                <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                Rejeitando...
              </>
            ) : (
              <>
                <XIcon className="mr-2 h-4 w-4" />
                Confirmar Rejeição
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
