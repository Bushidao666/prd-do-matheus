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
import { createReward } from "@/lib/api/rewards";
import { fetchPartners, type Partner } from "@/lib/api/partners";
import { toast } from "sonner";
import { Loader2Icon } from "lucide-react";

const REWARD_CATEGORIES = [
  "PRODUTOS",
  "SERVICOS",
  "DESCONTOS",
  "EXPERIENCIAS",
  "VOUCHERS",
  "CASHBACK",
  "OUTROS",
];

const rewardCreateSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  description: z.string().optional(),
  category: z.string().optional(),
  pointsCost: z.coerce.number().min(1, "Custo deve ser pelo menos 1 ponto"),
  // FIX: Proper handling of optional stock field - use nullable instead of literal("")
  stock: z
    .union([z.coerce.number().min(0, "Estoque não pode ser negativo"), z.literal("")])
    .transform((val) => (val === "" ? undefined : val))
    .optional(),
  partnerId: z.string().min(1, "Selecione um parceiro"),
  imageUrl: z.string().url("URL inválida").optional().or(z.literal("")),
});

type RewardCreateForm = z.infer<typeof rewardCreateSchema>;

interface RewardCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function RewardCreateDialog({
  open,
  onOpenChange,
  onSuccess,
}: RewardCreateDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [isLoadingPartners, setIsLoadingPartners] = useState(false);
  const [partnersError, setPartnersError] = useState<string | null>(null);

  const form = useForm<RewardCreateForm>({
    resolver: zodResolver(rewardCreateSchema),
    defaultValues: {
      name: "",
      description: "",
      category: "",
      pointsCost: 0,
      stock: undefined,
      partnerId: "",
      imageUrl: "",
    },
  });

  useEffect(() => {
    async function loadPartners() {
      setIsLoadingPartners(true);
      setPartnersError(null); // FIX: Reset error state on retry
      try {
        const data = await fetchPartners({ status: "ACTIVE" });
        setPartners(data.data);
      } catch (error) {
        // FIX: Enhanced error handling with visual feedback
        console.error("Failed to load partners:", error);
        const errorMessage = error instanceof Error ? error.message : "Erro ao carregar parceiros";
        setPartnersError(errorMessage);
        toast.error(errorMessage);
        setPartners([]); // Clear partners list on error
      } finally {
        setIsLoadingPartners(false);
      }
    }

    if (open) {
      loadPartners();
    }
  }, [open]);

  async function onSubmit(data: RewardCreateForm) {
    setIsLoading(true);
    try {
      await createReward({
        name: data.name,
        description: data.description || undefined,
        category: data.category || undefined,
        pointsCost: data.pointsCost,
        stock: data.stock ? Number(data.stock) : undefined,
        partnerId: data.partnerId,
        imageUrl: data.imageUrl || undefined,
        status: "ACTIVE",
      });

      toast.success("Recompensa criada com sucesso!");
      form.reset();
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to create reward:", error);
      toast.error(error?.message || "Erro ao criar recompensa");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Criar Nova Recompensa</DialogTitle>
          <DialogDescription>
            Preencha os dados abaixo para criar uma nova recompensa no catálogo.
          </DialogDescription>
        </DialogHeader>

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

            <FormField
              control={form.control}
              name="partnerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parceiro</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value?.toString()}
                    disabled={isLoadingPartners || !!partnersError}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            isLoadingPartners
                              ? "Carregando parceiros..."
                              : partnersError
                              ? "Erro ao carregar parceiros"
                              : "Selecione o parceiro"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {partners.length === 0 && !isLoadingPartners && !partnersError ? (
                        <SelectItem value="no-partners" disabled>
                          Nenhum parceiro disponível
                        </SelectItem>
                      ) : (
                        partners.map((partner) => (
                          <SelectItem key={partner.id} value={partner.id}>
                            {partner.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {partnersError && (
                    <p className="text-sm text-destructive">{partnersError}</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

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

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLoading || isLoadingPartners}>
                {isLoading && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
                Criar Recompensa
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
