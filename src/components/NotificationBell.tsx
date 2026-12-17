import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Bell, Heart, MessageCircle, Reply, UserPlus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AppNotification, NotificationType, describeNotification } from "@/lib/api/notifications";
import { useNotificationActions, useNotificationList, useUnreadCount } from "@/lib/notifications";

const typeIcon: Record<NotificationType, typeof Bell> = {
  follow: UserPlus,
  like: Heart,
  comment: MessageCircle,
  reply: Reply,
};

interface NotificationBellProps {
  /** Classes for the round trigger button, so it matches the header it sits in. */
  className?: string;
}

export const NotificationBell = ({ className }: NotificationBellProps) => {
  const [open, setOpen] = useState(false);
  const { data: unread = 0 } = useUnreadCount();
  const label = unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "relative inline-flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
            className,
          )}
        >
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-destructive px-1 text-[11px] font-bold leading-none text-destructive-foreground"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden p-0">
        <NotificationPanel open={open} unread={unread} onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
};

const NotificationPanel = ({
  open,
  unread,
  onNavigate,
}: {
  open: boolean;
  unread: number;
  onNavigate: () => void;
}) => {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useNotificationList(open);
  const { markRead, markAllRead } = useNotificationActions();
  const items = data?.pages.flatMap((p) => p.notifications) ?? [];

  // Load the next page when the last item scrolls into view.
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasNextPage) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const openItem = (n: AppNotification) => {
    void markRead(n);
    const { href, state } = describeNotification(n);
    if (href) {
      onNavigate();
      navigate(href, { state });
    }
  };

  return (
    <div className="flex max-h-[min(32rem,75vh)] flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-heading text-base font-bold">Notifications</h2>
        <button
          type="button"
          onClick={() => void markAllRead()}
          disabled={unread === 0}
          className="rounded-md px-2 py-1 text-sm font-semibold text-primary hover:bg-secondary disabled:pointer-events-none disabled:text-muted-foreground"
        >
          Mark all as read
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <ul aria-label="Loading notifications">
            {Array.from({ length: 4 }).map((_, i) => (
              <li key={i} className="flex gap-3 px-4 py-3">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </li>
            ))}
          </ul>
        )}

        {isError && (
          <div className="px-4 py-10 text-center text-sm">
            <p className="font-medium">Notifications didn't load.</p>
            <button type="button" onClick={() => void refetch()} className="mt-2 font-semibold text-primary hover:underline">
              Try again
            </button>
          </div>
        )}

        {!isLoading && !isError && items.length === 0 && (
          <div className="px-6 py-12 text-center">
            <Bell className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 font-medium">No notifications yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              When someone follows you, likes or comments on your posts, or replies to you, it shows up here.
            </p>
          </div>
        )}

        {items.length > 0 && (
          <ul>
            {items.map((n) => (
              <li key={n._id}>
                <NotificationRow notification={n} onOpen={openItem} />
              </li>
            ))}
          </ul>
        )}

        {hasNextPage && (
          <div ref={sentinelRef} className="px-4 py-3 text-center text-sm text-muted-foreground">
            {isFetchingNextPage ? "Loading more…" : (
              <button type="button" onClick={() => void fetchNextPage()} className="font-semibold text-primary hover:underline">
                Load more
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const NotificationRow = ({
  notification: n,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: (n: AppNotification) => void;
}) => {
  const { text } = describeNotification(n);
  const Icon = typeIcon[n.type] ?? Bell;
  const name = n.actor?.username ?? "Someone";
  const when = formatDistanceToNow(new Date(n.createdAt), { addSuffix: true });

  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={cn(
        "flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-secondary/70 focus-visible:outline-offset-[-2px]",
        !n.read && "bg-accent/50",
      )}
    >
      <span className="relative shrink-0">
        <Avatar className="h-9 w-9">
          <AvatarImage src={n.actor?.profileDetail?.profilePic} alt="" />
          <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">
            {name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-popover bg-primary text-primary-foreground">
          <Icon className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm leading-snug", !n.read ? "font-semibold text-foreground" : "text-foreground/85")}>
          {text}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{when}</span>
      </span>
      {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary"><span className="sr-only">Unread</span></span>}
    </button>
  );
};
