PRD - Plataforma
Sustentabilidade
🧾 PRD — Programa de Fidelidade
Sustentável
1. Visão Geral
Criação de um aplicativo web (ou app híbrido) para um programa de
fidelidade voltado à sustentabilidade, no qual usuários acumulam pontos a
partir de ações ecológicas (ex: doação de materiais recicláveis) e podem trocálos por prêmios em um marketplace interno (shopping de parceiros).
O sistema possuirá duas interfaces principais:
1. Interface do usuário final (pessoa física) — onde o participante acumula
pontos e realiza resgates.
2. Interface do administrador/parceiro — onde são cadastrados parceiros,
produtos e pontuações.
Além disso, haverá três funções centrais:
Cadastro e gestão de usuários.
Cadastro de parceiros e recompensas.
Acúmulo e resgate de pontos.
2. Estrutura do Sistema
2.1. Interface 1 — Usuário (Pessoa Física)
Funcionalidades:
Cadastro de Usuário:
Campos: nome completo, CPF, e-mail, telefone, endereço (opcional),
senha.
Possibilidade de importação em massa via planilha (.xlsx / .csv).
PRD - Plataforma Sustentabilidade 1
Meta inicial: até 1.000 usuários na primeira etapa.
Painel do Usuário (Dashboard):
Exibição de saldo atual de pontos.
Histórico de atividades (ex: “Doação de 1kg de material reciclável — +10
pontos”).
Acesso ao shopping de recompensas.
Botão de “Resgatar prêmio”.
Shopping / Loja de Recompensas:
Lista de produtos e serviços disponíveis, com:
Nome, descrição curta, imagem, valor em pontos, nome do
parceiro.
Filtro por categoria ou parceiro.
Exibição da equivalência de pontos (ex: “1 ponto = R$10”).
Resgate de Prêmios:
Usuário seleciona o item e confirma o resgate.
O sistema gera um pedido (arquivo .txt básico) contendo:
Nome do usuário, produto, quantidade, valor em pontos, contato.
O pedido é enviado automaticamente ao parceiro por:
WhatsApp cadastrado (integração via API ou link “wa.me”)
ou e-mail cadastrado (envio simples, sem necessidade de
automação complexa).
2.2. Interface 2 — Parceiro / Administração
Funcionalidades:
Cadastro de Parceiros:
Campos: nome da empresa, responsável, telefone, e-mail, endereço,
WhatsApp.
Upload de logo (opcional).
Cadastro manual via painel ou importação via planilha.
PRD - Plataforma Sustentabilidade 2
Cadastro de Produtos / Recompensas:
Campos: nome do produto, imagem, descrição, valor em pontos,
estoque (opcional), parceiro vinculado.
Controle de status: ativo / inativo.
Gestão de Pontos:
Tabela de equivalência entre ação e pontos.
Exemplo: 1kg de reciclável = 10 pontos.
Possibilidade de lançar pontos manualmente para um usuário
específico (em caso de atividades pontuais).
Importação em massa via planilha (com colunas: CPF, pontos,
descrição da atividade).
Histórico de movimentações (auditoria básica).
3. Fluxo de Funcionamento
1. Admin importa mailing inicial (planilha com dados dos usuários).
2. Usuário é criado no sistema e recebe acesso ao painel.
3. Admin registra as atividades (doações, eventos, etc.) e lança pontos via
planilha ou painel.
4. Usuário acessa o app, visualiza saldo e catálogo de prêmios.
5. Usuário realiza resgate, sistema gera pedido (.txt) e envia via WhatsApp ou
e-mail ao parceiro.
6. Parceiro processa manualmente o pedido (entrega do produto ou serviço).
4. Integrações
Upload/Importação de planilha (.xlsx/.csv).
Envio automático de pedido:
WhatsApp: uso de link https://wa.me/{telefone}?text={mensagem} ou API Twilio / ZAPI.
E-mail: envio via SMTP (configuração padrão).
Exportação de relatórios (.xlsx) com usuários, pontos e resgates.
PRD - Plataforma Sustentabilidade 3
5. Regras de Negócio
Regra Descrição
R1
Cada ação cadastrada (ex: doação de material) gera pontos conforme
tabela definida.
R2 Usuário não pode resgatar prêmios acima do saldo atual.
R3 Cada parceiro tem seu próprio catálogo de prêmios.
R4
Pedido gerado deve ser enviado automaticamente via canal
cadastrado.
R5 Pontos podem ser ajustados manualmente por um administrador.
R6
O sistema deve registrar logs de todas as operações (cadastros,
lançamentos e resgates).
