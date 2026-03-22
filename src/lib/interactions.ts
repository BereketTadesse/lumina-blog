// Lightweight client-side interaction store (localStorage)

export interface PostInteractions {
  likes: number;
  dislikes: number;
  commentsCount: number;
  userLiked: boolean;
  userDisliked: boolean;
  comments: Comment[];
}

export interface Comment {
  id: string;
  author: string;
  authorUsername?: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

const KEY = "post_interactions";
export const INTERACTIONS_UPDATED_EVENT = "lumina:interactions-updated";

function getAll(): Record<string, PostInteractions> {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : {};
}

function save(data: Record<string, PostInteractions>) {
  localStorage.setItem(KEY, JSON.stringify(data));
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(INTERACTIONS_UPDATED_EVENT));
  }
}

function ensure(postId: string): PostInteractions {
  const all = getAll();
  if (!all[postId]) {
    all[postId] = { likes: 0, dislikes: 0, commentsCount: 0, userLiked: false, userDisliked: false, comments: [] };
    save(all);
  } else if (typeof all[postId].commentsCount !== "number") {
    all[postId] = {
      ...all[postId],
      commentsCount: Array.isArray(all[postId].comments) ? all[postId].comments.length : 0,
    };
    save(all);
  }
  return all[postId];
}

export const interactions = {
  get(postId: string): PostInteractions {
    return ensure(postId);
  },

  syncCounts(
    postId: string,
    counts: { likes?: number; dislikes?: number; commentsCount?: number; comments?: Comment[] }
  ): PostInteractions {
    const all = getAll();
    const existing = all[postId] ?? {
      likes: 0,
      dislikes: 0,
      commentsCount: 0,
      userLiked: false,
      userDisliked: false,
      comments: [],
    };

    const next = {
      ...existing,
      likes: counts.likes ?? existing.likes,
      dislikes: counts.dislikes ?? existing.dislikes,
      commentsCount: counts.commentsCount ?? existing.commentsCount,
      comments: counts.comments ?? existing.comments,
    };

    all[postId] = next;
    save(all);
    return next;
  },

  set(postId: string, data: PostInteractions): PostInteractions {
    const all = getAll();
    all[postId] = data;
    save(all);
    return data;
  },

  toggleLike(postId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, commentsCount: 0, userLiked: false, userDisliked: false, comments: [] };
    if (p.userLiked) {
      p.likes--;
      p.userLiked = false;
    } else {
      p.likes++;
      p.userLiked = true;
      if (p.userDisliked) {
        p.dislikes--;
        p.userDisliked = false;
      }
    }
    all[postId] = p;
    save(all);
    return p;
  },

  toggleDislike(postId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, commentsCount: 0, userLiked: false, userDisliked: false, comments: [] };
    if (p.userDisliked) {
      p.dislikes--;
      p.userDisliked = false;
    } else {
      p.dislikes++;
      p.userDisliked = true;
      if (p.userLiked) {
        p.likes--;
        p.userLiked = false;
      }
    }
    all[postId] = p;
    save(all);
    return p;
  },

  addComment(postId: string, author: string, text: string, authorUsername?: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, commentsCount: 0, userLiked: false, userDisliked: false, comments: [] };
    p.comments.push({
      id: crypto.randomUUID(),
      author,
      authorUsername,
      text,
      createdAt: new Date().toISOString(),
    });
    p.commentsCount += 1;
    all[postId] = p;
    save(all);
    return p;
  },

  updateComment(postId: string, commentId: string, text: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, commentsCount: 0, userLiked: false, userDisliked: false, comments: [] };
    p.comments = p.comments.map((comment) =>
      comment.id === commentId
        ? {
            ...comment,
            text,
            updatedAt: new Date().toISOString(),
          }
        : comment
    );
    all[postId] = p;
    save(all);
    return p;
  },

  deleteComment(postId: string, commentId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, commentsCount: 0, userLiked: false, userDisliked: false, comments: [] };
    const nextComments = p.comments.filter((comment) => comment.id !== commentId);
    p.comments = nextComments;
    p.commentsCount = nextComments.length;
    all[postId] = p;
    save(all);
    return p;
  },
};
