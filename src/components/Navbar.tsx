import { Link, useNavigate, useLocation } from "react-router-dom";
import { storage } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { PenLine, Menu, X } from "lucide-react";
import { useState } from "react";

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isLoggedIn = storage.getIsLoggedIn();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    storage.logout();
    navigate("/");
    setMobileOpen(false);
  };

  const navLink = (to: string, label: string) => (
    <Link
      to={to}
      onClick={() => setMobileOpen(false)}
      className={`text-sm font-medium transition-colors hover:text-primary ${
        location.pathname === to ? "text-primary" : "text-muted-foreground"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
          <PenLine className="h-5 w-5 text-primary" />
          <span className="font-heading text-xl font-bold">Weg Blog</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex">
          {isLoggedIn ? (
            <>
              {navLink("/feed", "Feed")}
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

        {/* Mobile toggle */}
        <button
          className="md:hidden text-foreground"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <nav className="flex flex-col gap-4 border-t bg-background px-6 py-4 md:hidden animate-fade-in">
          {isLoggedIn ? (
            <>
              {navLink("/feed", "Feed")}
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
