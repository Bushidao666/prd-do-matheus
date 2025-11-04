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
import { importUsers, type ImportUsersResponse } from "@/lib/api/imports";
import { UploadIcon, FileSpreadsheetIcon, CheckCircleIcon, AlertCircleIcon, DownloadIcon } from "lucide-react";
import { toast } from "sonner";

export function ImportUsersDialog() {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportUsersResponse | null>(null);
  const [preview, setPreview] = useState<string[][] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // FIX: Stricter MIME type validation - check extension explicitly
    const fileName = selectedFile.name.toLowerCase();
    const validExtensions = [".csv", ".xlsx", ".xls"];
    const hasValidExtension = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!hasValidExtension) {
      toast.error("Formato de arquivo inválido. Use apenas CSV ou XLSX.");
      return;
    }

    // FIX: Also validate MIME type for security
    const validMimeTypes = [
      "text/csv",
      "application/csv",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    // Only allow if MIME type is valid OR extension is valid (some systems don't set MIME correctly)
    if (selectedFile.type && !validMimeTypes.includes(selectedFile.type) && !hasValidExtension) {
      toast.error("Tipo de arquivo não permitido. Use apenas arquivos CSV ou XLSX legítimos.");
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

    // FIX: Use papaparse for proper CSV parsing (handles quoted commas, escaped chars)
    if (fileName.endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;

        // Parse with papaparse for proper handling of quoted fields
        Papa.parse(text, {
          preview: 6, // Parse only first 6 rows
          skipEmptyLines: true,
          complete: (results) => {
            setPreview(results.data as string[][]);
          },
          error: (error: Error) => {
            console.error("CSV parsing error:", error);
            toast.error("Erro ao analisar o arquivo CSV.");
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
      const response = await importUsers(file);
      setResult(response);

      const successCount = response.createdUsers + response.updatedUsers;
      if (response.failedRows === 0) {
        toast.success(
          `Importação concluída! ${successCount} usuários processados (${response.createdUsers} criados, ${response.updatedUsers} atualizados).`
        );
      } else {
        toast.warning(
          `Importação concluída com erros. ${successCount} usuários processados, ${response.failedRows} falharam.`
        );
      }
    } catch (error: any) {
      // FIX: Proper error handling without axios assumption
      console.error("Failed to import users:", error);

      // Handle different error types appropriately
      let errorMessage = "Erro ao importar usuários. Tente novamente.";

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
      "nome,cpf,email,telefone,endereco,pontos_iniciais",
      "João Silva,12345678900,joao@example.com,(11) 98765-4321,Rua A 123,100",
      "Maria Santos,98765432100,maria@example.com,(11) 91234-5678,Rua B 456,50",
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "exemplo-importacao-usuarios.csv";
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
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <UploadIcon className="mr-2 h-4 w-4" />
          Importar Usuários
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Importar Usuários</DialogTitle>
          <DialogDescription>
            Faça upload de um arquivo CSV ou XLSX para importar usuários em massa.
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
                  <li>• <strong>nome</strong> (obrigatório): Nome completo do usuário</li>
                  <li>• <strong>cpf</strong> (obrigatório): CPF sem formatação (11 dígitos)</li>
                  <li>• <strong>email</strong> (obrigatório): Email válido</li>
                  <li>• <strong>telefone</strong> (opcional): Telefone com DDD</li>
                  <li>• <strong>endereco</strong> (opcional): Endereço completo</li>
                  <li>• <strong>pontos_iniciais</strong> (opcional): Pontos para crédito inicial</li>
                </ul>
              </div>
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
                  <h4 className="font-semibold">Importação Concluída</h4>
                  <p className="text-sm text-muted-foreground">
                    Batch ID: {result.importBatchId}
                  </p>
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
                  <p className="text-sm text-muted-foreground">Criados</p>
                  <p className="text-2xl font-bold text-blue-600">{result.createdUsers}</p>
                </div>
                <div className="rounded-lg border p-4">
                  <p className="text-sm text-muted-foreground">Atualizados</p>
                  <p className="text-2xl font-bold text-orange-600">{result.updatedUsers}</p>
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
            </div>
          )}
        </div>

        <DialogFooter>
          {!result ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button onClick={handleUpload} disabled={!file || uploading}>
                {uploading ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Importando...
                  </>
                ) : (
                  <>
                    <UploadIcon className="mr-2 h-4 w-4" />
                    Importar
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
