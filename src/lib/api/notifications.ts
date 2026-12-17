// Notifications API. See doc/frontend-notifications.md for how the backend behaves.
import { api } from "./client";
import { API_BASE_URL } from "./config";
import { endpoints } from "./endpoints";
import { postPath, profilePath } from "@/lib/utils";

export type NotificationType = "follow" | "like" | "comment" | "reply";

export interface NotificationActor {
  _id: string;
  username: string;
  profileDetail?: { profilePic?: string; fullName?: string };
}

export interface AppNotification {
  _id: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
  actor: NotificationActor | null;
  post: { _id: string; slug: string; title: string } | null;
  comment: string | null;
}

export interface NotificationPage {
  success: true;
  notifications: AppNotification[];
  limit: number;
  nextcursor: string | null;
  hasnextpage: boolean;
}

/** Payload of the SSE "notification" event. */
export interface NotificationEvent {
  notification: AppNotification;
  unreadCount: number;
}

export const PAGE_SIZE = 15;

export const notificationsApi = {
  list: (params: { after?: string | null; unread?: boolean; limit?: number } = {}) =>
    api.get<NotificationPage>(endpoints.notifications.list, {
      query: {
        limit: params.limit ?? PAGE_SIZE,
        after: params.after ?? undefined,
        unread: params.unread ? "true" : undefined,
      },
    }),

  unreadCount: () => api.get<{ success: true; count: number }>(endpoints.notifications.unreadCount),

  markRead: (notificationId: string) =>
    api.patch<{ success: true; notification: AppNotification; unreadCount: number }>(
      endpoints.notifications.markRead(notificationId)
    ),

  markAllRead: () =>
    api.patch<{ success: true; updated: number; unreadCount: number }>(endpoints.notifications.markAllRead),

  /** One long-lived stream per tab. The caller must close() it. */
  openStream: () =>
    new EventSource(`${API_BASE_URL}${endpoints.notifications.stream}`, { withCredentials: true }),
};

/** The sentence and in-app destination for a notification. Text is user input: render it as plain JSX text. */
export function describeNotification(n: AppNotification): {
  text: string;
  href: string | null;
  state?: unknown;
} {
  const who = n.actor?.username ?? "Someone";
  const postHref = n.post ? postPath({ id: n.post._id, title: n.post.title, slug: (n.post as { slug?: string }).slug }) : null;
  const title = n.post?.title ?? "a post";

  switch (n.type) {
    case "follow":
      return {
        text: `${who} started following you`,
        href: n.actor ? profilePath({ id: n.actor._id, username: n.actor.username }) : null,
        state: n.actor
          ? {
              author: {
                id: n.actor._id,
                username: n.actor.username,
                fullName: n.actor.profileDetail?.fullName || n.actor.username,
                profileImage: n.actor.profileDetail?.profilePic,
              },
            }
          : undefined,
      };
    case "like":
      return { text: `${who} liked your post “${title}”`, href: postHref };
    case "comment":
      return { text: `${who} commented on “${title}”`, href: postHref };
    case "reply":
      return { text: `${who} replied to your comment on “${title}”`, href: postHref };
    default:
      return { text: `${who} interacted with your content`, href: postHref };
  }
}
