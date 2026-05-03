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
  HelpCircle
} from "lucide-react";

export function Sidebar() {
  const [location] = useLocation();

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Box History", href: "/boxes", icon: Box },
    { name: "Subscriptions", href: "/subscriptions", icon: Settings },
    { name: "Recommendations", href: "/recommendations", icon: ListOrdered },
    { name: "Preference Quiz", href: "/quiz", icon: HelpCircle },
    { name: "Reviews", href: "/reviews", icon: Star },
    { name: "Gifts", href: "/gifts", icon: Gift },
    { name: "Billing", href: "/billing", icon: CreditCard },
  ];

  const extraItems = [
    { name: "Vendor Portal", href: "/vendor", icon: Store },
    { name: "Analytics", href: "/analytics", icon: BarChart },
  ];

  return (
    <aside className="w-64 border-r border-border bg-sidebar flex flex-col h-full sticky top-0">
      <div className="p-6 border-b border-border">
        <h1 className="text-2xl font-serif italic text-primary font-bold">PersonaBox</h1>
        <p className="text-sm text-muted-foreground mt-1 font-sans">Curated for you</p>
      </div>

      <nav className="flex-1 py-6 px-4 space-y-1 font-sans overflow-y-auto">
        <div className="mb-4 px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Your Account
        </div>
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href}>
              <div className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${isActive ? 'bg-primary text-primary-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent'}`}>
                <item.icon size={18} />
                <span className="font-medium text-sm">{item.name}</span>
              </div>
            </Link>
          );
        })}

        <div className="mt-8 mb-4 px-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Platform
        </div>
        {extraItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href}>
              <div className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${isActive ? 'bg-primary text-primary-foreground' : 'text-sidebar-foreground hover:bg-sidebar-accent'}`}>
                <item.icon size={18} />
                <span className="font-medium text-sm">{item.name}</span>
              </div>
            </Link>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-3 px-2 py-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
            AJ
          </div>
          <div>
            <div className="text-sm font-medium text-sidebar-foreground">Alex Johnson</div>
            <div className="text-xs text-muted-foreground">alex.johnson@email.com</div>
          </div>
        </div>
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
