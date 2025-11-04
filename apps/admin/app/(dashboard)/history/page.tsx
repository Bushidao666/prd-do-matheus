"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { TransactionRow } from "@/components/shared/transaction-row";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { fetchUserLedger, type LedgerEntry } from "@/lib/api/users";
import { ChevronLeftIcon, ChevronRightIcon, HistoryIcon } from "lucide-react";

const ITEMS_PER_PAGE = 20;

export default function HistoryPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentCursor, setCurrentCursor] = useState<string | undefined>(undefined);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [previousCursors, setPreviousCursors] = useState<string[]>([]);
  const [orderBy, setOrderBy] = useState<"asc" | "desc">("desc");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  // Fixed: Implemented proper cursor-based pagination instead of broken client-side slice()
  // The API uses cursor pagination, not offset-based. This prevents data inconsistencies.
  useEffect(() => {
    async function loadEntries() {
      if (!user) return;

      setIsLoading(true);
      try {
        const data = await fetchUserLedger(user.id, {
          cursor: currentCursor,
          limit: ITEMS_PER_PAGE,
          order: orderBy
        });

        setEntries(data.entries);
        setNextCursor(data.nextCursor);
      } catch (error) {
        console.error("Failed to load transaction history:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadEntries();
  }, [user, orderBy, currentCursor]);

  // Apply type filter client-side (only affects current page)
  const filteredEntries = entries.filter((entry) => {
    if (typeFilter === "all") return true;
    return entry.type === typeFilter;
  });

  // Fixed: Removed broken client-side pagination with slice()
  // Now using cursor-based server-side pagination
  const paginatedEntries = filteredEntries;

  return (
    <section className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Histórico de Transações</h1>
        <p className="text-sm text-muted-foreground">
          Visualize todas as suas transações de pontos.
        </p>
      </header>

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="EARN">Ganhos</SelectItem>
              <SelectItem value="REDEEM">Resgates</SelectItem>
              <SelectItem value="ADJUSTMENT">Ajustes</SelectItem>
            </SelectContent>
          </Select>

          <Select value={orderBy} onValueChange={(v) => setOrderBy(v as "asc" | "desc")}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Ordenar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="desc">Mais recentes</SelectItem>
              <SelectItem value="asc">Mais antigas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Fixed: Cursor-based pagination controls instead of broken page numbers */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // Go to previous page using cursor history
              if (previousCursors.length > 0) {
                const newPrevious = [...previousCursors];
                const prevCursor = newPrevious.pop();
                setPreviousCursors(newPrevious);
                setCurrentCursor(prevCursor);
              }
            }}
            disabled={previousCursors.length === 0}
          >
            <ChevronLeftIcon className="h-4 w-4" />
            <span className="ml-1">Anterior</span>
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {previousCursors.length + 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              // Go to next page using nextCursor
              if (nextCursor) {
                setPreviousCursors([...previousCursors, currentCursor || ""]);
                setCurrentCursor(nextCursor);
              }
            }}
            disabled={!nextCursor}
          >
            <span className="mr-1">Próxima</span>
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HistoryIcon className="h-5 w-5" />
            Transações
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : paginatedEntries.length > 0 ? (
            <div className="space-y-2">
              {paginatedEntries.map((entry) => (
                <TransactionRow key={entry.id} entry={entry} />
              ))}
            </div>
          ) : (
            <div className="flex h-32 items-center justify-center rounded-lg border border-dashed">
              <p className="text-sm text-muted-foreground">Nenhuma transação encontrada</p>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
