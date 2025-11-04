"use client";

import { ImportUsersDialog } from "@/components/imports/import-users-dialog";
import { ImportPointsDialog } from "@/components/imports/import-points-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UploadIcon, UsersIcon, CoinsIcon, AlertCircleIcon } from "lucide-react";

export default function ImportsPage() {
  return (
    <section className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">Importações</h1>
        <p className="text-sm text-muted-foreground">
          Importe dados em massa através de arquivos CSV ou XLSX.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UsersIcon className="h-5 w-5" />
              Importar Usuários
            </CardTitle>
            <CardDescription>
              Cadastre ou atualize múltiplos usuários de uma só vez.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Funcionalidades</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Criação e atualização de usuários via CPF</li>
                <li>• Suporte para CSV e XLSX</li>
                <li>• Validação automática de CPF e email</li>
                <li>• Crédito de pontos iniciais (opcional)</li>
                <li>• Relatório de erros detalhado</li>
              </ul>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-xs text-blue-900">
                <strong>Campos obrigatórios:</strong> nome, cpf, email
              </p>
              <p className="text-xs text-blue-800 mt-1">
                <strong>Campos opcionais:</strong> telefone, endereco, pontos_iniciais
              </p>
            </div>

            <ImportUsersDialog />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CoinsIcon className="h-5 w-5" />
              Importar Pontos
            </CardTitle>
            <CardDescription>
              Distribua pontos para múltiplos usuários simultaneamente.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Funcionalidades</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Identificação de usuários por CPF, email ou ID</li>
                <li>• Modo pré-visualização (dry-run)</li>
                <li>• Idempotência via referência externa</li>
                <li>• Prevenção de duplicações</li>
                <li>• Validação de saldos e usuários</li>
              </ul>
            </div>

            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
              <p className="text-xs text-blue-900">
                <strong>Campos obrigatórios:</strong> cpf/email/user_id, pontos, descricao
              </p>
              <p className="text-xs text-blue-800 mt-1">
                <strong>Campos opcionais:</strong> referencia_externa
              </p>
            </div>

            <ImportPointsDialog />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircleIcon className="h-5 w-5" />
            Dicas e Boas Práticas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Antes de Importar</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Baixe o arquivo de exemplo e use-o como template</li>
                <li>• Verifique se todos os CPFs estão corretos (11 dígitos)</li>
                <li>• Certifique-se de que os emails são válidos</li>
                <li>• Para pontos, use o modo pré-visualização primeiro</li>
                <li>• Mantenha backups dos arquivos originais</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Formato dos Arquivos</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Use vírgula (,) como separador em arquivos CSV</li>
                <li>• A primeira linha deve conter os cabeçalhos</li>
                <li>• CPFs sem formatação (apenas números)</li>
                <li>• Tamanho máximo: 25MB por arquivo</li>
                <li>• Codificação recomendada: UTF-8</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Tratamento de Erros</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Linhas com erro são ignoradas automaticamente</li>
                <li>• Um relatório de erros é gerado se houver falhas</li>
                <li>• Corrija os erros e reimporte apenas as linhas problemáticas</li>
                <li>• Use referência externa para evitar duplicações</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Idempotência</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• Usuários: CPF é usado como chave única (upsert)</li>
                <li>• Pontos: Use referencia_externa para evitar duplicações</li>
                <li>• O sistema detecta arquivos já importados</li>
                <li>• Você pode reimportar com segurança se necessário</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
