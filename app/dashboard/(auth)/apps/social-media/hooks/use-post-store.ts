import { useSyncExternalStore, useCallback } from "react";

import { postsData, type Post } from "../data";

let userPosts: Post[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  listeners.forEach((l) => l());
}

function getSnapshot() {
  return userPosts;
}

const SERVER_SNAPSHOT: Post[] = [];
function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

export function usePostStore() {
  const posts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const addPost = useCallback((post: Post) => {
    userPosts = [post, ...userPosts];
    emit();
  }, []);

  const deletePost = useCallback((postId: string) => {
    userPosts = userPosts.filter((p) => p.id !== postId);
    emit();
  }, []);

  const editPost = useCallback((postId: string, updates: Partial<Post>) => {
    userPosts = userPosts.map((p) =>
      p.id === postId ? { ...p, ...updates } : p
    );
    emit();
  }, []);

  const findPost = useCallback(
    (id: string): Post | undefined => {
      return posts.find((p) => p.id === id) || postsData.find((p) => p.id === id);
    },
    [posts]
  );

  const allPosts = [...posts, ...postsData];

  return { userPosts: posts, allPosts, addPost, deletePost, editPost, findPost };
}

// Static lookup for non-hook contexts
export function findPostById(id: string): Post | undefined {
  return userPosts.find((p) => p.id === id) || postsData.find((p) => p.id === id);
}
