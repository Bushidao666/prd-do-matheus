"use client";

import { useState } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { exportReport, downloadBlob, generateReportFilename, type ReportType } from "@/lib/api/exports";
import { DownloadIcon, FileSpreadsheetIcon, CalendarIcon, FilterIcon } from "lucide-react";
import { toast } from "sonner";

export default function ReportsPage() {
  const { user } = useAuth();
  const [reportType, setReportType] = useState<ReportType>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState("all");
  const [partnerId, setPartnerId] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!user || user.role !== "ADMIN") {
      toast.error("Acesso negado. Apenas administradores podem exportar relatórios.");
      return;
    }

    setIsExporting(true);
    try {
      const blob = await exportReport({
        type: reportType,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        status: status !== "all" ? status : undefined,
        partnerId: partnerId || undefined,
      });

      const filename = generateReportFilename(reportType);
      downloadBlob(blob, filename);

      toast.success(`Relatório exportado com sucesso: ${filename}`);
    } catch (error) {
      console.error("Failed to export report:", error);
      toast.error("Erro ao exportar relatório. Tente novamente.");
    } finally {
      setIsExporting(false);
    }
  };

  const setQuickDateRange = (range: "7days" | "30days" | "thisMonth" | "allTime") => {
    const now = new Date();
    const start = new Date();

    switch (range) {
      case "7days":
        start.setDate(now.getDate() - 7);
        break;
      case "30days":
        start.setDate(now.getDate() - 30);
        break;
      case "thisMonth":
        start.setDate(1);
        break;
      case "allTime":
        setStartDate("");
        setEndDate("");
        return;
    }

    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(now.toISOString().split("T")[0]);
  };

  const getReportDescription = (type: ReportType) => {
    switch (type) {
      case "all":
        return "Exporta todas as informações do sistema em múltiplas planilhas (usuários, movimentações, resgates e recompensas).";
      case "users":
        return "Exporta informações detalhadas de todos os usuários cadastrados no sistema.";
      case "ledger":
        return "Exporta histórico completo de movimentações de pontos (ganhos, resgates e ajustes).";
      case "redemptions":
        return "Exporta histórico de resgates realizados pelos usuários.";
      case "rewards":
        return "Exporta catálogo de recompensas disponíveis e suas estatísticas.";
      default:
        return "";
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Exportar Relatórios</h1>
        <p className="text-sm text-muted-foreground">
          Exporte relatórios detalhados do sistema em formato Excel (XLSX).
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheetIcon className="h-5 w-5" />
              Configurar Relatório
            </CardTitle>
            <CardDescription>Selecione o tipo de relatório e aplique filtros opcionais.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reportType">Tipo de Relatório</Label>
              <Select value={reportType} onValueChange={(value) => setReportType(value as ReportType)}>
                <SelectTrigger id="reportType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Relatório Completo (Todas Planilhas)</SelectItem>
                  <SelectItem value="users">Relatório de Usuários</SelectItem>
                  <SelectItem value="ledger">Relatório de Movimentações</SelectItem>
                  <SelectItem value="redemptions">Relatório de Resgates</SelectItem>
                  <SelectItem value="rewards">Relatório de Recompensas</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">{getReportDescription(reportType)}</p>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4" />
                Período
              </Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuickDateRange("7days")}
                >
                  Últimos 7 dias
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuickDateRange("30days")}
                >
                  Últimos 30 dias
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuickDateRange("thisMonth")}
                >
                  Este mês
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQuickDateRange("allTime")}
                >
                  Todo período
                </Button>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="startDate">Data Inicial</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">Data Final</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            {(reportType === "redemptions" || reportType === "all") && (
              <div className="space-y-2">
                <Label htmlFor="status">Filtrar por Status (Resgates)</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="status">
                    <SelectValue placeholder="Todos os status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os status</SelectItem>
                    <SelectItem value="REQUESTED">Solicitado</SelectItem>
                    <SelectItem value="APPROVED">Aprovado</SelectItem>
                    <SelectItem value="REJECTED">Rejeitado</SelectItem>
                    <SelectItem value="CANCELLED">Cancelado</SelectItem>
                    <SelectItem value="DISPATCHED">Enviado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              className="w-full"
              size="lg"
              onClick={handleExport}
              disabled={isExporting}
            >
              {isExporting ? (
                <>
                  <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Exportando...
                </>
              ) : (
                <>
                  <DownloadIcon className="mr-2 h-4 w-4" />
                  Exportar Relatório
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações sobre Relatórios</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold">Formato de Exportação</h3>
              <p className="text-sm text-muted-foreground">
                Os relatórios são exportados em formato Excel (.xlsx) com formatação profissional,
                incluindo cabeçalhos em português e formatação de datas e números.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold">Conteúdo dos Relatórios</h3>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• <strong>Usuários:</strong> Dados cadastrais, função, status e estatísticas</li>
                <li>• <strong>Movimentações:</strong> Histórico completo de pontos (ganhos/resgates)</li>
                <li>• <strong>Resgates:</strong> Detalhes de resgates incluindo status e datas</li>
                <li>• <strong>Recompensas:</strong> Catálogo com informações e estatísticas de uso</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-semibold">Cache de Relatórios</h3>
              <p className="text-sm text-muted-foreground">
                Os relatórios são armazenados em cache por 15 minutos. Se você solicitar o mesmo
                relatório novamente dentro desse período, o sistema retornará a versão em cache
                para melhor performance.
              </p>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
              <p className="text-sm text-blue-900">
                <strong>Dica:</strong> Use filtros de data para reduzir o tamanho dos arquivos
                e facilitar a análise de períodos específicos.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
