import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { storage } from "@/lib/storage";
import { fetchFollowingList } from "@/lib/posts-api";

const ME_URL = "https://weg-blog.onrender.com/api/users/me";

const isProtectedPath = (pathname: string) =>
  pathname.startsWith("/dashboard") ||
  pathname.startsWith("/profile") ||
  pathname.startsWith("/onboarding");

const resolveAuthenticatedPath = () =>
  storage.getOnboardingCompleted() ? "/dashboard" : "/onboarding/step-1";

export const AuthSessionManager = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    const syncSession = async () => {
      if (!storage.getIsLoggedIn()) {
        return;
      }

      try {
        const response = await fetch(ME_URL, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          if ([401, 403].includes(response.status)) {
            storage.logout();

            if (!cancelled && isProtectedPath(location.pathname)) {
              navigate("/signin", {
                replace: true,
                state: { reason: "session-expired" },
              });
            }
          }

          return;
        }

        const payload = (await response.json()) as {
          user?: {
            profileDetail?: {
              fullName?: string;
              bio?: string;
            };
            [key: string]: unknown;
          };
        };
        const backendUser = payload.user;

        if (!backendUser || cancelled) {
          return;
        }

        storage.setIsLoggedIn(true);
        storage.hydrateUserFromBackend(backendUser);

        // Fetch and hydrate following list
        const following = await fetchFollowingList();
        const user = storage.getUser();
        if (user) {
          storage.setUser({ ...user, following });
        }

        const profileDetail = backendUser.profileDetail;
        const isComplete = Boolean(profileDetail?.fullName?.trim() && profileDetail?.bio?.trim());

        storage.setOnboardingCompleted(isComplete);

        if (location.pathname === "/") {
          navigate(resolveAuthenticatedPath(), { replace: true });
        }
      } catch {
        // Keep the current UI state during transient network issues.
      }
    };

    void syncSession();

    const handleWindowFocus = () => {
      if (document.visibilityState === "hidden") {
        return;
      }

      void syncSession();
    };

    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleWindowFocus);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleWindowFocus);
    };
  }, [location.pathname, navigate]);

  return null;
};
