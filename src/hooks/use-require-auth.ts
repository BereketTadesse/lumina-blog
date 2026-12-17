import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { storage } from "@/lib/storage";

/** What the sign-in page receives when a visitor is sent there to do something. */
export interface AuthRequiredState {
  reason: "auth-required";
  /** e.g. "like this post"; shown as "Sign in to like this post." */
  action: string;
  /** Where to return after signing in. */
  from: string;
}

/**
 * Guard for actions that need an account (like, comment, follow, save).
 * Returns true when the user is signed in. Otherwise it sends them to the
 * sign-in page, which explains why and brings them back afterwards.
 *
 *   const requireAuth = useRequireAuth();
 *   if (!requireAuth("like this post")) return;
 */
export const useRequireAuth = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return useCallback(
    (action: string) => {
      if (storage.getIsLoggedIn()) return true;
      const state: AuthRequiredState = {
        reason: "auth-required",
        action,
        from: `${location.pathname}${location.search}`,
      };
      navigate("/signin", { state });
      return false;
    },
    [navigate, location.pathname, location.search],
  );
};
