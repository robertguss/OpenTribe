"use client";

import { useState, useCallback, useSyncExternalStore } from "react";

/**
 * Recent search item stored in localStorage
 */
export interface RecentSearch {
  query: string;
  type: string;
  title: string;
}

const STORAGE_KEY = "opentribe-recent-searches";
const MAX_RECENT = 5;

// Shared state for recent searches across components
let listeners: Array<() => void> = [];
let currentSearches: RecentSearch[] = [];

// Cached empty array for SSR to avoid infinite loop
const EMPTY_SEARCHES: RecentSearch[] = [];

function subscribe(listener: () => void) {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getSnapshot() {
  return currentSearches;
}

function getServerSnapshot() {
  return EMPTY_SEARCHES;
}

function loadFromStorage(): RecentSearch[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Failed to load recent searches:", e);
  }
  return [];
}

// Initialize on first load
if (typeof window !== "undefined") {
  currentSearches = loadFromStorage();
}

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Hook for managing recent searches in localStorage.
 *
 * Features:
 * - Load recent searches on mount
 * - Add new searches (limited to 5)
 * - Clear all recent searches
 * - Deduplicates by query
 */
export function useRecentSearches() {
  const recentSearches = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const [isLoaded] = useState(true);

  /**
   * Add a new search to recent searches.
   * Removes duplicates by query and limits to MAX_RECENT items.
   */
  const addRecentSearch = useCallback((search: RecentSearch) => {
    // Remove duplicates
    const filtered = currentSearches.filter((s) => s.query !== search.query);
    // Add new search at start, limit to MAX_RECENT
    const updated = [search, ...filtered].slice(0, MAX_RECENT);
    // Update shared state
    currentSearches = updated;
    // Save to localStorage
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to save recent searches:", e);
    }
    // Notify listeners
    emitChange();
  }, []);

  /**
   * Clear all recent searches from localStorage.
   */
  const clearRecentSearches = useCallback(() => {
    currentSearches = [];
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.error("Failed to clear recent searches:", e);
    }
    emitChange();
  }, []);

  return {
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    isLoaded,
  };
}
