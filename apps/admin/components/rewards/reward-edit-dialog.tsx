"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchReward, updateReward, type Reward, type RewardStatus } from "@/lib/api/rewards";
import { fetchPartners, type Partner } from "@/lib/api/partners";
import { toast } from "sonner";
import { Loader2Icon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const REWARD_CATEGORIES = [
  "PRODUTOS",
  "SERVICOS",
  "DESCONTOS",
  "EXPERIENCIAS",
  "VOUCHERS",
  "CASHBACK",
  "OUTROS",
];

const rewardEditSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
  category: z.string().optional(),
  pointsCost: z.coerce.number().min(1, "Custo deve ser pelo menos 1 ponto"),
  stock: z.coerce.number().min(0, "Estoque não pode ser negativo").optional().or(z.literal("")),
  imageUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE", "OUT_OF_STOCK", "ARCHIVED"]),
});

type RewardEditForm = z.infer<typeof rewardEditSchema>;

interface RewardEditDialogProps {
  rewardId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function RewardEditDialog({
  rewardId,
  open,
  onOpenChange,
  onSuccess,
}: RewardEditDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);

  const form = useForm<RewardEditForm>({
    resolver: zodResolver(rewardEditSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      pointsCost: 0,
      stock: "",
      imageUrl: "",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    // FIX: Add AbortController to prevent memory leaks and race conditions
    const controller = new AbortController();
    let isMounted = true;

    async function loadData() {
      if (!rewardId || !open) return;

      setIsFetching(true);
      try {
        const [rewardData, partnersData] = await Promise.all([
          fetchReward(rewardId),
          fetchPartners({ status: "ACTIVE" }),
        ]);

        // Only update state if component is still mounted
        if (isMounted && !controller.signal.aborted) {
          setReward(rewardData);
          setPartners(partnersData.data);

          form.reset({
            name: rewardData.name,
            description: rewardData.description || "",
            category: rewardData.category || "",
            pointsCost: rewardData.pointsCost,
            stock: rewardData.stock !== null ? rewardData.stock : "",
            imageUrl: rewardData.imageUrl || "",
            status: rewardData.status,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted && isMounted) {
          console.error("Failed to load reward:", error);
          toast.error("Erro ao carregar dados da recompensa");
          onOpenChange(false);
        }
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    }

    loadData();

    // Cleanup function to prevent setState on unmounted component
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [rewardId, open, form, onOpenChange]);

  async function onSubmit(data: RewardEditForm) {
    if (!rewardId) return;

    setIsLoading(true);
    try {
      await updateReward(rewardId, {
        name: data.name,
        description: data.description || undefined,
        category: data.category || undefined,
        pointsCost: data.pointsCost,
        stock: data.stock ? Number(data.stock) : undefined,
        imageUrl: data.imageUrl || undefined,
        status: data.status as RewardStatus,
      });

      toast.success("Recompensa atualizada com sucesso!");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to update reward:", error);
      toast.error(error?.message || "Erro ao atualizar recompensa");
    } finally {
      setIsLoading(false);
    }
  }

  const partnerName = partners.find((p) => p.id === reward?.partnerId)?.name || reward?.partnerId;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Recompensa</DialogTitle>
          <DialogDescription>
            Atualize as informações da recompensa.
          </DialogDescription>
        </DialogHeader>

        {isFetching ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome da Recompensa</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Vale-compra R$ 50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição (opcional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Descreva os detalhes da recompensa..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoria (opcional)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {REWARD_CATEGORIES.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="pointsCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Custo em Pontos</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" placeholder="1000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div>
                <FormLabel>Parceiro</FormLabel>
                <Input value={partnerName} disabled className="bg-muted" />
                <FormDescription>O parceiro não pode ser alterado</FormDescription>
              </div>

              <FormField
                control={form.control}
                name="stock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Estoque (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        placeholder="Deixe vazio para ilimitado"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Deixe vazio para estoque ilimitado
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL da Imagem (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        placeholder="https://exemplo.com/imagem.jpg"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value?.toString()}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="ACTIVE">Ativo</SelectItem>
                        <SelectItem value="INACTIVE">Inativo</SelectItem>
                        <SelectItem value="OUT_OF_STOCK">Esgotado</SelectItem>
                        <SelectItem value="ARCHIVED">Arquivado</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isLoading}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
                  Salvar Alterações
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
