import { useState } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setMessage("");

        if (!email) {
            setError("Please enter your email address.");
            return;
        }

        try {
            setLoading(true);
            await authApi.forgotPassword(email);

            setMessage("If an account exists with that email, a password reset link has been sent.");
        } catch (err) {
            setError(getErrorMessage(err, "Failed to send reset link. Please try again."));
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
                        <h1 className="font-heading text-3xl font-extrabold tracking-tight">Reset Password</h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Enter your email address and we'll send you a link to reset your password.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">{error}</p>}
                        {message && <p className="rounded-lg border border-primary/30 bg-accent px-3.5 py-2.5 text-sm text-accent-foreground">{message}</p>}

                        <div className="space-y-2">
                            <Label htmlFor="email">Email address</Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                disabled={loading || !!message}
                            />
                        </div>

                        {!message && (
                            <Button type="submit" className="w-full" size="lg" disabled={loading}>
                                {loading ? "Sending link..." : "Send Reset Link"}
                            </Button>
                        )}
                    </form>

                    <p className="mt-8 border-t border-border pt-6 text-sm text-muted-foreground">
                        Remember your password?{" "}
                        <Link to="/signin" className="font-medium text-primary hover:underline">Sign in</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
