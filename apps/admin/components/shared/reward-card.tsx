import { memo } from "react";
import Image from "next/image";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Reward } from "@/lib/api/rewards";

interface RewardCardProps {
  reward: Reward;
  onRedeem?: (reward: Reward) => void;
  isRedeemable?: boolean;
}

// FIX: Wrap with React.memo to prevent unnecessary re-renders
const RewardCardComponent = ({ reward, onRedeem, isRedeemable = true }: RewardCardProps) => {
  const isAvailable = reward.status === "ACTIVE" && (reward.stock === null || reward.stock === undefined || reward.stock > 0);

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="p-0">
        <div className="relative aspect-video w-full overflow-hidden bg-muted">
          {reward.imageUrl ? (
            <Image src={reward.imageUrl} alt={reward.name} fill className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="text-muted-foreground">Sem imagem</span>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold leading-tight">{reward.name}</h3>
            {reward.category && (
              <Badge variant="secondary" className="shrink-0 text-xs">
                {reward.category}
              </Badge>
            )}
          </div>
          {reward.description && <p className="text-sm text-muted-foreground line-clamp-2">{reward.description}</p>}
          <div className="flex items-center gap-1 pt-2">
            <span className="text-2xl font-bold text-primary">{reward.pointsCost.toLocaleString("pt-BR")}</span>
            <span className="text-sm text-muted-foreground">pontos</span>
          </div>
          {reward.stock !== null && reward.stock !== undefined && (
            <p className="text-xs text-muted-foreground">
              {reward.stock > 0 ? `${reward.stock} disponíveis` : "Esgotado"}
            </p>
          )}
        </div>
      </CardContent>
      {onRedeem && (
        <CardFooter className="p-4 pt-0">
          <Button
            onClick={() => onRedeem(reward)}
            disabled={!isAvailable || !isRedeemable}
            className="w-full"
            variant={isAvailable ? "default" : "secondary"}
          >
            {isAvailable ? "Resgatar" : "Indisponível"}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
};

// Export memoized component with custom comparison for performance
export const RewardCard = memo(RewardCardComponent, (prevProps, nextProps) => {
  // Custom comparison: only re-render if reward data or redeemable state changed
  return (
    prevProps.reward.id === nextProps.reward.id &&
    prevProps.reward.stock === nextProps.reward.stock &&
    prevProps.reward.status === nextProps.reward.status &&
    prevProps.isRedeemable === nextProps.isRedeemable
  );
});
