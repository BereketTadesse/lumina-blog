import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppLayout } from "@/components/layout/AppLayout";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { NOTIFICATIONS_RECONNECT_EVENT } from "@/lib/notifications";
import { storage } from "@/lib/storage";

const WRONG_PASSWORD = "Current password is incorrect";

const serverMessage = (error: unknown) => (error instanceof ApiError ? error.serverMessage : undefined);

/** A wrong current password comes back as 400 with this message (deliberately not 401). */
const isWrongPassword = (error: unknown) =>
  error instanceof ApiError && error.status === 400 && (error.serverMessage ?? "").includes(WRONG_PASSWORD);

const meKey = ["auth", "me"] as const;

const Section = ({ title, description, children, danger = false }: {
  title: string;
  description: string;
  children: ReactNode;
  danger?: boolean;
}) => (
  <section className={`rounded-xl border bg-card p-6 ${danger ? "border-destructive/40" : "border-border"}`}>
    <h2 className={`font-heading text-xl font-bold ${danger ? "text-destructive" : ""}`}>{title}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    <div className="mt-5">{children}</div>
  </section>
);

const FieldError = ({ id, children }: { id: string; children?: string }) =>
  children ? (
    <p id={id} role="alert" className="mt-1.5 text-sm text-destructive">
      {children}
    </p>
  ) : null;

// --- Change password ---------------------------------------------------------

