import { useCallback, useState } from 'react';

interface HistoryStack<T> {
  past: T[];
  present: T | null;
  future: T[];
}

export function useHistoryState<T>(maxHistory = 50) {
  const [stack, setStack] = useState<HistoryStack<T>>({
    past: [],
    present: null,
    future: [],
  });

  const reset = useCallback((initialValue: T | null) => {
    setStack({ past: [], present: initialValue, future: [] });
  }, []);

  const set = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setStack((curr) => {
        if (curr.present === null) return curr;
        const next =
          typeof updater === 'function' ? (updater as (p: T) => T)(curr.present) : updater;
        const nextPast = [...curr.past, curr.present].slice(-maxHistory);
        return { past: nextPast, present: next, future: [] };
      });
    },
    [maxHistory]
  );

  const undo = useCallback(() => {
    setStack((curr) => {
      if (curr.past.length === 0 || curr.present === null) return curr;
      const previous = curr.past[curr.past.length - 1];
      return {
        past: curr.past.slice(0, -1),
        present: previous,
        future: [curr.present, ...curr.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setStack((curr) => {
      if (curr.future.length === 0 || curr.present === null) return curr;
      const next = curr.future[0];
      return {
        past: [...curr.past, curr.present],
        present: next,
        future: curr.future.slice(1),
      };
    });
  }, []);

  return {
    state: stack.present,
    canUndo: stack.past.length > 0,
    canRedo: stack.future.length > 0,
    set,
    reset,
    undo,
    redo,
  };
}
