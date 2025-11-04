#!/bin/bash

# Database Setup Script for Rewards Platform
# This script automates the database setup process

set -e  # Exit on any error

echo "🗄️  Rewards Platform - Database Setup"
echo "======================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "prisma/schema.prisma" ]; then
    echo -e "${RED}❌ Error: prisma/schema.prisma not found${NC}"
    echo "Please run this script from apps/api directory"
    exit 1
fi

echo -e "${YELLOW}Step 1: Checking PostgreSQL connection...${NC}"

# Check if database is accessible
if npx prisma db pull --force 2>/dev/null; then
    echo -e "${GREEN}✅ PostgreSQL is accessible${NC}"
else
    echo -e "${RED}❌ Cannot connect to PostgreSQL${NC}"
    echo ""
    echo "Please ensure PostgreSQL is running:"
    echo "  - Docker: docker compose up -d postgres"
    echo "  - Local: sudo systemctl start postgresql"
    echo ""
    echo "Check your DATABASE_URL in .env file:"
    cat .env | grep DATABASE_URL
    exit 1
fi

echo ""
echo -e "${YELLOW}Step 2: Applying migrations...${NC}"

# Apply migrations
npx prisma migrate deploy

echo -e "${GREEN}✅ Migrations applied successfully${NC}"

echo ""
echo -e "${YELLOW}Step 3: Generating Prisma Client...${NC}"

# Generate Prisma Client
npx prisma generate

echo -e "${GREEN}✅ Prisma Client generated${NC}"

echo ""
echo -e "${YELLOW}Step 4: Running seed script...${NC}"

# Run seed
npx prisma db seed

echo -e "${GREEN}✅ Database seeded successfully${NC}"

echo ""
echo "======================================"
echo -e "${GREEN}🎉 Database setup completed!${NC}"
echo ""
echo "📊 Summary:"
echo "  - 8 tables created (User, Partner, Reward, etc.)"
echo "  - 11 ENUMs configured"
echo "  - Sample data inserted:"
echo "    • 3 users (1 admin, 1 partner, 1 member)"
echo "    • 2 partners"
echo "    • 3 rewards"
echo "    • Ledger entries, redemptions, audit logs"
echo ""
echo "🔑 Test Credentials:"
echo "  Admin:   admin@rewards.com / senha123"
echo "  Partner: admin@acmecorp.com / senha123"
echo "  Member:  member@example.com / senha123"
echo ""
echo "🚀 Next steps:"
echo "  - View data: npx prisma studio"
echo "  - Start API: npm run dev"
echo ""
