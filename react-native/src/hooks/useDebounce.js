import { useEffect, useState } from 'react';

// Delays search updates by 800ms so FlatList filtering waits until typing pauses
export function useDebounce(value, delayMs = 800) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
