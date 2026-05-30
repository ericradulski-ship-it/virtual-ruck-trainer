import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Mountain, Activity, History, List, Play, Award } from "lucide-react";

export default function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Dashboard", icon: Mountain },
    { href: "/program", label: "Program", icon: Award },
    { href: "/workouts", label: "Workouts", icon: List },
    { href: "/run", label: "Run", icon: Play },
    { href: "/history", label: "History", icon: History },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar border-r border-sidebar-border hidden md:flex flex-col">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2 text-sidebar-foreground font-bold text-xl tracking-tight uppercase">
            <Mountain className="w-6 h-6 text-primary" />
            <span>VRT Tracker</span>
          </Link>
        </div>
        <nav className="flex-1 px-4 space-y-2">
          {links.map((link) => {
            const Icon = link.icon;
            const active =
              location === link.href ||
              (link.href !== "/" && location.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-border"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Mobile Nav */}
        <div className="md:hidden flex items-center justify-between p-4 border-b bg-card">
          <Link href="/" className="flex items-center gap-2 font-bold uppercase">
            <Mountain className="w-5 h-5 text-primary" />
            <span>VRT</span>
          </Link>
          <div className="flex gap-4">
            {links.map((l) => {
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={
                    location === l.href ? "text-primary" : "text-muted-foreground"
                  }
                >
                  <Icon className="w-5 h-5" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="p-4 md:p-8 max-w-5xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
