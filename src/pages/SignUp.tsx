import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { storage } from "@/lib/storage";
import { Eye, EyeOff } from "lucide-react";
import { authApi } from "@/lib/api/auth";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { USERNAME_PATTERN } from "@/lib/utils";

const SignUp = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const validate = () => {
    const e: Record<string, string> = {};
    if (!USERNAME_PATTERN.test(form.username.trim()))
      e.username = "Username must be 3-30 characters: letters, numbers and _ only.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Please enter a valid email.";
    if (form.password.length < 8) e.password = "Password must be at least 8 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    try {
      setLoading(true);
      await authApi.register({
        username: form.username.trim(),
        email: form.email,
        password: form.password,
      });

      setSuccessMessage("Account created successfully! Please verify your email before logging in.");

      // Optionally redirect to signin after a few seconds
      setTimeout(() => {
        navigate("/signin");
      }, 4000);

    } catch (err) {
      const message = getErrorMessage(err, "Failed to create account. Please try again.");
      // A taken or invalid username belongs next to its field.
      if (err instanceof ApiError && /^(this )?username/i.test(message)) {
        setErrors((current) => ({ ...current, username: message }));
      } else {
        setServerError(message);
      }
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
            <h1 className="font-heading text-3xl font-extrabold tracking-tight">Create your account</h1>
            <p className="mt-2 text-sm text-muted-foreground">Join Weg and start sharing your ideas.</p>
          </div>

          {successMessage ? (
            <div className="rounded-lg border border-primary/30 bg-accent p-5 text-accent-foreground">
              <h2 className="text-xl font-semibold mb-2">Check your email!</h2>
              <p>{successMessage}</p>
              <Button
                className="mt-4"
                variant="outline"
                onClick={() => navigate("/signin")}
              >
                Go to sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {serverError && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">{serverError}</p>}
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, "_") })}
                  placeholder="abebe_k"
                  maxLength={30}
                  autoComplete="username"
                  aria-describedby={errors.username ? "username-error" : undefined}
                  aria-invalid={Boolean(errors.username)}
                />
                {errors.username && (
                  <p id="username-error" className="text-xs text-destructive">{errors.username}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Min 8 characters"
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
                {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Creating account..." : "Create account"}
              </Button>
            </form>
          )}

          {!successMessage && (
            <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/signin" className="font-medium text-primary hover:underline">Sign in</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignUp;
