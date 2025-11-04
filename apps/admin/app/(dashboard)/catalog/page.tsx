"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { RewardCard } from "@/components/shared/reward-card";
import { RedemptionDialog } from "@/components/shared/redemption-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { fetchRewards, type Reward, type RewardStatus } from "@/lib/api/rewards";
import { fetchPartners, type Partner } from "@/lib/api/partners";
import { fetchUserBalance } from "@/lib/api/users";
import { createRedemption } from "@/lib/api/redemptions";
import { SearchIcon } from "lucide-react";
import { toast } from "sonner";

export default function CatalogPage() {
  const { user } = useAuth();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [balance, setBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedPartner, setSelectedPartner] = useState<string | null>(null);
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isRedeeming, setIsRedeeming] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (!user) return;

      setIsLoading(true);
      try {
        // FIX: Use Promise.allSettled for resilience - load partial data if some requests fail
        const results = await Promise.allSettled([
          fetchRewards({ status: "ACTIVE" }),
          fetchPartners({ status: "ACTIVE" }),
          fetchUserBalance(user.id)
        ]);

        // Handle rewards result
        if (results[0].status === "fulfilled") {
          setRewards(results[0].value.data);
        } else {
          console.error("Failed to load rewards:", results[0].reason);
          toast.error("Erro ao carregar recompensas");
        }

        // Handle partners result
        if (results[1].status === "fulfilled") {
          setPartners(results[1].value.data);
        } else {
          console.error("Failed to load partners:", results[1].reason);
          toast.error("Erro ao carregar parceiros");
        }

        // Handle balance result
        if (results[2].status === "fulfilled") {
          setBalance(results[2].value.balance);
        } else {
          console.error("Failed to load balance:", results[2].reason);
          toast.error("Erro ao carregar saldo");
        }
      } catch (error) {
        console.error("Failed to load catalog data:", error);
        toast.error("Erro ao carregar dados do catálogo");
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [user]);

  // FIX: Use useMemo to prevent recalculating categories on every render
  const categories = useMemo(() => {
    return Array.from(new Set(rewards.map((r) => r.category).filter(Boolean))) as string[];
  }, [rewards]);

  // FIX: Use useMemo to prevent filtering on every render
  const filteredRewards = useMemo(() => {
    return rewards.filter((reward) => {
      const matchesSearch =
        !searchTerm ||
        reward.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        reward.description?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = !selectedCategory || reward.category === selectedCategory;
      const matchesPartner = !selectedPartner || reward.partnerId === selectedPartner;

      return matchesSearch && matchesCategory && matchesPartner;
    });
  }, [rewards, searchTerm, selectedCategory, selectedPartner]);

  // FIX: Use useCallback to prevent function recreation on every render
  const handleRedeemClick = useCallback((reward: Reward) => {
    setSelectedReward(reward);
    setIsDialogOpen(true);
  }, []);

  const handleConfirmRedemption = async (rewardId: string, quantity: number, notes?: string) => {
    // FIX: Added comprehensive error handling and loading states
    setIsRedeeming(true);
    try {
      await createRedemption({ rewardId, quantity, notes });

      // Refresh balance after successful redemption
      if (user) {
        const balanceData = await fetchUserBalance(user.id);
        setBalance(balanceData.balance);
      }

      // Show success feedback to user
      toast.success("Resgate realizado com sucesso!");

      // Close dialog
      setIsDialogOpen(false);
      setSelectedReward(null);
    } catch (error) {
      // Provide user feedback on error
      console.error("Failed to create redemption:", error);

      // Show appropriate error message
      if (error instanceof Error) {
        toast.error(error.message || "Erro ao realizar resgate. Tente novamente.");
      } else {
        toast.error("Erro ao realizar resgate. Tente novamente.");
      }

      // Keep dialog open so user can retry
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Catálogo de Recompensas</h1>
        <p className="text-sm text-muted-foreground">
          Escolha suas recompensas e resgate com seus pontos.
        </p>
      </header>

      <div className="flex flex-col gap-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar recompensas..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={selectedCategory || "all"} onValueChange={(v) => setSelectedCategory(v === "all" ? null : v)}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="Categoria" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas categorias</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedPartner || "all"} onValueChange={(v) => setSelectedPartner(v === "all" ? null : v)}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="Parceiro" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos parceiros</SelectItem>
            {partners.map((partner) => (
              <SelectItem key={partner.id} value={partner.id}>
                {partner.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-[400px] rounded-lg" />
          ))}
        </div>
      ) : filteredRewards.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredRewards.map((reward) => (
            <RewardCard
              key={reward.id}
              reward={reward}
              onRedeem={handleRedeemClick}
              isRedeemable={balance >= reward.pointsCost}
            />
          ))}
        </div>
      ) : (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed">
          <p className="text-sm text-muted-foreground">Nenhuma recompensa encontrada</p>
        </div>
      )}

      <RedemptionDialog
        reward={selectedReward}
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setSelectedReward(null);
        }}
        onConfirm={handleConfirmRedemption}
        currentBalance={balance}
      />
    </section>
  );
}
