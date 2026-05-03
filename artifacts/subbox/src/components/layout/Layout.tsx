import React from "react";
import { Link, useLocation } from "wouter";
import {
  Box,
  LayoutDashboard,
  ListOrdered,
  Settings,
  CreditCard,
  Star,
  Gift,
  Store,
  BarChart,
  HelpCircle,
  LogOut,
  Package,
  TrendingUp,
  Users,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

const CUSTOMER_NAV = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Box History", href: "/boxes", icon: Box },
  { name: "Subscriptions", href: "/subscriptions", icon: Settings },
  { name: "Recommendations", href: "/recommendations", icon: ListOrdered },
  { name: "Preference Quiz", href: "/quiz", icon: HelpCircle },
  { name: "Reviews", href: "/reviews", icon: Star },
  { name: "Gifts", href: "/gifts", icon: Gift },
  { name: "Billing", href: "/billing", icon: CreditCard },
];

const VENDOR_NAV = [
  { name: "Vendor Dashboard", href: "/vendor", icon: Store },
  { name: "My Products", href: "/products", icon: ShoppingBag },
  { name: "Analytics", href: "/analytics", icon: BarChart },
];

const PLATFORM_NAV = [
  { name: "Vendor Portal", href: "/vendor", icon: Store },
  { name: "Analytics", href: "/analytics", icon: BarChart },
];

function NavItem({ name, href, icon: Icon, isActive }: { name: string; href: string; icon: React.ElementType; isActive: boolean }) {
  return (
    <Link href={href}>
      <div className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
        isActive
          ? "bg-sidebar-primary text-sidebar-primary-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent"
      }`}>
        <Icon size={18} />
        <span className="font-medium text-sm">{name}</span>
      </div>
    </Link>
  );
}

export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const isVendor = user?.role === "vendor";
  const mainNav = isVendor ? VENDOR_NAV : CUSTOMER_NAV;
  const platformNav = isVendor ? [] : PLATFORM_NAV;

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
    : "?";

  const handleLogout = async () => {
    await logout();
    toast({ title: "Signed out", description: "See you next time!" });
  };

  return (
    <aside className="w-64 border-r border-sidebar-border bg-sidebar flex flex-col h-full sticky top-0">
      {/* Brand */}
      <div className="p-6 border-b border-sidebar-border">
        <h1 className="text-2xl font-serif italic text-sidebar-primary font-bold">PersonaBox</h1>
        <p className="text-xs text-sidebar-foreground/60 mt-1 font-sans">
          {isVendor ? "Vendor Portal" : "Curated for you"}
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-4 space-y-1 font-sans overflow-y-auto">
        <div className="mb-3 px-2 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">
          {isVendor ? "My Store" : "Your Account"}
        </div>
        {mainNav.map(item => (
          <NavItem
            key={item.name}
            {...item}
            isActive={item.href === "/" ? location === "/" : location.startsWith(item.href)}
          />
        ))}

        {platformNav.length > 0 && (
          <>
            <div className="mt-6 mb-3 px-2 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">
              Platform
            </div>
            {platformNav.map(item => (
              <NavItem
                key={item.name}
                {...item}
                isActive={item.href === "/" ? location === "/" : location.startsWith(item.href)}
              />
            ))}
          </>
        )}
      </nav>

      {/* User footer */}
      <div className="p-4 border-t border-sidebar-border space-y-1">
        <div className="flex items-center gap-3 px-2 py-2 rounded-md">
          <div className="w-8 h-8 rounded-full bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary font-bold text-sm flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-sidebar-foreground truncate">
              {user ? `${user.firstName} ${user.lastName}` : "Guest"}
            </div>
            <div className="text-xs text-sidebar-foreground/50 truncate">{user?.email}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
          data-testid="button-logout"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </aside>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] w-full bg-background text-foreground font-sans">
      <Sidebar />
      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        <div className="flex-1 w-full max-w-6xl mx-auto p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
