#!/bin/bash
set -e

echo "🔧 Corrigindo estado das migrations..."
echo "======================================"
echo ""

# Deletar registros de migrations falhadas
echo "🧹 Limpando migrations falhadas do banco..."
docker exec fidelidade-postgres psql -U postgres -d app -c "DELETE FROM \"_prisma_migrations\" WHERE migration_name IN ('20251102022217_add_password_reset_token', '20251102022500_database_fixes');" 2>/dev/null || echo "Migrations não estavam registradas"

echo ""
echo "✅ Estado limpo! Migration corrigida:"
echo "   - redemptionId e attemptNumber agora com aspas duplas"
echo ""
echo "Agora execute:"
echo "  ./INICIA-TUDO.sh"
echo ""
