import { useState, useEffect, useCallback } from 'react';
import { startOfToday, addDays } from 'date-fns';
import api from '../services/api';

export function useToday() {
  const [today, setToday] = useState(startOfToday);
  useEffect(() => {
    const timer = setTimeout(
      () => setToday(startOfToday()),
      Math.max(0, addDays(today, 1) - Date.now()) + 50,
    );
    return () => clearTimeout(timer);
  }, [today]);
  return today;
}

export function usePantry(enabled = true) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    // Defer the read until the mount survives React's development effect replay.
    queueMicrotask(async () => {
      if (!current) return;
      setStatus('loading');
      try {
        const response = await api.get('/pantry/');
        if (!current) return;
        if (!Array.isArray(response.data.data)) throw Error('Invalid pantry response');
        setItems(response.data.data);
        setStatus('ready');
      } catch {
        if (current) setStatus('failed');
      }
    });
    return () => {
      current = false;
    };
  }, [enabled, attempt]);
  return { items, setItems, status, reload };
}
