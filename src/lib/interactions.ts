// Lightweight client-side interaction store (localStorage)

export interface PostInteractions {
  likes: number;
  dislikes: number;
  userLiked: boolean;
  userDisliked: boolean;
  comments: Comment[];
}

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

const KEY = "post_interactions";

function getAll(): Record<string, PostInteractions> {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : {};
}

function save(data: Record<string, PostInteractions>) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

function ensure(postId: string): PostInteractions {
  const all = getAll();
  if (!all[postId]) {
    all[postId] = { likes: 0, dislikes: 0, userLiked: false, userDisliked: false, comments: [] };
    save(all);
  }
  return all[postId];
}

export const interactions = {
  get(postId: string): PostInteractions {
    return ensure(postId);
  },

  set(postId: string, data: PostInteractions): PostInteractions {
    const all = getAll();
    all[postId] = data;
    save(all);
    return data;
  },

  toggleLike(postId: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, userLiked: false, userDisliked: false, comments: [] };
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
    const p = all[postId] ?? { likes: 0, dislikes: 0, userLiked: false, userDisliked: false, comments: [] };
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

  addComment(postId: string, author: string, text: string): PostInteractions {
    const all = getAll();
    const p = all[postId] ?? { likes: 0, dislikes: 0, userLiked: false, userDisliked: false, comments: [] };
    p.comments.push({
      id: crypto.randomUUID(),
      author,
      text,
      createdAt: new Date().toISOString(),
    });
    all[postId] = p;
    save(all);
    return p;
  },
};
