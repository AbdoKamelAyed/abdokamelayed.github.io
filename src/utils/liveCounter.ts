import { useState, useEffect } from "react";

export function useLiveCounter(initialValue: number, intervalMs = 15000): number {
  const [count, setCount] = useState(initialValue);

  useEffect(() => {
    setCount(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const timer = setInterval(() => {
      // randomly add 0, 1, or 2 live views periodically to make it feel alive
      const increment = Math.random() > 0.4 ? 1 : 0;
      if (increment > 0) {
        setCount((prev) => prev + increment);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [intervalMs]);

  return count;
}
