import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { storage } from "@/lib/storage";

type State =
  | { status: "loading" }
  | { status: "success"; email: string }
  | { status: "error"; title: string; message: string };

/** Opened from the link emailed to a new address (step 2 of changing email). */
const ConfirmEmail = () => {
  const { token = "" } = useParams<{ token: string }>();
  const queryClient = useQueryClient();
  const [state, setState] = useState<State>({ status: "loading" });
  // The link works once: guard against StrictMode running this effect twice.
  const started = useRef<string | null>(null);
  const loggedIn = storage.getIsLoggedIn();

  useEffect(() => {
    if (started.current === token) return;
    started.current = token;

    if (!token) {
      setState({ status: "error", title: "Link not valid", message: "This link is incomplete. Request a new one in Settings." });
      return;
    }

    authApi
      .confirmEmail(token)
      .then((res) => {
        const email = typeof res.email === "string" ? res.email : "";
        setState({ status: "success", email });
        if (storage.getIsLoggedIn()) {
          const user = storage.getUser();
          if (user && email) storage.setUser({ ...user, email });
          void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
        }
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 409) {
          setState({ status: "error", title: "Email already in use", message: "This email is now used by another account." });
        } else if (error instanceof ApiError && error.status === 400) {
          setState({
            status: "error",
            title: "Link no longer valid",
            message: "This link has expired, was already used, or was replaced by a newer one. Request a new one in Settings.",
          });
        } else {
          setState({
            status: "error",
            title: "Couldn't confirm your email",
            message: "We couldn't reach the server. Check your connection and reload this page.",
          });
        }
      });
  }, [token, queryClient]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="auth-stage flex flex-1 items-center justify-center px-4 py-12 md:py-20">
        <div className="auth-card w-full max-w-md text-center">
          {state.status === "loading" && (
            <div className="flex flex-col items-center gap-4" role="status">
              <Loader2 className="h-12 w-12 animate-spin text-primary" aria-hidden="true" />
              <h1 className="text-2xl font-bold">Confirming your new email...</h1>
            </div>
          )}

          {state.status === "success" && (
            <div className="flex flex-col items-center gap-4">
              <CheckCircle2 className="h-16 w-16 text-primary" aria-hidden="true" />
              <h1 className="text-2xl font-bold">Email changed</h1>
              <p className="text-muted-foreground">
                {state.email ? (
                  <>
                    Your email is now <span className="font-semibold text-foreground">{state.email}</span>. Use it the
                    next time you log in.
                  </>
                ) : (
                  "Your email was changed. Use the new address the next time you log in."
                )}
              </p>
              <Button asChild className="w-full" size="lg">
                <Link to={loggedIn ? "/settings" : "/signin"}>{loggedIn ? "Back to settings" : "Sign in"}</Link>
              </Button>
            </div>
          )}

          {state.status === "error" && (
            <div className="flex flex-col items-center gap-4">
              <XCircle className="h-16 w-16 text-destructive" aria-hidden="true" />
              <h1 className="text-2xl font-bold">{state.title}</h1>
              <p className="text-muted-foreground">{state.message}</p>
              <Button asChild variant="outline" className="w-full">
                <Link to={loggedIn ? "/settings" : "/signin"}>{loggedIn ? "Go to settings" : "Sign in"}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConfirmEmail;
