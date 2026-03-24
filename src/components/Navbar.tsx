import { Link, useNavigate, useLocation } from "react-router-dom";
import { storage } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Menu, X } from "lucide-react";
import { useState } from "react";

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

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      onClick={() => setMobileOpen(false)}
      className={`text-sm font-medium transition-colors hover:text-primary ${location.pathname === to ? "text-primary" : "text-muted-foreground"
        }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between">
        <Link to={logoTarget} className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
          <img
            src="/logo-white.jpg"
            alt="D7 Blog logo"
            className="h-10 w-auto rounded-md object-contain shadow-sm dark:hidden"
          />
          <img
            src="/logo-dark.jpg"
            alt="D7 Blog logo"
            className="hidden h-10 w-auto rounded-md object-contain shadow-sm dark:block"
          />
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-4 md:flex">
          <nav className="flex items-center gap-6">
            {isLoggedIn ? (
              <>
                {navLink("/dashboard", "Dashboard")}
                {navLink("/explore", "Explore")}
                {navLink("/profile", "Profile")}
                <Button variant="ghost" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                {navLink("/", "Home")}
                {navLink("/explore", "Explore")}
                <Link to="/signin" onClick={() => setMobileOpen(false)}>
                  <Button variant="ghost" size="sm">Sign In</Button>
                </Link>
                <Link to="/signup" onClick={() => setMobileOpen(false)}>
                  <Button size="sm">Sign Up</Button>
                </Link>
              </>
            )}
          </nav>
          <ThemeToggle />
        </div>

        {/* Mobile toggle */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            className="text-foreground"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav className="animate-fade-in flex flex-col gap-4 border-t border-border/70 bg-background/95 px-6 py-4 md:hidden">
          {isLoggedIn ? (
            <>
              {navLink("/dashboard", "Dashboard")}
              {navLink("/explore", "Explore")}
              {navLink("/profile", "Profile")}
              <Button variant="ghost" size="sm" className="w-fit" onClick={handleLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              {navLink("/", "Home")}
              {navLink("/explore", "Explore")}
              <Link to="/signin" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link to="/signup" onClick={() => setMobileOpen(false)}>
                <Button size="sm">Sign Up</Button>
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  );
};
