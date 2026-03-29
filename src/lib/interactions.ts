// Lightweight client-side interaction store (localStorage)

export interface PostInteractions {
  likes: number;
  dislikes: number;
  commentsCount: number;
  shares: number;
  userLiked: boolean;
  userDisliked: boolean;
  comments: Comment[];
}

export interface Comment {
  id: string;
  author: string;
  authorUsername?: string;
  authorId?: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
  parentId?: string;
  replies?: Comment[];
  replyCount?: number;
}

type CommentDraft = {
  id?: string;
  author: string;
  authorUsername?: string;
  authorId?: string;
  text: string;
  parentId?: string;
};

const createEmptyPostInteractions = (): PostInteractions => ({
  likes: 0,
  dislikes: 0,
  commentsCount: 0,
  shares: 0,
  userLiked: false,
  userDisliked: false,
  comments: [],
});

const normalizeComments = (comments: Comment[]): Comment[] =>
  comments.map((comment) => ({
    ...comment,
    replies: normalizeComments(comment.replies ?? []),
  }));

const countComments = (comments: Comment[]): number =>
  comments.reduce((total, comment) => total + 1 + countComments(comment.replies ?? []), 0);

const createComment = ({ id, author, authorUsername, authorId, text, parentId }: CommentDraft): Comment => ({
  id: id || crypto.randomUUID(),
  author,
  authorUsername,
  authorId,
  text,
  createdAt: new Date().toISOString(),
  parentId,
  replies: [],
});

const appendReply = (comments: Comment[], parentId: string, reply: Comment): [Comment[], boolean] => {
  let didUpdate = false;

  const nextComments = comments.map((comment) => {
    if (comment.id === parentId) {
      didUpdate = true;
      return {
        ...comment,
        replies: [...(comment.replies ?? []), reply],
      };
    }

    const [nextReplies, replyAdded] = appendReply(comment.replies ?? [], parentId, reply);
    if (!replyAdded) {
      return comment;
    }

    didUpdate = true;
    return {
      ...comment,
      replies: nextReplies,
    };
  });

  return [nextComments, didUpdate];
};

const updateCommentTree = (comments: Comment[], commentId: string, text: string): [Comment[], boolean] => {
  let didUpdate = false;

  const nextComments = comments.map((comment) => {
    if (comment.id === commentId) {
      didUpdate = true;
      return {
        ...comment,
        text,
        updatedAt: new Date().toISOString(),
      };
    }

    const [nextReplies, replyUpdated] = updateCommentTree(comment.replies ?? [], commentId, text);
    if (!replyUpdated) {
      return comment;
    }

    didUpdate = true;
    return {
      ...comment,
      replies: nextReplies,
    };
  });

  return [nextComments, didUpdate];
};

const removeCommentTree = (comments: Comment[], commentId: string): [Comment[], boolean] => {
  let didDelete = false;
  const nextComments: Comment[] = [];

  for (const comment of comments) {
    if (comment.id === commentId) {
      didDelete = true;
      continue;
    }

    const [nextReplies, replyDeleted] = removeCommentTree(comment.replies ?? [], commentId);
    nextComments.push(
      replyDeleted
        ? {
            ...comment,
            replies: nextReplies,
          }
        : comment
    );
    didDelete = didDelete || replyDeleted;
  }

  return [nextComments, didDelete];
};

const KEY = "post_interactions";
export const INTERACTIONS_UPDATED_EVENT = "lumina:interactions-updated";

export interface InteractionsUpdatedDetail {
  postId?: string;
}

export const FOLLOW_UPDATED_EVENT = "lumina:follow-updated";

export interface FollowUpdatedDetail {
  authorId: string;
  isFollowing: boolean;
}

function getAll(): Record<string, PostInteractions> {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : {};
}

function save(data: Record<string, PostInteractions>, postId?: string) {
  localStorage.setItem(KEY, JSON.stringify(data));
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<InteractionsUpdatedDetail>(INTERACTIONS_UPDATED_EVENT, {
        detail: { postId },
      })
    );
  }
}

function ensure(postId: string): PostInteractions {
  const all = getAll();
  if (!all[postId]) {
    all[postId] = createEmptyPostInteractions();
    save(all, postId);
  }

  const existing = all[postId];
  const comments = normalizeComments(Array.isArray(existing.comments) ? existing.comments : []);

  return {
    ...existing,
    comments,
    shares: existing.shares || 0,
    commentsCount:
      typeof existing.commentsCount === "number"
        ? existing.commentsCount
        : countComments(comments),
  };
}

export const interactions = {
  get(postId: string): PostInteractions {
    return ensure(postId);
  },

  syncCounts(
    postId: string,
    counts: { 
      likes?: number; 
      dislikes?: number; 
      commentsCount?: number; 
      shares?: number; 
      comments?: Comment[];
      userLiked?: boolean;
      userDisliked?: boolean;
    }
  ): PostInteractions {
    const all = getAll();
    const existing = all[postId] ?? createEmptyPostInteractions();
    const nextComments = normalizeComments(counts.comments ?? existing.comments);

    const next = {
      ...existing,
      likes: counts.likes ?? existing.likes,
      dislikes: counts.dislikes ?? existing.dislikes,
      shares: counts.shares ?? existing.shares ?? 0,
      userLiked: counts.userLiked ?? existing.userLiked,
      userDisliked: counts.userDisliked ?? existing.userDisliked,
      commentsCount: counts.commentsCount ?? countComments(nextComments),
      comments: nextComments,
    };

    all[postId] = next;
    save(all, postId);
    return next;
  },

  set(postId: string, data: PostInteractions): PostInteractions {
    const all = getAll();
    all[postId] = data;
    save(all, postId);
    return data;
  },

  toggleLike(postId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? createEmptyPostInteractions();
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
    save(all, postId);
    return p;
  },

  toggleDislike(postId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? createEmptyPostInteractions();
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
    save(all, postId);
    return p;
  },

  addComment(postId: string, author: string, text: string, authorUsername?: string, parentId?: string, authorId?: string, commentId?: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? createEmptyPostInteractions();
    const nextComment = createComment({ id: commentId, author, authorUsername, authorId, text, parentId });

    if (parentId) {
      const [nextComments, replyAdded] = appendReply(p.comments, parentId, nextComment);
      p.comments = replyAdded ? nextComments : [...p.comments, nextComment];
    } else {
      p.comments = [...p.comments, nextComment];
    }

    p.commentsCount = countComments(p.comments);
    all[postId] = p;
    save(all, postId);
    return p;
  },

  updateComment(postId: string, commentId: string, text: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? createEmptyPostInteractions();
    const [nextComments] = updateCommentTree(p.comments, commentId, text);
    p.comments = nextComments;
    p.commentsCount = countComments(nextComments);
    all[postId] = p;
    save(all, postId);
    return p;
  },

  deleteComment(postId: string, commentId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? createEmptyPostInteractions();
    const [nextComments] = removeCommentTree(p.comments, commentId);
    p.comments = nextComments;
    p.commentsCount = countComments(nextComments);
    all[postId] = p;
    save(all, postId);
    return p;
  },
  incrementShares(postId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? createEmptyPostInteractions();
    p.shares = (p.shares || 0) + 1;
    all[postId] = p;
    save(all, postId);
    return p;
  },
};
