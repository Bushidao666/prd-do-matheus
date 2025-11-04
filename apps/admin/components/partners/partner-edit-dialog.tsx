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
import { fetchPartner, updatePartner, type Partner, type PartnerStatus } from "@/lib/api/partners";
import { toast } from "sonner";
import { Loader2Icon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const partnerEditSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  tradeName: z.string().optional(),
  description: z.string().optional(),
  responsibleName: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  logoUrl: z.string().url("URL inválida").optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

type PartnerEditForm = z.infer<typeof partnerEditSchema>;

interface PartnerEditDialogProps {
  partnerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PartnerEditDialog({
  partnerId,
  open,
  onOpenChange,
  onSuccess,
}: PartnerEditDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [partner, setPartner] = useState<Partner | null>(null);

  const form = useForm<PartnerEditForm>({
    resolver: zodResolver(partnerEditSchema),
    defaultValues: {
      name: "",
      tradeName: "",
      description: "",
      responsibleName: "",
      email: "",
      phone: "",
      whatsapp: "",
      address: "",
      logoUrl: "",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    // FIX: Add AbortController to prevent memory leaks and race conditions
    const controller = new AbortController();
    let isMounted = true;

    async function loadPartner() {
      if (!partnerId || !open) return;

      setIsFetching(true);
      try {
        const partnerData = await fetchPartner(partnerId);

        // Only update state if component is still mounted
        if (isMounted && !controller.signal.aborted) {
          setPartner(partnerData);
          form.reset({
            name: partnerData.name,
            tradeName: partnerData.tradeName || "",
            description: partnerData.description || "",
            responsibleName: partnerData.responsibleName || "",
            email: partnerData.email || "",
            phone: partnerData.phone || "",
            whatsapp: partnerData.whatsapp || "",
            address: partnerData.address || "",
            logoUrl: partnerData.logoUrl || "",
            status: partnerData.status,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted && isMounted) {
          console.error("Failed to load partner:", error);
          toast.error("Erro ao carregar dados do parceiro");
          onOpenChange(false);
        }
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    }

    loadPartner();

    // Cleanup function to prevent setState on unmounted component
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [partnerId, open, form, onOpenChange]);

  async function onSubmit(data: PartnerEditForm) {
    if (!partnerId) return;

    setIsLoading(true);
    try {
      await updatePartner(partnerId, {
        name: data.name,
        tradeName: data.tradeName || undefined,
        description: data.description || undefined,
        responsibleName: data.responsibleName || undefined,
        email: data.email || undefined,
        phone: data.phone || undefined,
        whatsapp: data.whatsapp || undefined,
        address: data.address || undefined,
        logoUrl: data.logoUrl || undefined,
        status: data.status as PartnerStatus,
      });

      toast.success("Parceiro atualizado com sucesso!");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Failed to update partner:", error);
      toast.error(error?.message || "Erro ao atualizar parceiro");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Parceiro</DialogTitle>
          <DialogDescription>
            Atualize as informações do parceiro.
          </DialogDescription>
        </DialogHeader>

        {isFetching ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-20 w-full" />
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
                    <FormLabel>Nome / Razão Social</FormLabel>
                    <FormControl>
                      <Input placeholder="Empresa Exemplo Ltda" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tradeName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Fantasia (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Empresa Exemplo" {...field} />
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
                        placeholder="Breve descrição do parceiro..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="responsibleName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Responsável (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Maria Silva" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (opcional)</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="contato@empresa.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone (opcional)</FormLabel>
                      <FormControl>
                        <Input placeholder="11987654321" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="whatsapp"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="11987654321" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Endereço (opcional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Rua Exemplo, 123 - São Paulo, SP" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="logoUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>URL do Logo (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        type="url"
                        placeholder="https://exemplo.com/logo.png"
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
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="ACTIVE">Ativo</SelectItem>
                        <SelectItem value="INACTIVE">Inativo</SelectItem>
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
