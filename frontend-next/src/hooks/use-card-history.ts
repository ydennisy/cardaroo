'use client';

import { useState, useEffect, useCallback } from 'react';
import type { CardHistoryEntry } from '@/types';

const STORAGE_KEY = 'cardaroo-card-history';
const MAX_HISTORY = 50;

function readHistory(): CardHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function writeHistory(entries: CardHistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // storage full or unavailable
  }
}

function useCardHistory() {
  const [history, setHistory] = useState<CardHistoryEntry[]>([]);

  useEffect(() => {
    setHistory(readHistory());
  }, []);

  const addCards = useCallback((cards: CardHistoryEntry[]) => {
    setHistory((prev) => {
      const merged = [...cards, ...prev];
      const trimmed = merged.slice(0, MAX_HISTORY);
      writeHistory(trimmed);
      return trimmed;
    });
  }, []);

  const removeCard = useCallback((id: string) => {
    setHistory((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      writeHistory(filtered);
      return filtered;
    });
  }, []);

  const clearHistory = useCallback(() => {
    writeHistory([]);
    setHistory([]);
  }, []);

  return { history, addCards, removeCard, clearHistory };
}

export { useCardHistory };
