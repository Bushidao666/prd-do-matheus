"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deleteUser, type User } from "@/lib/api/users";
import { toast } from "sonner";
import { Loader2Icon, AlertTriangleIcon } from "lucide-react";

interface UserDeleteDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function UserDeleteDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
}: UserDeleteDialogProps) {
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: deleteUser,
    onMutate: async (userId) => {
      await queryClient.cancelQueries({ queryKey: ['datatable'] });

      const previousUsers = queryClient.getQueryData<User[]>(['datatable']);

      queryClient.setQueryData<User[]>(['datatable'], (old) =>
        old?.filter((u) => u.id !== userId)
      );

      return { previousUsers };
    },
    onError: (err, userId, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(['datatable'], context.previousUsers);
      }
      toast.error(err.message || "Erro ao excluir usuário");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['datatable'] });
    },
    onSuccess: () => {
      toast.success("Usuário excluído com sucesso!");
      onOpenChange(false);
      onSuccess();
    },
  });

  function handleDelete() {
    if (!user) return;
    mutate(user.id);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
              <AlertTriangleIcon className="h-5 w-5 text-red-600" />
            </div>
            <DialogTitle>Excluir Usuário</DialogTitle>
          </div>
          <DialogDescription className="pt-2">
            Tem certeza que deseja excluir o usuário{" "}
            <span className="font-semibold">{user?.name}</span>?
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">
            <strong>Atenção:</strong> Esta ação não pode ser desfeita. Todos os
            dados associados a este usuário serão permanentemente removidos,
            incluindo:
          </p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-red-700">
            <li>Histórico de pontos</li>
            <li>Resgates realizados</li>
            <li>Registros de auditoria</li>
          </ul>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
            Excluir Permanentemente
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
