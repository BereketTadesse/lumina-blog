import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

const Verify = () => {
    const { token } = useParams<{ token: string }>();
    const navigate = useNavigate();
    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
    const [message, setMessage] = useState("");

    useEffect(() => {
        const verifyEmail = async () => {
            if (!token) {
                setStatus("error");
                setMessage("Invalid verification link.");
                return;
            }

            try {
                const res = await fetch(`https://weg-blog.onrender.com/api/users/verify/${token}`, {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                });

                const data = await res.json();

                if (res.ok) {
                    setStatus("success");
                    setMessage(data.message || "Your email has been successfully verified! You can now log in to your account.");
                } else {
                    setStatus("error");
                    setMessage(data.message || "Verification failed. The link may have expired or is invalid.");
                }
            } catch (err) {
                setStatus("error");
                setMessage("An error occurred while connecting to the server. Please try again later.");
            }
        };

        verifyEmail();
    }, [token]);

    return (
        <div className="flex min-h-screen flex-col">
            <Navbar />
            <div className="flex flex-1 items-center justify-center px-4 py-12">
                <div className="w-full max-w-md animate-fade-in text-center p-8 bg-card border rounded-xl shadow-sm">
                    {status === "loading" && (
                        <div className="flex flex-col items-center space-y-4">
                            <Loader2 className="h-12 w-12 animate-spin text-primary" />
                            <h1 className="text-2xl font-bold">Verifying your email...</h1>
                            <p className="text-muted-foreground text-sm">Please wait while we confirm your account.</p>
                        </div>
                    )}

                    {status === "success" && (
                        <div className="flex flex-col items-center space-y-4">
                            <CheckCircle2 className="h-16 w-16 text-green-500" />
                            <h1 className="text-2xl font-bold text-foreground">Verified!</h1>
                            <p className="text-muted-foreground mb-4">{message}</p>
                            <Button className="w-full" size="lg" onClick={() => navigate("/signin")}>
                                Sign In Now
                            </Button>
                        </div>
                    )}

                    {status === "error" && (
                        <div className="flex flex-col items-center space-y-4">
                            <XCircle className="h-16 w-16 text-destructive" />
                            <h1 className="text-2xl font-bold text-foreground">Verification Failed</h1>
                            <p className="text-muted-foreground mb-4">{message}</p>
                            <div className="flex flex-col w-full gap-2">
                                <Button className="w-full" variant="outline" onClick={() => navigate("/signup")}>
                                    Go to Sign Up
                                </Button>
                                <Link to="/" className="text-sm font-medium text-primary hover:underline mt-2">
                                    Return to Home
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Verify;
