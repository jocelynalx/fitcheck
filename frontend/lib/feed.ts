import { apiRequest } from "@/lib/api";

/** A community feed post, mirroring the `community_posts` table. */
export type CommunityPost = {
  id: string;
  user_id: string;
  author_name: string;
  author_avatar_url: string | null;
  image_url: string;
  caption: string | null;
  link_url: string | null;
  source_outfit_id: string | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  is_mine: boolean;
  created_at: string;
  updated_at: string;
};

/** A comment on a feed post, mirroring the `post_comments` table. */
export type PostComment = {
  id: string;
  post_id: string;
  user_id: string;
  author_name: string;
  author_avatar_url: string | null;
  body: string;
  is_mine: boolean;
  created_at: string;
};

export async function fetchFeed(
  before?: string,
): Promise<{ posts: CommunityPost[]; next_cursor: string | null }> {
  const qs = before ? `?before=${encodeURIComponent(before)}` : "";
  return apiRequest(`/feed/posts${qs}`);
}

/** Share an existing generated look to the feed. */
export async function shareOutfitToFeed(
  outfitId: string,
  caption = "",
  linkUrl = "",
): Promise<CommunityPost> {
  const { post } = await apiRequest<{ post: CommunityPost }>("/feed/posts/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ outfit_id: outfitId, caption, link_url: linkUrl }),
  });
  return post;
}

/** Create a manual post from an already-uploaded/stored image URL. */
export async function createPost(input: {
  image_url: string;
  caption?: string;
  link_url?: string | null;
}): Promise<CommunityPost> {
  const { post } = await apiRequest<{ post: CommunityPost }>("/feed/posts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return post;
}

/** Upload a photo for the post composer; returns its stored URL. */
export async function uploadPostImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { url } = await apiRequest<{ url: string }>("/feed/image", {
    method: "POST",
    body,
  });
  return url;
}

/** Download a pasted clothing photo URL into storage; returns its stored URL. */
export async function postImageFromUrl(url: string): Promise<string> {
  const { url: stored } = await apiRequest<{ url: string }>("/feed/image-from-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return stored;
}

export async function deletePost(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/feed/posts/${id}`, { method: "DELETE" });
}

export async function likePost(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/feed/posts/${id}/like`, { method: "POST" });
}

export async function unlikePost(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/feed/posts/${id}/like`, { method: "DELETE" });
}

export async function fetchComments(postId: string): Promise<PostComment[]> {
  const { comments } = await apiRequest<{ comments: PostComment[] }>(
    `/feed/posts/${postId}/comments`,
  );
  return comments;
}

export async function addComment(postId: string, body: string): Promise<PostComment> {
  const { comment } = await apiRequest<{ comment: PostComment }>(
    `/feed/posts/${postId}/comments`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body }),
    },
  );
  return comment;
}

export async function deleteComment(commentId: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/feed/comments/${commentId}`, { method: "DELETE" });
}
