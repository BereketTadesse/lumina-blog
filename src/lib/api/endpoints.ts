// Every backend route the app calls, in one place.
// Paths match the routes in weg_Blog/src/routes/*.route.js.

export const endpoints = {
  users: {
    register: "/api/users/register",
    login: "/api/users/login",
    logout: "/api/users/logout",
    me: "/api/users/me",
    verify: (token: string) => `/api/users/verify/${encodeURIComponent(token)}`,
    forgotPassword: "/api/users/forgotPassword",
    resetPassword: (token: string) => `/api/users/resetPassword/${encodeURIComponent(token)}`,
    updateProfile: "/api/users/updateProfile",
    profile: (userId: string) => `/api/users/profile/${userId}`,
    /** Public (login optional), case-insensitive. Same response as `profile`. */
    byUsername: (username: string) => `/api/users/by-username/${encodeURIComponent(username)}`,
    follow: (userId: string) => `/api/users/follow/${userId}`,
    unfollow: (userId: string) => `/api/users/unfollow/${userId}`,
    followers: "/api/users/followers",
    following: "/api/users/following",
    trending: "/api/users/trending",
    changePassword: "/api/users/changePassword",
    changeEmail: "/api/users/changeEmail",
    confirmEmail: (token: string) => `/api/users/confirmEmail/${encodeURIComponent(token)}`,
    /** DELETE with { password } deletes the account. */
    deleteAccount: "/api/users/me",
  },
  posts: {
    list: "/api/posts/getAllBlogs",
    byAuthor: (authorId: string) => `/api/posts/user/${authorId}`,
    drafts: (authorId: string) => `/api/posts/getdraftBlogs/${authorId}`,
    search: "/api/posts/search",
    trending: "/api/posts/trending",
    following: "/api/posts/following",
    /** multipart `image` -> { url, width, height }, for images inside a post body. */
    uploadImage: "/api/posts/uploadImage",
    save: (postId: string) => `/api/posts/save/${postId}`,
    saved: "/api/posts/saved",
    savedIds: "/api/posts/saved/ids",
    /** GET counts one view. */
    bySlug: (slug: string) => `/api/posts/getPostBySlug/${encodeURIComponent(slug)}`,
    checkNew: "/api/posts/checkNewPosts",
    create: "/api/posts/createBlog",
    update: (postId: string) => `/api/posts/updateBlog/${postId}`,
    remove: (postId: string) => `/api/posts/deleteBlog/${postId}`,
    toggleLike: (postId: string) => `/api/posts/toggleLike/${postId}`,
    toggleDislike: (postId: string) => `/api/posts/toggleDislike/${postId}`,
    share: (postId: string) => `/api/posts/incrementShare/${postId}`,
  },
  comments: {
    byPost: (postId: string) => `/api/comments/getCommentsByPost/${postId}`,
    replies: (commentId: string) => `/api/comments/getRepliesByComment/${commentId}`,
    create: (postId: string) => `/api/comments/createComment/${postId}`,
    reply: (commentId: string) => `/api/comments/replyToComment/${commentId}`,
    // editComment / deleteComment work for replies too.
    update: (commentId: string) => `/api/comments/editComment/${commentId}`,
    remove: (commentId: string) => `/api/comments/deleteComment/${commentId}`,
  },
  notifications: {
    list: "/api/notifications",
    unreadCount: "/api/notifications/unread-count",
    markRead: (notificationId: string) => `/api/notifications/${encodeURIComponent(notificationId)}/read`,
    markAllRead: "/api/notifications/read-all",
    stream: "/api/notifications/stream",
  },
  tags: {
    info: (tag: string) => `/api/tags/${encodeURIComponent(tag)}`,
    popular: "/api/tags/popular",
    following: "/api/tags/following",
    /** POST follows, DELETE unfollows. */
    follow: (tag: string) => `/api/tags/${encodeURIComponent(tag)}/follow`,
  },
} as const;
