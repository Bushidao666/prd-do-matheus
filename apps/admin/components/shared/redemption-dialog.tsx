"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Reward } from "@/lib/api/rewards";
import { toast } from "sonner";

interface RedemptionDialogProps {
  reward: Reward | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (rewardId: string, quantity: number, notes?: string) => Promise<void>;
  currentBalance?: number;
}

export function RedemptionDialog({ reward, isOpen, onClose, onConfirm, currentBalance }: RedemptionDialogProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!reward) return null;

  const balance = currentBalance ?? 0;
  const totalCost = reward.pointsCost * quantity;
  const hasEnoughPoints = balance >= totalCost;
  const maxAffordable = Math.floor(balance / reward.pointsCost);
  const maxQuantity = reward.stock !== null && reward.stock !== undefined
    ? Math.min(reward.stock, maxAffordable)
    : maxAffordable;

  const handleConfirm = async () => {
    if (!hasEnoughPoints) {
      toast.error("Saldo insuficiente para este resgate");
      return;
    }

    setIsLoading(true);
    try {
      await onConfirm(reward.id, quantity, notes || undefined);
      toast.success("Resgate realizado com sucesso!");
      onClose();
      setQuantity(1);
      setNotes("");
    } catch (error: any) {
      toast.error(error.message || "Erro ao realizar resgate");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar Resgate</DialogTitle>
          <DialogDescription>Confirme os detalhes do seu resgate abaixo.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Recompensa</p>
            <p className="text-sm text-muted-foreground">{reward.name}</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="quantity">Quantidade</Label>
            <Input
              id="quantity"
              type="number"
              min={1}
              max={maxQuantity}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Math.min(maxQuantity, parseInt(e.target.value) || 1)))}
              disabled={isLoading}
            />
            {reward.stock !== null && (
              <p className="text-xs text-muted-foreground">Máximo: {reward.stock} disponíveis</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações (opcional)</Label>
            <Input
              id="notes"
              placeholder="Adicione observações sobre o resgate..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="rounded-lg border p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Custo unitário:</span>
              <span className="font-medium">{reward.pointsCost.toLocaleString("pt-BR")} pontos</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Quantidade:</span>
              <span className="font-medium">{quantity}</span>
            </div>
            <div className="flex justify-between border-t pt-2">
              <span className="font-semibold">Total:</span>
              <span className="font-bold text-primary">{totalCost.toLocaleString("pt-BR")} pontos</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Saldo atual:</span>
              <span className={hasEnoughPoints ? "text-green-600" : "text-red-600"}>
                {balance.toLocaleString("pt-BR")} pontos
              </span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="text-muted-foreground">Saldo após resgate:</span>
              <span>{(balance - totalCost).toLocaleString("pt-BR")} pontos</span>
            </div>
          </div>

          {!hasEnoughPoints && (
            <p className="text-sm text-red-600">Saldo insuficiente para este resgate.</p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm} disabled={!hasEnoughPoints || isLoading}>
            {isLoading ? "Processando..." : "Confirmar Resgate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
