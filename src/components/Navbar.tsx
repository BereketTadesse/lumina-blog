import { Link, useNavigate, useLocation } from "react-router-dom";
import { storage } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/NotificationBell";

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isLoggedIn = storage.getIsLoggedIn();
  const hasCompletedOnboarding = storage.getOnboardingCompleted();
  const [mobileOpen, setMobileOpen] = useState(false);
  const logoTarget = isLoggedIn
    ? hasCompletedOnboarding
      ? "/dashboard"
      : "/onboarding/step-1"
    : "/";

  const handleLogout = async () => {
    await storage.logoutFromBackend();
    navigate("/");
    setMobileOpen(false);
  };

  const navLink = (to: string, label: string) => {
    const active = location.pathname === to;
    return (
      <Link
        to={to}
        onClick={() => setMobileOpen(false)}
        aria-current={active ? "page" : undefined}
        className={`relative rounded-md px-1 py-1 text-[0.95rem] font-medium transition-colors hover:text-foreground ${
          active
            ? "text-foreground after:absolute after:inset-x-1 after:-bottom-[19px] after:h-[3px] after:rounded-full after:bg-primary"
            : "text-muted-foreground"
        }`}
      >
        {label}
      </Link>
    );
  };

  const links = isLoggedIn
    ? [
        ["/dashboard", "Dashboard"],
        ["/explore", "Explore"],
        ["/profile", "Profile"],
      ]
    : [];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link to={logoTarget} className="rounded-lg" onClick={() => setMobileOpen(false)}>
          <Logo size="sm" />
        </Link>

        {/* Desktop nav */}
        <div className="hidden flex-1 items-center justify-between md:flex">
          <nav className="ml-6 flex items-center gap-6" aria-label="Main">
            {links.map(([to, label]) => (
              <span key={to}>{navLink(to, label)}</span>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {isLoggedIn ? (
              <>
                <NotificationBell className="h-9 w-9 rounded-lg" />
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/signin">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/signup">Start writing</Link>
                </Button>
              </>
            )}
            <ThemeToggle />
          </div>
        </div>

        {/* Mobile toggle */}
        <div className="flex items-center gap-2 md:hidden">
          {isLoggedIn && <NotificationBell className="h-9 w-9 rounded-lg" />}
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav className="flex flex-col gap-1 border-t border-border bg-background px-6 py-4 md:hidden" aria-label="Main">
          {links.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`rounded-lg px-3 py-2.5 font-medium ${
                location.pathname === to ? "bg-accent text-accent-foreground" : "text-foreground hover:bg-secondary"
              }`}
            >
              {label}
            </Link>
          ))}
          <div className="mt-3 flex gap-2 border-t border-border pt-4">
            {isLoggedIn ? (
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Log out
              </Button>
            ) : (
              <>
                <Button asChild variant="outline" size="sm" className="flex-1">
                  <Link to="/signin" onClick={() => setMobileOpen(false)}>Sign in</Link>
                </Button>
                <Button asChild size="sm" className="flex-1">
                  <Link to="/signup" onClick={() => setMobileOpen(false)}>Start writing</Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};
