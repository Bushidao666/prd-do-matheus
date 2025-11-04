"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deletePartner, type Partner } from "@/lib/api/partners";
import { toast } from "sonner";
import { Loader2Icon, AlertTriangleIcon } from "lucide-react";

interface PartnerDeleteDialogProps {
  partner: Partner | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PartnerDeleteDialog({
  partner,
  open,
  onOpenChange,
  onSuccess,
}: PartnerDeleteDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  async function handleDelete() {
    if (!partner) return;

    setIsLoading(true);
    try {
      await deletePartner(partner.id);
      toast.success("Parceiro excluído com sucesso!");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to delete partner:", error);
      toast.error(error?.message || "Erro ao excluir parceiro");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
              <AlertTriangleIcon className="h-5 w-5 text-red-600" />
            </div>
            <DialogTitle>Excluir Parceiro</DialogTitle>
          </div>
          <DialogDescription className="pt-2">
            Tem certeza que deseja excluir o parceiro{" "}
            <span className="font-semibold">{partner?.name}</span>?
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">
            <strong>Atenção:</strong> Esta ação não pode ser desfeita. Todos os
            dados associados a este parceiro serão permanentemente removidos,
            incluindo:
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-red-700">
            <li>Recompensas vinculadas</li>
            <li>Histórico de resgates</li>
            <li>Registros de auditoria</li>
          </ul>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isLoading}
          >
            {isLoading && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
            Excluir Permanentemente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
