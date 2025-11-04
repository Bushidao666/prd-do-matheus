"use client";

import { useState } from "react";
import { Redemption, dispatchRedemption } from "@/lib/api/redemptions";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2Icon, SendIcon, MessageSquareIcon, MailIcon } from "lucide-react";

interface DispatchDialogProps {
  redemption: Redemption | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function DispatchDialog({
  redemption,
  open,
  onOpenChange,
  onSuccess
}: DispatchDialogProps) {
  const [channel, setChannel] = useState<"WHATSAPP" | "EMAIL" | "UNSPECIFIED">("WHATSAPP");
  const [customMessage, setCustomMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // FIX P1-6: Add idempotency to prevent duplicate dispatch on double-click
  const handleDispatch = async () => {
    if (!redemption) return;

    // Prevent duplicate dispatches if already loading
    if (isLoading) {
      return;
    }

    setIsLoading(true);
    try {
      await dispatchRedemption(redemption.id, {
        channel,
        message: customMessage || undefined
      });
      toast.success("Resgate despachado com sucesso!");
      onOpenChange(false);
      setCustomMessage("");
      setChannel("WHATSAPP");
      onSuccess?.();
    } catch (error) {
      console.error("Failed to dispatch redemption:", error);
      toast.error("Erro ao despachar resgate");
    } finally {
      setIsLoading(false);
    }
  };

  if (!redemption) return null;

  const defaultMessage = `Olá ${redemption.user?.name || ""}!

Seu resgate foi aprovado e está sendo processado:

Recompensa: ${redemption.reward.name}
Quantidade: ${redemption.quantity}x
Pontos: ${redemption.totalPoints}

Em breve você receberá mais informações sobre a entrega.

Obrigado!`;

  const partner = redemption.partner;
  const hasWhatsApp = partner?.whatsapp;
  const hasEmail = partner?.email;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Despachar Resgate</DialogTitle>
          <DialogDescription>
            Envie o despacho do resgate para o parceiro.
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

          {partner && (
            <div className="rounded-lg border p-4 space-y-2">
              <p className="text-sm font-medium">Informações do Parceiro</p>
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">{partner.name}</p>
                {hasWhatsApp && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MessageSquareIcon className="h-3 w-3" />
                    WhatsApp: {partner.whatsapp}
                  </p>
                )}
                {hasEmail && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <MailIcon className="h-3 w-3" />
                    Email: {partner.email}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="channel">Canal de Despacho</Label>
            <Select value={channel} onValueChange={(v) => setChannel(v as any)}>
              <SelectTrigger id="channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="WHATSAPP" disabled={!hasWhatsApp}>
                  <div className="flex items-center gap-2">
                    <MessageSquareIcon className="h-4 w-4" />
                    WhatsApp {!hasWhatsApp && "(Não disponível)"}
                  </div>
                </SelectItem>
                <SelectItem value="EMAIL" disabled={!hasEmail}>
                  <div className="flex items-center gap-2">
                    <MailIcon className="h-4 w-4" />
                    E-mail {!hasEmail && "(Não disponível)"}
                  </div>
                </SelectItem>
                <SelectItem value="UNSPECIFIED">
                  <div className="flex items-center gap-2">
                    Manual (marcar como despachado)
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Mensagem Personalizada (opcional)</Label>
            <Textarea
              id="message"
              placeholder={defaultMessage}
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground">
              Deixe em branco para usar a mensagem padrão
            </p>
          </div>

          <div className="rounded-lg bg-blue-50 dark:bg-blue-950 p-3">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              {channel === "WHATSAPP" && "O despacho será enviado via WhatsApp para o parceiro."}
              {channel === "EMAIL" && "O despacho será enviado por e-mail para o parceiro."}
              {channel === "UNSPECIFIED" && "O resgate será marcado como despachado sem envio automático."}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleDispatch} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2Icon className="mr-2 h-4 w-4 animate-spin" />
                Despachando...
              </>
            ) : (
              <>
                <SendIcon className="mr-2 h-4 w-4" />
                Enviar Despacho
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
