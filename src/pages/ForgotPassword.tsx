import { useState } from "react";
import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
            const res = await fetch("https://weg-blog.onrender.com/api/users/forgotPassword", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Failed to send reset link. Please try again.");
            }

            setMessage("If an account exists with that email, a password reset link has been sent.");
        } catch (err: any) {
            setError(err.message || "An error occurred.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col">
            <Navbar />
            <div className="flex flex-1 items-center justify-center px-4 py-12">
                <div className="w-full max-w-md animate-fade-in">
                    <div className="text-center mb-8">
                        <h1 className="font-heading text-3xl font-bold">Reset Password</h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Enter your email address and we'll send you a link to reset your password.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && <p className="text-sm text-destructive text-center">{error}</p>}
                        {message && <p className="text-sm text-green-600 text-center bg-green-50 p-3 rounded-md border border-green-200">{message}</p>}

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

                    <p className="mt-6 text-center text-sm text-muted-foreground">
                        Remember your password?{" "}
                        <Link to="/signin" className="font-medium text-primary hover:underline">Sign In</Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
