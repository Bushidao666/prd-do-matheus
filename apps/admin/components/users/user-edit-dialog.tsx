"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchUser, updateUser, type User, type UserRole, type UserStatus, type UpdateUserPayload } from "@/lib/api/users";
import { toast } from "sonner";
import { Loader2Icon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const userEditSchema = z.object({
  name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
  email: z.string().email("Email inválido"),
  phone: z.string().optional(),
  password: z.string().min(6, "Senha deve ter pelo menos 6 caracteres").optional().or(z.literal("")),
  role: z.enum(["ADMIN", "MEMBER", "PARTNER"]),
  status: z.enum(["ACTIVE", "INACTIVE", "INVITED", "SUSPENDED"]),
});

type UserEditForm = z.infer<typeof userEditSchema>;

interface UserEditDialogProps {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function UserEditDialog({
  userId,
  open,
  onOpenChange,
  onSuccess,
}: UserEditDialogProps) {
  const queryClient = useQueryClient();

  const form = useForm<UserEditForm>({
    resolver: zodResolver(userEditSchema),
  });

  const { data: user, isLoading: isFetching } = useQuery<User>({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId!),
    enabled: !!userId && open,
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        password: "",
        role: user.role,
        status: user.status,
      });
    }
  }, [user, form]);

  const { mutate, isPending } = useMutation({
    mutationFn: (updatedUser: UpdateUserPayload) => updateUser(userId!, updatedUser),
    onMutate: async (updatedUser) => {
      await queryClient.cancelQueries({ queryKey: ['datatable'] });

      const previousUsers = queryClient.getQueryData<User[]>(['datatable']);

      queryClient.setQueryData<User[]>(['datatable'], (old) =>
        old?.map((user) => (user.id === userId ? { ...user, ...updatedUser } : user))
      );

      return { previousUsers };
    },
    onError: (err, updatedUser, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(['datatable'], context.previousUsers);
      }
      toast.error(err.message || "Erro ao atualizar usuário");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['datatable'] });
      queryClient.invalidateQueries({ queryKey: ['user', userId] });
    },
    onSuccess: () => {
      toast.success("Usuário atualizado com sucesso!");
      onOpenChange(false);
      onSuccess();
    },
  });

  async function onSubmit(data: UserEditForm) {
    const payload: any = {
      name: data.name,
      email: data.email,
      phone: data.phone || undefined,
      role: data.role as UserRole,
      status: data.status as UserStatus,
    };

    if (data.password && data.password.length > 0) {
      payload.password = data.password;
    }

    mutate(payload);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Editar Usuário</DialogTitle>
          <DialogDescription>
            Atualize as informações do usuário. O CPF não pode ser alterado.
          </DialogDescription>
        </DialogHeader>

        {isFetching ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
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
                    <FormLabel>Nome completo</FormLabel>
                    <FormControl>
                      <Input placeholder="João da Silva" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div>
                <FormLabel>CPF</FormLabel>
                <Input value={user?.cpf || ""} disabled className="bg-muted" />
                <FormDescription>O CPF não pode ser alterado</FormDescription>
              </div>

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="joao@exemplo.com"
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

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nova Senha (opcional)</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="Deixe em branco para manter a senha atual" {...field} />
                    </FormControl>
                    <FormDescription>
                      Deixe em branco para manter a senha atual
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Função</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a função" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="MEMBER">Membro</SelectItem>
                        <SelectItem value="ADMIN">Administrador</SelectItem>
                        <SelectItem value="PARTNER">Parceiro</SelectItem>
                      </SelectContent>
                    </Select>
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
                        <SelectItem value="INVITED">Convidado</SelectItem>
                        <SelectItem value="SUSPENDED">Suspenso</SelectItem>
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
                  disabled={isPending}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending && <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />}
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
