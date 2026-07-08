"use client";

import { useEffect, useRef, useState } from "react";
import {
  addComment,
  createPost,
  deleteComment,
  deletePost,
  fetchComments,
  fetchFeed,
  likePost,
  postImageFromUrl,
  unlikePost,
  uploadPostImage,
  type CommunityPost,
  type PostComment,
} from "@/lib/feed";
import { ImageLightbox } from "@/app/components/image-lightbox";
import { CardMenu } from "@/app/components/card-menu";
import { DeleteConfirm } from "@/app/components/delete-confirm";

export function FeedClient() {
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewing, setViewing] = useState<CommunityPost | null>(null);
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchFeed()
      .then(({ posts: page, next_cursor }) => {
        if (!active) return;
        setPosts(page);
        setNextCursor(next_cursor);
      })
      .catch(() => active && setPosts([]));
    return () => {
      active = false;
    };
  }, []);

  async function loadMore() {
    if (!nextCursor) return;
    setLoadingMore(true);
    try {
      const { posts: page, next_cursor } = await fetchFeed(nextCursor);
      setPosts((prev) => [...(prev ?? []), ...page]);
      setNextCursor(next_cursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load more posts.");
    } finally {
      setLoadingMore(false);
    }
  }

  function onCreated(post: CommunityPost) {
    setPosts((prev) => [post, ...(prev ?? [])]);
    setComposerOpen(false);
  }

  async function onDelete(post: CommunityPost) {
    setError(null);
    if (viewing?.id === post.id) setViewing(null);
    if (selectedId === post.id) setSelectedId(null);
    const snapshot = posts;
    setPosts((prev) => (prev ?? []).filter((p) => p.id !== post.id));
    try {
      await deletePost(post.id);
    } catch (err) {
      setPosts(snapshot);
      setError(err instanceof Error ? err.message : "Couldn't delete this post.");
    }
  }

  async function onToggleLike(post: CommunityPost) {
    const liked = !post.liked_by_me;
    setPosts((prev) =>
      (prev ?? []).map((p) =>
        p.id === post.id
          ? { ...p, liked_by_me: liked, like_count: p.like_count + (liked ? 1 : -1) }
          : p,
      ),
    );
    try {
      await (liked ? likePost(post.id) : unlikePost(post.id));
    } catch {
      // Roll back on failure.
      setPosts((prev) =>
        (prev ?? []).map((p) =>
          p.id === post.id
            ? { ...p, liked_by_me: !liked, like_count: p.like_count + (liked ? -1 : 1) }
            : p,
        ),
      );
    }
  }

  function onCommentCountChange(postId: string, delta: number) {
    setPosts((prev) =>
      (prev ?? []).map((p) =>
        p.id === postId ? { ...p, comment_count: p.comment_count + delta } : p,
      ),
    );
  }

  const selectedPost = (posts ?? []).find((p) => p.id === selectedId) ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-clay">Community</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">Feed.</h1>
          <p className="mt-3 text-muted">
            See what everyone else is styling, and share your own looks and finds.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <LayoutToggle value={layout} onChange={setLayout} />
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            New post
          </button>
        </div>
      </div>

      {error && <p className="mt-6 text-sm text-clay-dark">{error}</p>}

      {posts === null ? (
        layout === "grid" ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-3xl bg-line/40" />
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-8 max-w-2xl space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-line/40" />
            ))}
          </div>
        )
      ) : posts.length === 0 ? (
        <EmptyFeed onNewPost={() => setComposerOpen(true)} />
      ) : layout === "grid" ? (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {posts.map((post) => (
              <PostGridTile key={post.id} post={post} onOpen={() => setSelectedId(post.id)} />
            ))}
          </div>
          {nextCursor && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-clay/40 disabled:opacity-60"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="mt-8 space-y-6">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onOpenImage={() => setViewing(post)}
                onDelete={() => onDelete(post)}
                onToggleLike={() => onToggleLike(post)}
                onCommentCountChange={(delta) => onCommentCountChange(post.id, delta)}
              />
            ))}
          </div>
          {nextCursor && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-clay/40 disabled:opacity-60"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </div>
      )}

      <ImageLightbox
        open={Boolean(viewing)}
        src={viewing?.image_url ?? null}
        alt={viewing?.caption ?? "Post"}
        onClose={() => setViewing(null)}
      />

      {selectedPost && (
        <PostDetailModal
          post={selectedPost}
          onClose={() => setSelectedId(null)}
          onOpenImage={() => setViewing(selectedPost)}
          onDelete={() => onDelete(selectedPost)}
          onToggleLike={() => onToggleLike(selectedPost)}
          onCommentCountChange={(delta) => onCommentCountChange(selectedPost.id, delta)}
        />
      )}

      {composerOpen && (
        <ComposerModal onClose={() => setComposerOpen(false)} onCreated={onCreated} />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- Layout toggle */

function LayoutToggle({
  value,
  onChange,
}: {
  value: "list" | "grid";
  onChange: (v: "list" | "grid") => void;
}) {
  return (
    <div className="flex items-center rounded-full border border-line bg-paper p-0.5">
      {(["list", "grid"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-label={v === "list" ? "List view" : "Grid view"}
          aria-pressed={value === v}
          className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${
            value === v ? "bg-ink text-ivory" : "text-muted hover:text-ink"
          }`}
        >
          {v === "list" ? <IconList /> : <IconGrid />}
        </button>
      ))}
    </div>
  );
}

function IconList() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function IconGrid() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/* -------------------------------------------------------------------- Grid tile */

function PostGridTile({ post, onOpen }: { post: CommunityPost; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative aspect-[3/4] overflow-hidden rounded-3xl border border-line bg-ivory"
      aria-label="Open post"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={post.image_url} alt={post.caption ?? "Post"} className="h-full w-full object-cover" />
      {post.source_outfit_id && (
        <span className="absolute left-2 top-2 rounded-full bg-ink/70 px-2.5 py-1 text-[0.6rem] font-medium uppercase tracking-wider text-ivory backdrop-blur">
          FitCheck
        </span>
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/0 to-ink/0 opacity-0 transition-opacity group-hover:opacity-100" />
      <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 p-3 text-ivory opacity-0 transition-opacity group-hover:opacity-100">
        <IconHeartCount filled={post.liked_by_me} count={post.like_count} />
        <IconCommentCount count={post.comment_count} />
      </span>
    </button>
  );
}

function IconHeartCount({ filled, count }: { filled: boolean; count: number }) {
  return (
    <span className="flex items-center gap-1.5 text-sm font-medium">
      <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} aria-hidden>
        <path
          d="M12 20s-7-4.35-9.5-8.5C.7 8.1 2.4 4.5 6 4.5c2 0 3.3 1.1 4 2.2 0.7-1.1 2-2.2 4-2.2 3.6 0 5.3 3.6 3.5 7-2.5 4.15-9.5 8.5-9.5 8.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
      {count}
    </span>
  );
}
function IconCommentCount({ count }: { count: number }) {
  return (
    <span className="flex items-center gap-1.5 text-sm font-medium">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M21 12a8 8 0 1 1-3.4-6.5L21 4l-1 4.4A7.96 7.96 0 0 1 21 12Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      {count}
    </span>
  );
}

/* --------------------------------------------------------------- Detail modal */

function PostDetailModal({
  post,
  onClose,
  onOpenImage,
  onDelete,
  onToggleLike,
  onCommentCountChange,
}: {
  post: CommunityPost;
  onClose: () => void;
  onOpenImage: () => void;
  onDelete: () => void;
  onToggleLike: () => void;
  onCommentCountChange: (delta: number) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <PostCard
          post={post}
          onOpenImage={onOpenImage}
          onDelete={onDelete}
          onToggleLike={onToggleLike}
          onCommentCountChange={onCommentCountChange}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Post card */

function PostCard({
  post,
  onOpenImage,
  onDelete,
  onToggleLike,
  onCommentCountChange,
}: {
  post: CommunityPost;
  onOpenImage: () => void;
  onDelete: () => void;
  onToggleLike: () => void;
  onCommentCountChange: (delta: number) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-paper">
      <div className="flex items-center gap-3 px-4 py-3">
        <Avatar name={post.author_name} url={post.author_avatar_url} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{post.author_name}</p>
          <p className="text-xs text-muted">{formatRelativeTime(post.created_at)}</p>
        </div>
        {post.is_mine && (
          <CardMenu
            items={[
              {
                label: "Delete",
                variant: "danger",
                onClick: () => setConfirming(true),
                icon: (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M5 7h14M10 7V5h4v2M6 7l1 13h10l1-13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ),
              },
            ]}
          />
        )}
      </div>

      <button
        type="button"
        onClick={onOpenImage}
        className="relative block aspect-[4/5] w-full bg-ivory"
        aria-label="View image larger"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.image_url} alt={post.caption ?? "Post"} className="h-full w-full object-cover" />
        {post.source_outfit_id && (
          <span className="absolute left-3 top-3 rounded-full bg-ink/70 px-3 py-1 text-[0.65rem] font-medium uppercase tracking-wider text-ivory backdrop-blur">
            Made with FitCheck
          </span>
        )}
      </button>

      {confirming && (
        <DeleteConfirm
          title="Delete this post?"
          onConfirm={onDelete}
          onCancel={() => setConfirming(false)}
        />
      )}

      <div className="px-4 py-3">
        {post.caption && <p className="text-sm text-ink">{post.caption}</p>}
        {post.link_url && (
          <a
            href={post.link_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-clay hover:text-clay-dark"
          >
            Shop this look
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M7 17 17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        )}

        <div className="mt-3 flex items-center gap-4">
          <button
            type="button"
            onClick={onToggleLike}
            className="flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-clay-dark"
            aria-pressed={post.liked_by_me}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill={post.liked_by_me ? "currentColor" : "none"}
              className={post.liked_by_me ? "text-clay" : ""}
              aria-hidden
            >
              <path
                d="M12 20s-7-4.35-9.5-8.5C.7 8.1 2.4 4.5 6 4.5c2 0 3.3 1.1 4 2.2 0.7-1.1 2-2.2 4-2.2 3.6 0 5.3 3.6 3.5 7-2.5 4.15-9.5 8.5-9.5 8.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            {post.like_count}
          </button>
          <button
            type="button"
            onClick={() => setCommentsOpen((v) => !v)}
            className="flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M21 12a8 8 0 1 1-3.4-6.5L21 4l-1 4.4A7.96 7.96 0 0 1 21 12Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
            {post.comment_count}
          </button>
        </div>
      </div>

      {commentsOpen && (
        <CommentsSection postId={post.id} onCountChange={onCommentCountChange} />
      )}
    </div>
  );
}

function Avatar({ name, url }: { name: string; url: string | null }) {
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt={name} className="h-9 w-9 shrink-0 rounded-full object-cover" />
    );
  }
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-clay-soft text-sm font-semibold text-clay">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString();
}

/* -------------------------------------------------------------------- Comments */

function CommentsSection({
  postId,
  onCountChange,
}: {
  postId: string;
  onCountChange: (delta: number) => void;
}) {
  const [comments, setComments] = useState<PostComment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchComments(postId)
      .then((list) => active && setComments(list))
      .catch(() => active && setComments([]));
    return () => {
      active = false;
    };
  }, [postId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setSubmitting(true);
    setError(null);
    try {
      const comment = await addComment(postId, text);
      setComments((prev) => [...(prev ?? []), comment]);
      onCountChange(1);
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add that comment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function remove(comment: PostComment) {
    const snapshot = comments;
    setComments((prev) => (prev ?? []).filter((c) => c.id !== comment.id));
    onCountChange(-1);
    try {
      await deleteComment(comment.id);
    } catch {
      setComments(snapshot);
      onCountChange(1);
    }
  }

  return (
    <div className="border-t border-line px-4 py-3">
      {comments === null ? (
        <p className="text-xs text-muted">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-muted">No comments yet.</p>
      ) : (
        <ul className="space-y-2">
          {comments.map((comment) => (
            <li key={comment.id} className="flex items-start gap-2">
              <Avatar name={comment.author_name} url={comment.author_avatar_url} />
              <div className="min-w-0 flex-1">
                <p className="text-xs">
                  <span className="font-medium text-ink">{comment.author_name}</span>{" "}
                  <span className="text-ink">{comment.body}</span>
                </p>
                <p className="mt-0.5 text-[0.65rem] text-muted">
                  {formatRelativeTime(comment.created_at)}
                </p>
              </div>
              {comment.is_mine && (
                <button
                  type="button"
                  onClick={() => remove(comment)}
                  aria-label="Delete comment"
                  className="shrink-0 text-muted transition-colors hover:text-clay-dark"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="mt-3 flex items-center gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={500}
          placeholder="Add a comment…"
          className="min-w-0 flex-1 rounded-full border border-line bg-ivory px-3 py-1.5 text-xs text-ink outline-none focus:border-clay"
        />
        <button
          type="submit"
          disabled={submitting || !draft.trim()}
          className="rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-50"
        >
          Post
        </button>
      </form>
      {error && <p className="mt-1 text-xs text-clay-dark">{error}</p>}
    </div>
  );
}

/* -------------------------------------------------------------------- Composer */

function ComposerModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (post: CommunityPost) => void;
}) {
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pastedUrl, setPastedUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function pickFile(f: File | null) {
    setFile(f);
    setPreviewUrl(f ? URL.createObjectURL(f) : null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "upload" && !file) {
      setError("Choose a photo to post.");
      return;
    }
    if (mode === "url" && !pastedUrl.trim()) {
      setError("Paste an image URL to post.");
      return;
    }
    setSubmitting(true);
    try {
      const imageUrl =
        mode === "upload" ? await uploadPostImage(file as File) : await postImageFromUrl(pastedUrl.trim());
      const post = await createPost({
        image_url: imageUrl,
        caption,
        link_url: linkUrl.trim() || null,
      });
      onCreated(post);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create this post.");
    } finally {
      setSubmitting(false);
    }
  }

  const preview = mode === "upload" ? previewUrl : pastedUrl.trim() || null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-line bg-paper p-5 shadow-[0_24px_60px_-24px_rgba(27,26,23,0.5)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-ink">New post</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-ivory"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <form onSubmit={submit} className="mt-4 space-y-4">
          <div className="flex gap-2 rounded-full border border-line bg-ivory p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`flex-1 rounded-full py-1.5 transition-colors ${
                mode === "upload" ? "bg-ink text-ivory" : "text-muted"
              }`}
            >
              Upload a photo
            </button>
            <button
              type="button"
              onClick={() => setMode("url")}
              className={`flex-1 rounded-full py-1.5 transition-colors ${
                mode === "url" ? "bg-ink text-ivory" : "text-muted"
              }`}
            >
              Paste a link
            </button>
          </div>

          {mode === "upload" ? (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-line bg-ivory text-sm text-muted hover:border-clay/40"
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  "Click to choose a photo"
                )}
              </button>
            </div>
          ) : (
            <div>
              <input
                type="url"
                value={pastedUrl}
                onChange={(e) => setPastedUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full rounded-lg border border-line bg-ivory px-3 py-2 text-sm text-ink outline-none focus:border-clay"
              />
              {preview && (
                <div className="mt-2 aspect-[4/3] w-full overflow-hidden rounded-2xl border border-line bg-ivory">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview}
                    alt="Preview"
                    className="h-full w-full object-cover"
                    onError={(e) => (e.currentTarget.style.display = "none")}
                  />
                </div>
              )}
            </div>
          )}

          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Add a caption…"
            className="w-full resize-none rounded-lg border border-line bg-ivory px-3 py-2 text-sm text-ink outline-none focus:border-clay"
          />
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="Shop link (optional)"
            className="w-full rounded-lg border border-line bg-ivory px-3 py-2 text-sm text-ink outline-none focus:border-clay"
          />

          {error && <p className="text-xs text-clay-dark">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay disabled:opacity-60"
          >
            {submitting ? "Posting…" : "Post to feed"}
          </button>
        </form>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- Empty */

function EmptyFeed({ onNewPost }: { onNewPost: () => void }) {
  return (
    <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-clay-soft text-clay">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6.2a3 3 0 0 1 0 5.6M16.5 14.2A5.5 5.5 0 0 1 20.5 19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
      <p className="mt-4 max-w-xs text-sm text-muted">
        No posts yet. Share a look or a find to get the feed started.
      </p>
      <button
        type="button"
        onClick={onNewPost}
        className="mt-5 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-clay"
      >
        New post
      </button>
    </div>
  );
}
