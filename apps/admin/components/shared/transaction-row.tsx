import { memo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowUpIcon, ArrowDownIcon, RefreshCwIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { LedgerEntry } from "@/lib/api/users";

interface TransactionRowProps {
  entry: LedgerEntry;
}

// FIX: Wrap with React.memo to prevent unnecessary re-renders
const TransactionRowComponent = ({ entry }: TransactionRowProps) => {
  const isPositive = entry.points > 0;
  const isAdjustment = entry.type === "ADJUSTMENT";

  const typeConfig = {
    EARN: { label: "Ganho", icon: ArrowUpIcon, color: "text-green-600" },
    REDEEM: { label: "Resgate", icon: ArrowDownIcon, color: "text-red-600" },
    ADJUSTMENT: { label: "Ajuste", icon: RefreshCwIcon, color: "text-blue-600" }
  };

  const config = typeConfig[entry.type];
  const Icon = config.icon;

  return (
    <div className="flex items-center justify-between border-b py-3 last:border-0">
      <div className="flex items-start gap-3">
        <div className={`rounded-full bg-muted p-2 ${config.color}`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{entry.description || config.label}</span>
            <Badge variant="outline" className="text-xs">
              {config.label}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {format(new Date(entry.createdAt), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
          </p>
        </div>
      </div>
      <div className="text-right">
        <p className={`text-lg font-semibold ${isPositive ? "text-green-600" : "text-red-600"}`}>
          {isPositive ? "+" : ""}
          {entry.points.toLocaleString("pt-BR")}
        </p>
        <p className="text-xs text-muted-foreground">pontos</p>
      </div>
    </div>
  );
};

// Export memoized component with custom comparison for performance
export const TransactionRow = memo(TransactionRowComponent, (prevProps, nextProps) => {
  // Only re-render if entry ID changed (entries are immutable)
  return prevProps.entry.id === nextProps.entry.id;
});
