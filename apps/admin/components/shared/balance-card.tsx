import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet } from "lucide-react";

interface BalanceCardProps {
  balance?: number;
  isLoading?: boolean;
  className?: string;
}

export function BalanceCard({ balance, isLoading, className }: BalanceCardProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Wallet className="h-4 w-4 text-primary" />
          Saldo Disponível
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-10 w-32" />
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-primary">{balance?.toLocaleString("pt-BR") || 0}</span>
            <span className="text-sm text-muted-foreground">pontos</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
