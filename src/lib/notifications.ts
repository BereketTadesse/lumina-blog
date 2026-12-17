import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  InfiniteData,
  QueryClient,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { storage } from "@/lib/storage";
import { authApi } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {
  AppNotification,
  NotificationEvent,
  NotificationPage,
  describeNotification,
  notificationsApi,
} from "@/lib/api/notifications";

/** Dispatch on window to reopen the stream, e.g. after a password change closed it. */
export const NOTIFICATIONS_RECONNECT_EVENT = "weg:notifications-reconnect";

export const notificationKeys = {
  all: ["notifications"] as const,
  unread: ["notifications", "unread"] as const,
  list: ["notifications", "list"] as const,
};

type ListCache = InfiniteData<NotificationPage, string | null>;

const setUnread = (queryClient: QueryClient, count: number) =>
  queryClient.setQueryData(notificationKeys.unread, Math.max(0, count));

/** Put a new notification at the top of the cached list, unless it is already there. */
const prependToList = (queryClient: QueryClient, notification: AppNotification) =>
  queryClient.setQueryData<ListCache>(notificationKeys.list, (old) => {
    if (!old || old.pages.length === 0) return old; // not loaded yet: it will fetch fresh data
    const exists = old.pages.some((p) => p.notifications.some((n) => n._id === notification._id));
    if (exists) return old;
    const [first, ...rest] = old.pages;
    return { ...old, pages: [{ ...first, notifications: [notification, ...first.notifications] }, ...rest] };
  });

const markCachedRead = (queryClient: QueryClient, id?: string) =>
  queryClient.setQueryData<ListCache>(notificationKeys.list, (old) =>
    old
      ? {
          ...old,
          pages: old.pages.map((p) => ({
            ...p,
            notifications: p.notifications.map((n) => (!id || n._id === id ? { ...n, read: true } : n)),
          })),
        }
      : old
  );

const isProtectedPath = (pathname: string) =>
  ["/dashboard", "/profile", "/onboarding", "/analytics", "/user-detail", "/saved", "/settings"].some((p) => pathname.startsWith(p));

/**
 * Opens the notification stream (one per tab) while the user is logged in.
 * Render it once, inside the router.
 */
export const NotificationsManager = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // Subscribing to the location re-renders this on every navigation, so the login state
  // (kept in localStorage) is re-read after login and logout, which both navigate.
  useLocation();
  const loggedIn = storage.getIsLoggedIn();
  // Bumping this reopens the stream (the effect below depends on it).
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    const reconnect = () => setGeneration((g) => g + 1);
    window.addEventListener(NOTIFICATIONS_RECONNECT_EVENT, reconnect);
    return () => window.removeEventListener(NOTIFICATIONS_RECONNECT_EVENT, reconnect);
  }, []);

  useEffect(() => {
    if (!loggedIn) {
      queryClient.removeQueries({ queryKey: notificationKeys.all });
      return;
    }

    const source = notificationsApi.openStream();
    let retryTimer: number | undefined;

    source.addEventListener("unread-count", (e) => {
      try {
        setUnread(queryClient, JSON.parse((e as MessageEvent).data).count ?? 0);
      } catch {
        /* ignore a malformed event */
      }
    });

    source.addEventListener("notification", (e) => {
      let payload: NotificationEvent;
      try {
        payload = JSON.parse((e as MessageEvent).data);
      } catch {
        return;
      }
      setUnread(queryClient, payload.unreadCount);
      prependToList(queryClient, payload.notification);

      const { text, href, state } = describeNotification(payload.notification);
      toast(text, href ? { action: { label: "View", onClick: () => navigate(href, { state }) } } : undefined);
    });

    // Fires on the first connect and on every reconnect: catch up on anything missed.
    source.onopen = () => {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.list });
    };

    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) return; // the browser is retrying by itself

      // 401 (session over) or 429 (too many streams): the browser has given up. Check the session.
      authApi
        .me()
        .then(() => {
          // Still logged in (e.g. the server closed the stream after a password change):
          // reopen it, after a pause so a 429 can't turn into a tight loop.
          retryTimer = window.setTimeout(() => setGeneration((g) => g + 1), 5000);
        })
        .catch((error) => {
          if (error instanceof ApiError && [401, 403].includes(error.status)) {
            storage.logout();
            queryClient.removeQueries({ queryKey: notificationKeys.all });
            if (isProtectedPath(window.location.pathname)) {
              navigate("/signin", { replace: true, state: { reason: "session-expired" } });
            }
          }
        });
    };

    return () => {
      window.clearTimeout(retryTimer);
      source.close();
    };
    // navigate is stable enough; reopening only depends on the login state and generation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedIn, queryClient, generation]);

  return null;
};

/** Unread count for the bell. The stream keeps it live; REST loads it first. */
export const useUnreadCount = () => {
  const loggedIn = storage.getIsLoggedIn();
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: async () => (await notificationsApi.unreadCount()).count,
    enabled: loggedIn,
    staleTime: 5 * 60_000,
  });
};

/** The notification list, newest first, loaded in pages. */
export const useNotificationList = (enabled: boolean) =>
  useInfiniteQuery({
    queryKey: notificationKeys.list,
    queryFn: ({ pageParam }) => notificationsApi.list({ after: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.hasnextpage ? last.nextcursor : undefined),
    enabled: enabled && storage.getIsLoggedIn(),
    staleTime: 60_000,
  });

export const useNotificationActions = () => {
  const queryClient = useQueryClient();

  const markRead = async (n: AppNotification) => {
    if (n.read) return;
    const previous = queryClient.getQueryData<number>(notificationKeys.unread) ?? 0;
    markCachedRead(queryClient, n._id);
    setUnread(queryClient, previous - 1);
    try {
      const res = await notificationsApi.markRead(n._id);
      setUnread(queryClient, res.unreadCount);
    } catch {
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    }
  };

  const markAllRead = async () => {
    markCachedRead(queryClient);
    setUnread(queryClient, 0);
    try {
      const res = await notificationsApi.markAllRead();
      setUnread(queryClient, res.unreadCount);
    } catch {
      toast.error("Couldn't mark notifications as read. Try again.");
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    }
  };

  return { markRead, markAllRead };
};
