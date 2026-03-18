import { useSyncExternalStore, useCallback } from "react";

import { postsData } from "../data";

// All post creators are followed by default
const defaultFollowed = new Set(postsData.map((p) => p.username));

let followedUsernames = new Set(defaultFollowed);
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return followedUsernames;
}

function getServerSnapshot() {
  return defaultFollowed;
}

function emit() {
  listeners.forEach((l) => l());
}

export function useFollowStore() {
  const followed = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggleFollow = useCallback((username: string) => {
    const next = new Set(followedUsernames);
    if (next.has(username)) {
      next.delete(username);
    } else {
      next.add(username);
    }
    followedUsernames = next;
    emit();
  }, []);

  const isFollowing = useCallback(
    (username: string) => followed.has(username),
    [followed]
  );

  return { followedUsernames: followed, toggleFollow, isFollowing };
}
