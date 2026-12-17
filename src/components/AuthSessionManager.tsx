import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { storage } from "@/lib/storage";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

// Re-check the session on navigation or window focus at most this often.
const RESYNC_INTERVAL_MS = 60_000;

const isProtectedPath = (pathname: string) =>
  pathname.startsWith("/dashboard") ||
  pathname.startsWith("/profile") ||
  pathname.startsWith("/onboarding") ||
  pathname.startsWith("/saved") ||
  pathname.startsWith("/settings");

const resolveAuthenticatedPath = () =>
  storage.getOnboardingCompleted() ? "/dashboard" : "/onboarding/step-1";

export const AuthSessionManager = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;
  const inFlightRef = useRef(false);
  const lastSyncRef = useRef(0);

  const syncSession = useCallback(
    async ({ force = false } = {}) => {
      if (!storage.getIsLoggedIn() || inFlightRef.current) return;
      if (!force && Date.now() - lastSyncRef.current < RESYNC_INTERVAL_MS) return;

      inFlightRef.current = true;
      lastSyncRef.current = Date.now();

      try {
        // /me includes the full `following` id list, so no separate request is needed.
        const { user: backendUser } = await authApi.me();
        if (!backendUser) return;

        storage.setIsLoggedIn(true);
        storage.hydrateUserFromBackend(backendUser);

        const profileDetail = backendUser.profileDetail;
        storage.setOnboardingCompleted(
          Boolean(profileDetail?.fullName?.trim() && profileDetail?.bio?.trim())
        );

        if (pathnameRef.current === "/") {
          navigate(resolveAuthenticatedPath(), { replace: true });
        }
      } catch (error) {
        if (error instanceof ApiError && [401, 403].includes(error.status)) {
          storage.logout();

          if (isProtectedPath(pathnameRef.current)) {
            navigate("/signin", { replace: true, state: { reason: "session-expired" } });
          }
        }
        // Otherwise keep the current UI state during transient network issues.
      } finally {
        inFlightRef.current = false;
      }
    },
    [navigate]
  );

  // Once on load, then whenever the tab becomes visible again (throttled).
  useEffect(() => {
    void syncSession({ force: true });

    const handleVisible = () => {
      if (document.visibilityState === "visible") void syncSession();
    };

    document.addEventListener("visibilitychange", handleVisible);
    window.addEventListener("focus", handleVisible);

    return () => {
      document.removeEventListener("visibilitychange", handleVisible);
      window.removeEventListener("focus", handleVisible);
    };
  }, [syncSession]);

  // On navigation too, but throttled, so moving between pages doesn't call /me every time.
  useEffect(() => {
    void syncSession();
  }, [location.pathname, syncSession]);

  return null;
};