const ChangePassword = () => {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: typeof errors = {};
    if (next.length < 8) found.next = "Use at least 8 characters.";
    else if (new TextEncoder().encode(next).length > 72) found.next = "That's too long. Use a shorter password.";
    else if (next === current) found.next = "Choose a password different from your current one.";
    if (confirm !== next) found.confirm = "The two new passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const res = await authApi.changePassword(current, next);
      toast.success(
        (typeof res.message === "string" && res.message) || "Password changed. Other devices have been logged out.",
      );
      setCurrent("");
      setNext("");
      setConfirm("");
      // The server closes the notification stream; reopen it with the new login cookie.
      window.dispatchEvent(new Event(NOTIFICATIONS_RECONNECT_EVENT));
    } catch (error) {
      if (isWrongPassword(error)) setErrors({ current: WRONG_PASSWORD + "." });
      else if (error instanceof ApiError && error.status === 409)
        setErrors({ form: "Your password was just changed by another request. Try again." });
      else if (error instanceof ApiError && error.status === 400)
        setErrors({ next: serverMessage(error) ?? "Check the new password and try again." });
      else setErrors({ form: "Your password wasn't changed. Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      title="Change password"
      description="After the change you stay logged in here, and every other device is logged out."
    >
      <form onSubmit={submit} className="max-w-md space-y-4" noValidate>
        <div>
          <Label htmlFor="pw-current">Current password</Label>
          <Input
            id="pw-current"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            aria-invalid={!!errors.current}
            aria-describedby="pw-current-error"
            required
            className="mt-1.5"
          />
          <FieldError id="pw-current-error">{errors.current}</FieldError>
        </div>
        <div>
          <Label htmlFor="pw-new">New password</Label>
          <Input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            aria-invalid={!!errors.next}
            aria-describedby="pw-new-hint pw-new-error"
            required
            className="mt-1.5"
          />
          <p id="pw-new-hint" className="mt-1.5 text-xs text-muted-foreground">At least 8 characters.</p>
          <FieldError id="pw-new-error">{errors.next}</FieldError>
        </div>
        <div>
          <Label htmlFor="pw-confirm">Repeat new password</Label>
          <Input
            id="pw-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            aria-invalid={!!errors.confirm}
            aria-describedby="pw-confirm-error"
            required
            className="mt-1.5"
          />
          <FieldError id="pw-confirm-error">{errors.confirm}</FieldError>
        </div>
        <FieldError id="pw-form-error">{errors.form}</FieldError>
        <Button type="submit" disabled={saving || !current || !next || !confirm}>
          {saving ? "Changing password..." : "Change password"}
        </Button>
      </form>
    </Section>
  );
};

// --- Change email ------------------------------------------------------------

const ChangeEmail = ({ email, pendingEmail, onRequested }: {
  email?: string;
  pendingEmail?: string;
  onRequested: () => void;
}) => {
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [sending, setSending] = useState(false);
  const [sentMessage, setSentMessage] = useState("");

  const send = async (address: string, pw: string) => {
    setErrors({});
    setSentMessage("");
    setSending(true);
    try {
      const res = await authApi.changeEmail(address, pw);
      setSentMessage(
        (typeof res.message === "string" && res.message) ||
          `We sent a confirmation link to ${address}. Your email changes after you click it.`,
      );
      setNewEmail("");
      setPassword("");
      onRequested();
    } catch (error) {
      if (isWrongPassword(error)) setErrors({ password: WRONG_PASSWORD + "." });
      else if (error instanceof ApiError && error.status === 409)
        setErrors({ email: "Another account already uses this email." });
      else if (error instanceof ApiError && error.status === 503)
        setErrors({ form: "We couldn't send the confirmation email. Nothing changed, so you can try again." });
      else if (error instanceof ApiError && error.status === 400)
        setErrors({ email: serverMessage(error) ?? "Check the email address and try again." });
      else setErrors({ form: "The request didn't go through. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) {
      setErrors({ email: "Enter a valid email address." });
      return;
    }
    void send(newEmail.trim(), password);
  };

  return (
    <Section
      title="Email address"
      description="We send a link to the new address. Your email only changes after you click it, so a typo can't lock you out."
    >
      <p className="text-sm">
        Current email: <span className="font-semibold">{email || "Loading..."}</span>
      </p>
      {pendingEmail && (
        <div className="mt-3 rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
          Waiting for confirmation of <span className="font-semibold">{pendingEmail}</span>. Open the link we sent
          there within an hour. Until then, keep logging in with your current email. To resend, request the change
          again below: only the newest link works.
        </div>
      )}
      {sentMessage && (
        <p role="status" className="mt-3 text-sm font-medium text-primary">
          {sentMessage}
        </p>
      )}

      <form onSubmit={submit} className="mt-5 max-w-md space-y-4" noValidate>
        <div>
          <Label htmlFor="email-new">New email</Label>
          <Input
            id="email-new"
            type="email"
            autoComplete="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            aria-describedby="email-new-error"
            required
            className="mt-1.5"
          />
          <FieldError id="email-new-error">{errors.email}</FieldError>
        </div>
        <div>
          <Label htmlFor="email-password">Current password</Label>
          <Input
            id="email-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password}
            aria-describedby="email-password-error"
            required
            className="mt-1.5"
          />
          <FieldError id="email-password-error">{errors.password}</FieldError>
        </div>
        <FieldError id="email-form-error">{errors.form}</FieldError>
        <Button type="submit" disabled={sending || !newEmail || !password}>
          {sending ? "Sending link..." : "Send confirmation link"}
        </Button>
      </form>
    </Section>
  );
};

// --- Delete account ----------------------------------------------------------

const DeleteAccount = ({ username }: { username: string }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const confirmWord = username || "DELETE";
  const ready = typed.trim() === confirmWord && password.length > 0;

  const reset = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setTyped("");
      setPassword("");
      setError("");
    }
  };

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setDeleting(true);
    setError("");
    try {
      await authApi.deleteAccount(password);
      // The login cookie is already cleared. Drop everything kept on this device;
      // the notification stream closes when the login state goes.
      storage.logout();
      queryClient.clear();
      toast.success("Your account and all its data were deleted.");
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        isWrongPassword(err)
          ? `${WRONG_PASSWORD}. Nothing was deleted.`
          : "Your account wasn't deleted. Check your connection and try again.",
      );
      setDeleting(false);
    }
  };

  return (
    <Section
      danger
      title="Delete account"
      description="Permanently deletes your account, your posts and the comments on them, your comments, likes, follows and saved posts. This can't be undone."
    >
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Delete my account
      </Button>

      <AlertDialog open={open} onOpenChange={(isOpen) => !deleting && reset(isOpen)}>
        <AlertDialogContent>
          <form onSubmit={remove}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                Everything you've written and done on Weg is deleted right away, and there's no way to get it back.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="my-5 space-y-4">
              <div>
                <Label htmlFor="delete-confirm">
                  Type <span className="font-mono font-semibold">{confirmWord}</span> to confirm
                </Label>
                <Input
                  id="delete-confirm"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="delete-password">Your password</Label>
                <Input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby="delete-error"
                  className="mt-1.5"
                />
                <FieldError id="delete-error">{error}</FieldError>
              </div>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel type="button" disabled={deleting}>
                Keep my account
              </AlertDialogCancel>
              <Button type="submit" variant="destructive" disabled={!ready || deleting}>
                {deleting ? "Deleting..." : "Delete account"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </Section>
  );
};

// --- Page --------------------------------------------------------------------

const Settings = () => {
  const stored = storage.getUser();
  const { data, refetch } = useQuery({
    queryKey: meKey,
    queryFn: () => authApi.me(),
    staleTime: 30_000,
  });
  // /me returns pendingEmail while a change waits for its confirmation link.
  const me = data?.user as { email?: string; pendingEmail?: string; username?: string } | undefined;
  const email = me?.email || stored?.email;
  const pendingEmail = me?.pendingEmail || undefined;
  const username = (me?.username || stored?.username || "").trim();

  return (
    <AppLayout>
      <header className="mb-8">
        <h1 className="font-heading text-4xl font-bold">Settings</h1>
        <p className="mt-2 text-muted-foreground">Your password, email address and account.</p>
      </header>
      <div className="space-y-6">
        <ChangePassword />
        <ChangeEmail email={email} pendingEmail={pendingEmail} onRequested={() => void refetch()} />
        <DeleteAccount username={username} />
      </div>
    </AppLayout>
  );
};

export default Settings;
