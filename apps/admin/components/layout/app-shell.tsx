"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LayoutDashboardIcon,
  UsersIcon,
  GiftIcon,
  HandshakeIcon,
  HistoryIcon,
  FileSpreadsheetIcon,
  UploadIcon,
  DownloadIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";

interface AppShellProps {
  children: ReactNode;
  section?: "dashboard" | "admin";
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboardIcon;
  adminOnly?: boolean;
}

const navigationItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboardIcon,
  },
  {
    label: "Catálogo",
    href: "/catalog",
    icon: GiftIcon,
  },
  {
    label: "Histórico",
    href: "/history",
    icon: HistoryIcon,
  },
  {
    label: "Usuários",
    href: "/users",
    icon: UsersIcon,
    adminOnly: true,
  },
  {
    label: "Parceiros",
    href: "/partners",
    icon: HandshakeIcon,
    adminOnly: true,
  },
  {
    label: "Recompensas",
    href: "/rewards",
    icon: GiftIcon,
    adminOnly: true,
  },
  {
    label: "Importações",
    href: "/imports",
    icon: UploadIcon,
    adminOnly: true,
  },
  {
    label: "Relatórios",
    href: "/reports",
    icon: FileSpreadsheetIcon,
    adminOnly: true,
  },
];

export function AppShell({ children, section = "dashboard" }: AppShellProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user?.role === "ADMIN";

  const filteredNavItems = navigationItems.filter(
    (item) => !item.adminOnly || isAdmin
  );

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-stone-200 bg-white shadow-sm">
        <div className="flex h-16 items-center gap-4 px-4 lg:px-6">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden"
          >
            {mobileMenuOpen ? (
              <XIcon className="h-6 w-6" />
            ) : (
              <MenuIcon className="h-6 w-6" />
            )}
          </button>

          {/* Logo com gradiente verde */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary-600 to-primary-500 text-white font-bold text-lg shadow-green">
              F
            </div>
            <div className="hidden md:block">
              <h1 className="font-display font-semibold text-lg text-foreground">
                Fidelidade Sustentável
              </h1>
              <p className="text-xs text-muted-foreground">
                Crescimento verde com pontos
              </p>
            </div>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-4">
            {user && (
              <div className="hidden items-center gap-3 sm:flex">
                <div className="text-right">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.role}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  <LogOutIcon className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar - Desktop */}
        <aside className="hidden h-full border-r border-stone-200 bg-white lg:block lg:w-64">
          <div className="flex h-full flex-col gap-2 p-4">
            <nav className="flex-1 space-y-1">
              {filteredNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

                return (
                  <Link
                    key={item.href}
                    href={item.href as any}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-green"
                        : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                    )}
                  >
                    <Icon className={cn("h-5 w-5", isActive && "text-primary-foreground")} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Sidebar - Mobile */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="fixed left-0 top-16 bottom-0 w-64 border-r border-stone-200 bg-white">
              <nav className="space-y-1 p-4">
                {filteredNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

                  return (
                    <Link
                      key={item.href}
                      href={item.href as any}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-green"
                          : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                      )}
                    >
                      <Icon className={cn("h-5 w-5", isActive && "text-primary-foreground")} />
                      {item.label}
                    </Link>
                  );
                })}

                {user && (
                  <div className="border-t border-stone-200 pt-4 mt-4">
                    <div className="px-3 py-2">
                      <p className="text-sm font-medium">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.role}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-danger hover:bg-danger/10 hover:text-danger"
                      onClick={handleLogout}
                    >
                      <LogOutIcon className="mr-2 h-4 w-4" />
                      Sair
                    </Button>
                  </div>
                )}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1">
          <div className="container p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
