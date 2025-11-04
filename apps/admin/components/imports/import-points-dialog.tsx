"use client";

import { useState, useRef } from "react";
import Papa from "papaparse";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { importPoints, type ImportPointsResponse } from "@/lib/api/imports";
import { UploadIcon, FileSpreadsheetIcon, CheckCircleIcon, AlertCircleIcon, DownloadIcon, EyeIcon } from "lucide-react";
import { toast } from "sonner";

export function ImportPointsDialog() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dryRun, setDryRun] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportPointsResponse | null>(null);
  const [preview, setPreview] = useState<string[][] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    const validTypes = [
      "text/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];
    if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(csv|xlsx?)$/i)) {
      toast.error("Formato de arquivo inválido. Use CSV ou XLSX.");
      return;
    }

    // Validate file size (25MB)
    if (selectedFile.size > 25 * 1024 * 1024) {
      toast.error("Arquivo muito grande. O tamanho máximo é 25MB.");
      return;
    }

    setFile(selectedFile);
    setResult(null);
    setPreview(null);

    // Parse CSV preview (first 5 rows)
    if (selectedFile.type === "text/csv" || selectedFile.name.endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result;

        // Type guard: ensure result is string
        if (typeof result !== 'string') {
          toast.error("Erro ao ler arquivo. Formato inválido.");
          return;
        }

        // Use papaparse for proper CSV parsing
        Papa.parse(result, {
          preview: 6, // Header + 5 rows
          skipEmptyLines: true,
          complete: (results) => {
            setPreview(results.data as string[][]);
          },
          error: (error: Error) => {
            toast.error(`Erro ao processar CSV: ${error.message}`);
          },
        });
      };
      reader.readAsText(selectedFile);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Selecione um arquivo primeiro.");
      return;
    }

    setUploading(true);
    try {
      const response = await importPoints(file, dryRun);
      setResult(response);

      if (dryRun) {
        toast.success(
          `Pré-visualização concluída! ${response.processedRows} linhas validadas, ${response.totalPointsProcessed} pontos serão distribuídos.`
        );
      } else {
        if (response.failedRows === 0) {
          toast.success(
            `Importação concluída! ${response.processedRows} pontos importados, ${response.totalPointsProcessed} pontos distribuídos.`
          );
        } else {
          toast.warning(
            `Importação concluída com erros. ${response.processedRows} processados, ${response.failedRows} falharam.`
          );
        }
      }
    } catch (error: any) {
      // FIX: Proper error handling without axios assumption
      console.error("Failed to import points:", error);

      // Handle different error types appropriately
      let errorMessage = "Erro ao importar pontos. Tente novamente.";

      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (error?.response?.data?.message) {
        // Backwards compatibility for axios errors
        errorMessage = error.response.data.message;
      }

      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadSample = () => {
    const csvContent = [
      "cpf,pontos,descricao,referencia_externa",
      "12345678900,100,Doação de recicláveis - Janeiro 2025,REF-001",
      "98765432100,50,Participação em evento de reciclagem,REF-002",
      "11122233344,75,Coleta de óleo usado,REF-003",
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "exemplo-importacao-pontos.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast.success("Arquivo de exemplo baixado!");
  };

  const handleClose = () => {
    setOpen(false);
    setFile(null);
    setPreview(null);
    setResult(null);
    setDryRun(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleConfirmImport = () => {
    setDryRun(false);
    setResult(null);
    // User will need to click import again to actually import
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UploadIcon className="mr-2 h-4 w-4" />
          Importar Pontos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Importar Pontos</DialogTitle>
          <DialogDescription>
            Faça upload de um arquivo CSV ou XLSX para importar pontos em massa.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!result ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="file">Arquivo (CSV ou XLSX)</Label>
                <div className="flex gap-2">
                  <input
                    ref={fileInputRef}
                    id="file"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileChange}
                    className="flex-1 text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadSample}
                  >
                    <DownloadIcon className="mr-2 h-4 w-4" />
                    Exemplo
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tamanho máximo: 25MB. Formatos aceitos: CSV, XLSX
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="dryRun"
                  checked={dryRun}
                  onCheckedChange={(checked) => setDryRun(checked as boolean)}
                />
                <Label
                  htmlFor="dryRun"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Modo pré-visualização (não salvar alterações)
                </Label>
              </div>

              {file && (
                <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheetIcon className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(2)} KB
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {preview && (
                <div className="space-y-2">
                  <Label>Pré-visualização (primeiras 5 linhas)</Label>
                  <div className="rounded-lg border overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted">
                        <tr>
                          {preview[0]?.map((header, i) => (
                            <th key={i} className="px-4 py-2 text-left font-medium">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {preview.slice(1).map((row, i) => (
                          <tr key={i} className="border-t">
                            {row.map((cell, j) => (
                              <td key={j} className="px-4 py-2">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                <h4 className="font-semibold text-sm text-blue-900 mb-2">Formato do arquivo</h4>
                <p className="text-xs text-blue-800 mb-2">
                  O arquivo deve conter as seguintes colunas:
                </p>
                <ul className="text-xs text-blue-800 space-y-1">
                  <li>• <strong>cpf</strong> ou <strong>email</strong> ou <strong>user_id</strong> (obrigatório): Identificador do usuário</li>
                  <li>• <strong>pontos</strong> (obrigatório): Quantidade de pontos a creditar (número positivo)</li>
                  <li>• <strong>descricao</strong> (obrigatório): Descrição da movimentação</li>
                  <li>• <strong>referencia_externa</strong> (opcional): Referência única para evitar duplicações</li>
                </ul>
              </div>

              {dryRun && (
                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                  <p className="text-sm text-yellow-900">
                    <strong>Modo pré-visualização ativo:</strong> Nenhuma alteração será salva.
                    Desmarque a opção acima para realizar a importação.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-lg border p-4">
                {result.failedRows === 0 ? (
                  <CheckCircleIcon className="h-8 w-8 text-green-600" />
                ) : (
                  <AlertCircleIcon className="h-8 w-8 text-yellow-600" />
                )}
                <div className="flex-1">
                  <h4 className="font-semibold">
                    {dryRun ? "Pré-visualização Concluída" : "Importação Concluída"}
                  </h4>
                  {!dryRun && (
                    <p className="text-sm text-muted-foreground">
                      Batch ID: {result.importBatchId}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-muted-foreground">Total de Linhas</p>
                  <p className="text-2xl font-bold">{result.totalRows}</p>
                </div>
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-muted-foreground">Processadas</p>
                  <p className="text-2xl font-bold text-green-600">{result.processedRows}</p>
                </div>
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-muted-foreground">Total de Pontos</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {result.totalPointsProcessed.toLocaleString("pt-BR")}
                  </p>
                </div>
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-muted-foreground">Usuários Afetados</p>
                  <p className="text-2xl font-bold text-purple-600">{result.users.length}</p>
                </div>
                {result.failedRows > 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 col-span-2">
                    <p className="text-sm text-red-900">Erros</p>
                    <p className="text-2xl font-bold text-red-600">{result.failedRows}</p>
                    {result.errorReportUrl && (
                      <a
                        href={result.errorReportUrl}
                        download
                        className="text-sm text-red-700 underline mt-2 inline-block"
                      >
                        Baixar relatório de erros
                      </a>
                    )}
                  </div>
                )}
              </div>

              {result.users.length > 0 && (
                <div className="space-y-2">
                  <Label>Usuários Afetados (primeiros 10)</Label>
                  <div className="max-h-48 overflow-y-auto rounded-lg border">
                    {result.users.slice(0, 10).map((user, i) => (
                      <div key={i} className="border-b p-3 last:border-b-0">
                        <p className="text-sm font-medium">{user.cpf}</p>
                        <p className="text-xs text-muted-foreground">
                          +{user.delta} pontos | Novo saldo: {user.balance.toLocaleString("pt-BR")}
                        </p>
                      </div>
                    ))}
                    {result.users.length > 10 && (
                      <p className="p-3 text-xs text-muted-foreground">
                        + {result.users.length - 10} usuários adicionais
                      </p>
                    )}
                  </div>
                </div>
              )}

              {result.validationFailures && result.validationFailures.length > 0 && (
                <div className="space-y-2">
                  <Label>Erros de Validação</Label>
                  <div className="max-h-48 overflow-y-auto rounded-lg border">
                    {result.validationFailures.slice(0, 10).map((failure, i) => (
                      <div key={i} className="border-b p-3 last:border-b-0">
                        <p className="text-sm font-medium">Linha {failure.rowNumber}</p>
                        <p className="text-xs text-muted-foreground">{failure.message}</p>
                      </div>
                    ))}
                    {result.validationFailures.length > 10 && (
                      <p className="p-3 text-xs text-muted-foreground">
                        + {result.validationFailures.length - 10} erros adicionais
                      </p>
                    )}
                  </div>
                </div>
              )}

              {dryRun && result.failedRows === 0 && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                  <p className="text-sm text-green-900">
                    <strong>Validação bem-sucedida!</strong> Você pode agora realizar a importação.
                  </p>
                  <Button
                    onClick={handleConfirmImport}
                    className="mt-3"
                    size="sm"
                  >
                    Confirmar e Importar
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {!result || dryRun ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button onClick={handleUpload} disabled={!file || uploading}>
                {uploading ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    {dryRun ? "Validando..." : "Importando..."}
                  </>
                ) : (
                  <>
                    {dryRun ? (
                      <>
                        <EyeIcon className="mr-2 h-4 w-4" />
                        Pré-visualizar
                      </>
                    ) : (
                      <>
                        <UploadIcon className="mr-2 h-4 w-4" />
                        Importar
                      </>
                    )}
                  </>
                )}
              </Button>
            </>
          ) : (
            <Button onClick={handleClose}>Fechar</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
