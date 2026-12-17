# Writing quality: what the frontend needs from the backend

The frontend now has a Markdown editor, autosave, reading progress and "More from
this author". Those work with the current API. This document lists what is still
missing on the backend for the rest of the "Writing quality" features:

| # | Feature | Backend work | Priority |
|---|---|---|---|
| 1 | Pictures inside a post | New upload endpoint | High |
| 2 | Tags on posts | New `tags` field on Post | High |
| 3 | Topic pages (`/tag/react`) | Filter posts by tag, plus tag info | High |
| 4 | Follow a topic | Follow / unfollow a tag | Medium |
| 5 | Followed topics in the Following feed | Extend `GET /api/posts/following` | Low |

Everything follows the existing conventions: the login cookie for auth, the usual
`{ "success": false, "message": "..." }` errors, and the same cursor pagination
(`limit`, `after`, `nextcursor`, `hasnextpage`) as `GET /api/posts/getAllBlogs`.

---

## 0. Things that already work: please keep them

- **`content` is Markdown now.** Keep storing it as is: don't trim, strip or
  HTML-escape it. Leading spaces and blank lines matter in Markdown. Today
  `validate.js` already leaves `content` untouched; please keep it that way. The
  frontend renders it safely: raw HTML is ignored and `javascript:` links are
  dropped.
- **Drafts:** autosave happens in the browser, so no new endpoint is needed.

---

## 1. Image upload for post bodies

The editor inserts `![alt](url)`, so it needs a URL for an image the user picks
or pastes.

```
POST /api/posts/uploadImage        (login required)
Content-Type: multipart/form-data
field: image  (one file)
```

**Response 201**

```json
{
  "success": true,
  "url": "https://res.cloudinary.com/<cloud>/image/upload/v1734/weg_blog_posts/abc123.jpg",
  "width": 1600,
  "height": 900
}
```

`width` and `height` are optional but useful: they let the frontend reserve space
so the page doesn't jump while images load.

**Errors**

| Status | When |
|---|---|
| 400 | no file, not an image, or larger than the limit (suggest 5 MB) |
| 401 | not logged in |
| 429 | optional rate limit, e.g. 30 uploads per user per 10 minutes |

**Implementation notes**

- **Use a separate Cloudinary storage.** The current one in
  `src/config/cloudinary.js` saves to `weg_blog_profiles` and crops every upload
  to a **500×500 square**. That suits avatars, but it is wrong for post images,
  and it is probably also cropping the post `featuredImage` today. Suggested
  settings for post images: folder `weg_blog_posts`, formats `jpg, jpeg, png,
  webp, gif`, transformation `{ width: 1600, crop: "limit", quality: "auto",
  fetch_format: "auto" }` (only shrinks large images, never crops).
- The same storage should probably be used for `featuredImage` on
  `createBlog` / `updateBlog`.
- Return the public delivery URL (as `getUploadedFileUrl` already does), not a
  signed or temporary one.

---

## 2. Tags on posts

Today a post has a single `category` from a fixed list. Topic pages need
free-form tags like `react` or `ethiopian-food`.

### Model (`post.model.js`)

```js
tags: {
  type: [String],
  default: [],
  index: true,
}
```

Keep `category` as it is, so nothing that uses it breaks.

### Create / update

`POST /api/posts/createBlog` and `PUT /api/posts/updateBlog/:postId` accept a new
optional field `tags`. These requests are multipart (because of the image), so
the frontend will send **a JSON string**:

```
tags: ["react","web-dev","hooks"]
```

Please also accept a comma-separated string (`react, web-dev, hooks`). On
update, sending `tags` **replaces** the whole list; leaving it out keeps the
current tags.

### Normalisation (on the backend, so all clients agree)

1. trim, lowercase
2. spaces and underscores become `-`; remove anything that isn't `a-z`, `0-9` or `-`;
   collapse repeated `-`; trim `-` from the ends
