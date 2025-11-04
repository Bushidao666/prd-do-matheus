"use client";

import { useState } from "react";
import { Redemption, approveRedemption } from "@/lib/api/redemptions";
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
import { Loader2Icon, CheckIcon } from "lucide-react";

interface ApproveDialogProps {
  redemption: Redemption | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ApproveDialog({
  redemption,
  open,
  onOpenChange,
  onSuccess
}: ApproveDialogProps) {
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleApprove = async () => {
    if (!redemption) return;

    setIsLoading(true);
    try {
      await approveRedemption(redemption.id, { notes: notes || undefined });
      toast.success("Resgate aprovado com sucesso!");
      onOpenChange(false);
      setNotes("");
      onSuccess?.();
    } catch (error) {
      console.error("Failed to approve redemption:", error);
      toast.error("Erro ao aprovar resgate");
    } finally {
      setIsLoading(false);
    }
  };

  if (!redemption) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Aprovar Resgate</DialogTitle>
          <DialogDescription>
            Confirme a aprovação do resgate abaixo.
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
            <Label htmlFor="notes">Observações (opcional)</Label>
            <Textarea
              id="notes"
              placeholder="Adicione observações sobre esta aprovação..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <div className="rounded-lg bg-green-50 dark:bg-green-950 p-3">
            <p className="text-sm text-green-800 dark:text-green-200">
              Ao aprovar, o status do resgate será atualizado e o parceiro poderá ser notificado.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleApprove} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                Aprovando...
              </>
            ) : (
              <>
                <CheckIcon className="mr-2 h-4 w-4" />
                Confirmar Aprovação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
