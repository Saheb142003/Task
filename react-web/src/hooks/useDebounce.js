import { useEffect, useState } from 'react';

// Delays updating the returned value so search inputs wait 800ms after typing stops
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