3. drop empty tags and duplicates
4. each tag 1–30 characters, **at most 5 tags** per post: otherwise 400
   `"Tags must be 1-30 characters, at most 5 per post"`

Examples: `"React JS"` → `react-js`, `"#Node.js"` → `nodejs`, `"  AI  "` → `ai`.

### Response

Every endpoint that returns posts (list, by author, search, trending, following,
saved, by slug) includes `tags`:

```json
{ "_id": "…", "title": "…", "category": "Coding", "tags": ["react", "hooks"], "…": "…" }
```

The frontend already reads `tags` and falls back to `category` when it's empty, so
old posts keep working.

### Search

Please make `GET /api/posts/search?q=react` also match tags (an exact tag match
is enough).

---

## 3. Topic pages

### Posts with a tag

```
GET /api/posts/getAllBlogs?tag=react&limit=10&after=<cursor>
```

This is the same endpoint and response as today, with an optional `tag` filter
(normalised the same way as above). Results are published posts only, newest
first. If no post has the tag, return `data: []`, not 404.

### Tag info (page header)

```
GET /api/tags/:tag            (login optional)
```

```json
{
  "success": true,
  "data": {
    "tag": "react",
    "postCount": 42,
    "followerCount": 120,
    "isFollowing": false
  }
}
```

`isFollowing` is `false` when not logged in. For a tag that no post uses, still
return 200 with `postCount: 0`, so the page shows an empty state instead of an
error.

### Popular tags (Explore page and editor suggestions)

```
GET /api/tags/popular?limit=20&period=week      (no login)
```

```json
{
  "success": true,
  "data": [
    { "tag": "react", "postCount": 42 },
    { "tag": "ai", "postCount": 30 }
  ]
}
```

- `period`: `day | week | month | all`, default `all`, the same values as
  `/api/posts/trending`
- `limit`: 1–50, default 20
- Counts published posts only. An aggregation (`$unwind` tags, `$group`,
  `$sort`) is fine; it can be cached for a few minutes.

Optional: `GET /api/tags/popular?q=re` (a prefix match) would let the editor
autocomplete tags as the writer types.

---

## 4. Follow a topic

### User model

```js
followedTags: { type: [String], default: [], index: true }
```

### Endpoints (login required)

| Action | Request | Response |
|---|---|---|
| Follow | `POST /api/tags/:tag/follow` | `{ "success": true, "tag": "react", "isFollowing": true, "followerCount": 121 }` |
| Unfollow | `DELETE /api/tags/:tag/follow` | `{ "success": true, "tag": "react", "isFollowing": false, "followerCount": 120 }` |
| My topics | `GET /api/tags/following` | `{ "success": true, "data": ["react", "ai"] }` |

- Both calls are **idempotent**: following twice is still 200, never an error.
- Normalise `:tag` as in section 2; an invalid tag gives 400.
- Limit: at most 100 followed tags per user, otherwise 400.
- Please also add `followedTags` to `GET /api/users/me`, so the frontend knows
  what's followed right after login without an extra request.

---

## 5. Followed topics in the Following feed (later)

`GET /api/posts/following` currently returns posts from followed **people**. It
should also include posts whose tags overlap the user's `followedTags`:

```js
{ status: "published", $or: [
  { author: { $in: me.following } },
  { tags: { $in: me.followedTags } },
] }
```

Deduplicate, keep newest first, and keep the same response and pagination.

---

## Checklist

- [ ] `POST /api/posts/uploadImage` with a non-cropping post-image storage
- [ ] `tags` on Post, with normalisation and the 5-tag limit; accepted by create/update; returned everywhere
- [ ] search matches tags
- [ ] `?tag=` filter on `GET /api/posts/getAllBlogs`
- [ ] `GET /api/tags/:tag`
- [ ] `GET /api/tags/popular`
- [ ] `followedTags` on User; `POST` / `DELETE /api/tags/:tag/follow`; `GET /api/tags/following`; `followedTags` in `/api/users/me`
- [ ] (later) followed tags in `GET /api/posts/following`
