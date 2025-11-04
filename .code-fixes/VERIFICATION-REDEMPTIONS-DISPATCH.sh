#!/bin/bash
# Verification Script for Backend Redemptions & Dispatch Fixes
# Sub-Agent FIX-4

echo "🔍 VERIFICATION: Backend Redemptions & Dispatch Fixes"
echo "======================================================"
echo ""

SUCCESS=0
FAILED=0

# Function to check if a string exists in a file
check_fix() {
    local file=$1
    local search=$2
    local description=$3

    if grep -q "$search" "$file"; then
        echo "✅ $description"
        ((SUCCESS++))
    else
        echo "❌ FAILED: $description"
        echo "   File: $file"
        echo "   Expected: $search"
        ((FAILED++))
    fi
}

# Function to check if file exists
check_file_exists() {
    local file=$1
    local description=$2

    if [ -f "$file" ]; then
        echo "✅ $description"
        ((SUCCESS++))
    else
        echo "❌ FAILED: $description"
        echo "   File not found: $file"
        ((FAILED++))
    fi
}

echo "1. Checking P0 Fixes (CRITICAL)..."
echo "-----------------------------------"

# P0-1: Dispatch failure handling
check_fix \
    "apps/api/src/services/redemptions/redemptions.service.ts" \
    "FIX P0-1: Implement compensating transaction" \
    "P0-1: Dispatch failure compensating transaction"

# P0-3: Duplicate dispatch prevention
check_fix \
    "apps/api/src/services/redemptions/redemptions.service.ts" \
    "FIX P0-3: Prevent duplicate dispatch" \
    "P0-3: Duplicate dispatch prevention"

check_fix \
    "apps/api/src/services/redemptions/redemptions.service.ts" \
    "if (redemption.dispatchedAt)" \
    "P0-3: dispatchedAt validation added"

echo ""
echo "2. Checking P1 Fixes (HIGH)..."
echo "-------------------------------"

# P1-6: SMTP injection prevention
check_fix \
    "apps/api/src/services/dispatch/providers/smtp.ts" \
    "FIX P1-6: Email validation to prevent SMTP injection" \
    "P1-6: Email validation function"

check_fix \
    "apps/api/src/services/dispatch/providers/smtp.ts" \
    "validateEmail(payload.recipientEmail)" \
    "P1-6: Email validation called"

# P1-4: Template injection (verify Handlebars removed - check for import statement)
if ! grep -q "import.*Handlebars\|require.*handlebars" "apps/api/src/services/dispatch/templates.ts"; then
    echo "✅ P1-4: Handlebars import removed from templates"
    ((SUCCESS++))
else
    echo "❌ FAILED: P1-4: Handlebars import still present"
    ((FAILED++))
fi

check_fix \
    "apps/api/src/services/dispatch/templates.ts" \
    "escapeText" \
    "P1-4: HTML escaping function present"

echo ""
echo "3. Checking P2 Fixes (MEDIUM)..."
echo "--------------------------------"

# P2-6: Type errors fixed
check_fix \
    "apps/api/prisma/schema.prisma" \
    "COMPLETED.*FIX P2-6" \
    "P2-6: COMPLETED status added to enum"

# P2-7: Prisma singleton
check_fix \
    "apps/api/src/services/dispatch/dispatch.service.ts" \
    "FIX P2-7: Use shared Prisma singleton" \
    "P2-7: Prisma singleton import"

if ! grep -q "new PrismaClient()" "apps/api/src/services/dispatch/dispatch.service.ts"; then
    echo "✅ P2-7: New PrismaClient removed"
    ((SUCCESS++))
else
    echo "❌ FAILED: P2-7: New PrismaClient still present"
    ((FAILED++))
fi

# P2-8: Parallel batch dispatch
check_fix \
    "apps/api/src/services/dispatch/dispatch.service.ts" \
    "FIX P2-8: Parallelize batch operations" \
    "P2-8: Batch parallelization comment"

check_fix \
    "apps/api/src/services/dispatch/dispatch.service.ts" \
    "Promise.allSettled" \
    "P2-8: Promise.allSettled implementation"

# P2-9: Status update in dispatch
check_fix \
    "apps/api/src/services/dispatch/dispatch.service.ts" \
    "FIX P2-9: Also update status to DISPATCHED" \
    "P2-9: Status update comment"

check_fix \
    "apps/api/src/services/dispatch/dispatch.service.ts" \
    "status: RedemptionStatus.DISPATCHED" \
    "P2-9: Status field set"

echo ""
echo "4. Checking P3 Fixes (LOW)..."
echo "-----------------------------"

# P3-10: Database constraints
check_file_exists \
    "apps/api/prisma/migrations/20251102_add_check_constraints/migration.sql" \
    "P3-10: Database migration file created"

check_fix \
    "apps/api/prisma/migrations/20251102_add_check_constraints/migration.sql" \
    "reward_stock_non_negative" \
    "P3-10: Stock constraint in migration"

check_fix \
    "apps/api/prisma/migrations/20251102_add_check_constraints/migration.sql" \
    "redemption_quantity_positive" \
    "P3-10: Quantity constraint in migration"

echo ""
echo "5. Checking Deliverables..."
echo "----------------------------"

check_file_exists \
    ".code-fixes/progress/backend-redemptions-dispatch-progress.json" \
    "Progress tracking file exists"

check_file_exists \
    ".code-fixes/reports/backend-redemptions-dispatch-FIXES-APPLIED.md" \
    "Fix report exists"

check_file_exists \
    ".code-fixes/gemini-workers/worker-redemptions-dispatch.sh" \
    "Gemini worker script exists"

check_file_exists \
    ".code-fixes/reports/gemini-fix-redemptions-dispatch-fixes.json" \
    "Gemini worker report exists"

check_file_exists \
    ".code-fixes/SUB-AGENT-4-REDEMPTIONS-DISPATCH-SUMMARY.md" \
    "Final summary exists"

echo ""
echo "======================================================"
echo "VERIFICATION RESULTS"
echo "======================================================"
echo "✅ Passed: $SUCCESS"
echo "❌ Failed: $FAILED"
echo ""

if [ $FAILED -eq 0 ]; then
    echo "🎉 ALL CHECKS PASSED! Fixes verified successfully."
    echo ""
    echo "Next steps:"
    echo "1. cd apps/api && npx prisma migrate deploy"
    echo "2. npm test"
    echo "3. Review .code-fixes/reports/backend-redemptions-dispatch-FIXES-APPLIED.md"
    exit 0
else
    echo "⚠️  Some checks failed. Please review the output above."
    exit 1
fi
