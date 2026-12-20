import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'dss-followed-drivers';

function readStoredDriverIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function useFollowedDrivers() {
  const [followedIds, setFollowedIds] = useState<string[]>(() => readStoredDriverIds());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(followedIds));
    } catch {
      // Ignore storage quota or private-mode failures.
    }
  }, [followedIds]);

  const isFollowing = useCallback(
    (driverId: string) => followedIds.includes(driverId),
    [followedIds],
  );

  const toggleFollow = useCallback((driverId: string) => {
    setFollowedIds((prev) =>
      prev.includes(driverId) ? prev.filter((id) => id !== driverId) : [...prev, driverId],
    );
  }, []);

  const clearFollowed = useCallback(() => {
    setFollowedIds([]);
  }, []);

  return {
    followedIds,
    isFollowing,
    toggleFollow,
    clearFollowed,
    count: followedIds.length,
  };
}
