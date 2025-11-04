"use client";

import { useState, useEffect } from "react";
import { manualAdjustPoints } from "@/lib/api/ledger";
import { fetchUsers, User } from "@/lib/api/users";
import { fetchUserBalance } from "@/lib/api/users";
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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2Icon, CoinsIcon, TrendingUpIcon, TrendingDownIcon, AlertTriangleIcon } from "lucide-react";

interface PointsAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedUserId?: string;
  onSuccess?: () => void;
}

export function PointsAdjustmentDialog({
  open,
  onOpenChange,
  preselectedUserId,
  onSuccess
}: PointsAdjustmentDialogProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>(preselectedUserId || "");
  const [currentBalance, setCurrentBalance] = useState<number | null>(null);
  const [points, setPoints] = useState("");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);

  // Load users for selection
  useEffect(() => {
    async function loadUsers() {
      try {
        const data = await fetchUsers({ pageSize: 100 });
        setUsers(data.data);
      } catch (error) {
        console.error("Failed to load users:", error);
      }
    }
    if (open && !preselectedUserId) {
      loadUsers();
    }
  }, [open, preselectedUserId]);

  // Set preselected user
  useEffect(() => {
    if (preselectedUserId) {
      setSelectedUserId(preselectedUserId);
    }
  }, [preselectedUserId]);

  // Load user balance when selected
  // FIX: Add debouncing and cleanup to prevent excessive API calls and memory leaks
  useEffect(() => {
    if (!selectedUserId) {
      setCurrentBalance(null);
      return;
    }

    // Debounce balance fetch to avoid hammering the API
    const timeoutId = setTimeout(() => {
      let isMounted = true;

      async function loadBalance() {
        setIsLoadingBalance(true);
        try {
          const data = await fetchUserBalance(selectedUserId);
          if (isMounted) {
            setCurrentBalance(data.balance);
          }
        } catch (error) {
          if (isMounted) {
            console.error("Failed to load balance:", error);
            setCurrentBalance(null);
          }
        } finally {
          if (isMounted) {
            setIsLoadingBalance(false);
          }
        }
      }

      loadBalance();

      return () => {
        isMounted = false;
      };
    }, 300); // 300ms debounce

    return () => {
      clearTimeout(timeoutId);
    };
  }, [selectedUserId]);

  const handleSubmit = async () => {
    const pointsValue = parseInt(points, 10);

    if (!selectedUserId) {
      toast.error("Selecione um usuário");
      return;
    }

    if (isNaN(pointsValue) || pointsValue === 0) {
      toast.error("Informe um valor válido de pontos (positivo para adicionar, negativo para deduzir)");
      return;
    }

    if (!reason.trim()) {
      toast.error("Informe o motivo do ajuste");
      return;
    }

    if (reason.trim().length < 10) {
      toast.error("O motivo deve ter pelo menos 10 caracteres");
      return;
    }

    // Warn if resulting in negative balance
    if (currentBalance !== null && currentBalance + pointsValue < 0) {
      toast.error("O ajuste resultaria em saldo negativo");
      return;
    }

    setIsLoading(true);
    try {
      await manualAdjustPoints({
        userId: selectedUserId,
        deltaPoints: pointsValue,
        reason: reason.trim(),
        description: description.trim() || undefined
      });

      toast.success("Pontos ajustados com sucesso!");
      onOpenChange(false);
      resetForm();
      onSuccess?.();
    } catch (error) {
      console.error("Failed to adjust points:", error);
      toast.error("Erro ao ajustar pontos");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    if (!preselectedUserId) {
      setSelectedUserId("");
    }
    setPoints("");
    setReason("");
    setDescription("");
    setCurrentBalance(null);
  };

  const pointsValue = parseInt(points, 10);
  const isPositive = !isNaN(pointsValue) && pointsValue > 0;
  const isNegative = !isNaN(pointsValue) && pointsValue < 0;
  const newBalance = currentBalance !== null && !isNaN(pointsValue) ? currentBalance + pointsValue : null;
  const wouldBeNegative = newBalance !== null && newBalance < 0;

  const selectedUser = users.find((u) => u.id === selectedUserId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>Ajustar Pontos</DialogTitle>
          <DialogDescription>
            Adicione ou deduza pontos de um usuário manualmente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* User Selection */}
          {!preselectedUserId && (
            <div className="space-y-2">
              <Label htmlFor="user">Usuário <span className="text-destructive">*</span></Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger id="user">
                  <SelectValue placeholder="Selecione um usuário..." />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name} - {user.cpf}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Display selected user if preselected */}
          {preselectedUserId && selectedUser && (
            <div className="rounded-lg border p-3">
              <p className="text-sm font-medium">Usuário</p>
              <p className="text-sm text-muted-foreground">{selectedUser.name}</p>
              <p className="text-xs text-muted-foreground">{selectedUser.cpf}</p>
            </div>
          )}

          {/* Current Balance */}
          {selectedUserId && (
            <div className="rounded-lg border p-3">
              <p className="text-sm font-medium">Saldo Atual</p>
              {isLoadingBalance ? (
                <p className="text-sm text-muted-foreground">Carregando...</p>
              ) : (
                <p className="text-lg font-semibold">{currentBalance ?? "N/A"} pontos</p>
              )}
            </div>
          )}

          {/* Points Input */}
          <div className="space-y-2">
            <Label htmlFor="points">
              Pontos <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <Input
                id="points"
                type="number"
                placeholder="Ex: +100 ou -50"
                value={points}
                onChange={(e) => setPoints(e.target.value)}
                className={wouldBeNegative ? "border-destructive" : ""}
              />
              {isPositive && (
                <TrendingUpIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-600" />
              )}
              {isNegative && (
                <TrendingDownIcon className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-red-600" />
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Use valores positivos para adicionar ou negativos para deduzir
            </p>
          </div>

          {/* New Balance Preview */}
          {newBalance !== null && (
            <div className={`rounded-lg border p-3 ${wouldBeNegative ? "bg-destructive/10 border-destructive" : "bg-muted"}`}>
              <p className="text-sm font-medium">Novo Saldo</p>
              <p className={`text-lg font-semibold ${wouldBeNegative ? "text-destructive" : ""}`}>
                {newBalance} pontos
                {isPositive && (
                  <span className="text-sm text-green-600 ml-2">(+{pointsValue})</span>
                )}
                {isNegative && (
                  <span className="text-sm text-red-600 ml-2">({pointsValue})</span>
                )}
              </p>
              {wouldBeNegative && (
                <div className="flex items-center gap-1 mt-2 text-destructive">
                  <AlertTriangleIcon className="h-4 w-4" />
                  <p className="text-xs">Atenção: Saldo ficaria negativo</p>
                </div>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              Motivo do Ajuste <span className="text-destructive">*</span>
            </Label>
            <Input
              id="reason"
              placeholder="Ex: Correção de erro, Bônus especial"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={reason.trim() && reason.trim().length < 10 ? "border-destructive" : ""}
            />
            <p className="text-xs text-muted-foreground">
              Mínimo 10 caracteres ({reason.length}/10)
            </p>
          </div>

          {/* Description (optional) */}
          <div className="space-y-2">
            <Label htmlFor="description">Descrição Adicional (opcional)</Label>
            <Textarea
              id="description"
              placeholder="Detalhes adicionais sobre o ajuste..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              Máximo 500 caracteres ({description.length}/500)
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading || !selectedUserId || !points || isNaN(pointsValue) || pointsValue === 0 || !reason.trim() || reason.trim().length < 10 || wouldBeNegative}
          >
            {isLoading ? (
              <>
                <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                Ajustando...
              </>
            ) : (
              <>
                <CoinsIcon className="mr-2 h-4 w-4" />
                Ajustar Pontos
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
