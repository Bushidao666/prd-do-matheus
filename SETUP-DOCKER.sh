#!/bin/bash

echo "🔧 Configurando permissões Docker..."
echo "====================================="
echo ""

# Adicionar usuário ao grupo docker
echo "Adicionando $USER ao grupo docker..."
sudo usermod -aG docker $USER

echo ""
echo "✅ Configuração completa!"
echo ""
echo "⚠️  IMPORTANTE: Você precisa fazer logout e login novamente, OU executar:"
echo ""
echo "   newgrp docker"
echo ""
echo "Depois, execute:"
echo ""
echo "   ./INICIA-TUDO.sh"
echo ""
