#!/bin/bash
set -e

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║           GLOBAL VALIDATION - ALL APPS                       ║"
echo "╚══════════════════════════════════════════════════════════════╝"

ERRORS=0

# Backend
echo ""
echo "🔧 VALIDATING BACKEND..."
cd apps/api 2>/dev/null || { echo "❌ apps/api directory not found"; ERRORS=$((ERRORS + 1)); cd ../..; }
if [ -d "$(pwd)/apps/api" ]; then
  cd apps/api
  if npx tsc --noEmit 2>&1 | grep -q "error TS"; then
    echo "❌ Backend TypeScript: FAIL"
    ERRORS=$((ERRORS + 1))
  else
    echo "✅ Backend TypeScript: PASS"
  fi

  if npm test 2>&1 | grep -q "passing"; then
    echo "✅ Backend Tests: PASS"
  else
    echo "❌ Backend Tests: FAIL"
    ERRORS=$((ERRORS + 1))
  fi
  cd ../..
fi

# Frontend
echo ""
echo "🎨 VALIDATING FRONTEND..."
if [ -d "apps/admin" ]; then
  cd apps/admin
  if npx tsc --noEmit 2>&1 | grep -q "error TS"; then
    echo "❌ Frontend TypeScript: FAIL"
    ERRORS=$((ERRORS + 1))
  else
    echo "✅ Frontend TypeScript: PASS"
  fi

  if npm run build 2>&1 | grep -q "Compiled successfully\|compiled successfully\|built successfully"; then
    echo "✅ Frontend Build: PASS"
  else
    echo "❌ Frontend Build: FAIL"
    ERRORS=$((ERRORS + 1))
  fi
  cd ../..
fi

# Mobile
echo ""
echo "📱 VALIDATING MOBILE..."
if [ -d "apps/mobile" ]; then
  cd apps/mobile
  if npx tsc --noEmit 2>&1 | grep -q "error TS"; then
    echo "❌ Mobile TypeScript: FAIL"
    ERRORS=$((ERRORS + 1))
  else
    echo "✅ Mobile TypeScript: PASS"
  fi
  cd ../..
fi

# Database
echo ""
echo "🗄️  VALIDATING DATABASE..."
if docker ps 2>/dev/null | grep -q postgres; then
  echo "✅ PostgreSQL: RUNNING"
else
  echo "⚠️  PostgreSQL: NOT RUNNING (will be started by agent)"
fi

# Summary
echo ""
echo "╔══════════════════════════════════════════════════════════════╗"
if [ $ERRORS -eq 0 ]; then
  echo "║           ✅ ALL VALIDATIONS PASSED                          ║"
  echo "║           Project is ready for next phase                    ║"
else
  echo "║           ❌ $ERRORS VALIDATION(S) FAILED                        ║"
  echo "║           Agents will fix these issues                       ║"
fi
echo "╚══════════════════════════════════════════════════════════════╝"

exit $ERRORS
