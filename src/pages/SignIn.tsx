import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { storage } from "@/lib/storage";
import { Eye, EyeOff } from "lucide-react";
import { authApi } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";
import type { AuthRequiredState } from "@/hooks/use-require-auth";

const SignIn = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const authRequired =
    (location.state as Partial<AuthRequiredState> | null)?.reason === "auth-required"
      ? (location.state as AuthRequiredState)
      : null;
  // Send people back to the page they were on, except the landing page,
  // which redirects signed-in users to the dashboard anyway.
  const returnTo =
    authRequired?.from && authRequired.from !== "/" && !authRequired.from.startsWith("/signin")
      ? authRequired.from
      : "/dashboard";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);
      await authApi.login(email, password);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to sign in. Please check your credentials."));
      setLoading(false);
      return;
    }

    try {
      // Since the backend sets an HTTP-only cookie, we are logged in.
      storage.setIsLoggedIn(true);

      // Now check if their profile is complete
      const meData = await authApi.me().catch(() => null);

      if (meData) {
        // Determine if profile is complete based on backend user data.
        const backendUser = meData.user;

        if (backendUser) {
          storage.hydrateUserFromBackend(backendUser, email);
        }

        // It looks like your backend stores the extra onboarding info inside `profileDetail`
        // We check if `profileDetail` exists AND if the fields like bio or fullName are filled out
        const fullName = backendUser?.profileDetail?.fullName?.trim();
        const bio = backendUser?.profileDetail?.bio?.trim();
        const isComplete = Boolean(fullName && bio);

        if (isComplete) {
          storage.setOnboardingCompleted(true);
          navigate(returnTo, { replace: true });
        } else {
          storage.setOnboardingCompleted(false);
          navigate("/onboarding/step-1");
        }
      } else {
        // Fallback if the '/me' route fails for some reason
        if (!storage.getOnboardingCompleted()) {
          navigate("/onboarding/step-1");
        } else {
          navigate(returnTo, { replace: true });
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, "An error occurred during sign in."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="auth-stage flex flex-1 items-center justify-center px-4 py-12 md:py-20">
        <div className="auth-card w-full max-w-md">
          <div className="mb-8">
            <h1 className="font-heading text-3xl font-extrabold tracking-tight">Welcome back</h1>
            <p className="mt-2 text-sm text-muted-foreground">Sign in to your Weg account.</p>
          </div>
          {authRequired && (
            <p className="mb-4 rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground">
              Sign in to {authRequired.action}. New to Weg?{" "}
              <Link to="/signup" className="font-semibold text-primary hover:underline">
                Create a free account
              </Link>{" "}
              in under a minute.
            </p>
          )}
          {location.state?.reason === "session-expired" && (
            <p className="mb-4 rounded-lg border border-saffron/40 bg-saffron/10 px-4 py-3 text-sm text-foreground">
              Your session expired. Please sign in again.
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">{error}</p>}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <div className="flex justify-end">
                <Link to="/forgot-password" university-id="forgot-password-link" className="text-sm font-medium text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
          <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/signup" className="font-medium text-primary hover:underline">Sign up</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
