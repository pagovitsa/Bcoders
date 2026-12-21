import { useEffect, useRef, useState } from "react";

// Assembly replaces this literal with a unique, versioned storage key.
const key = "ENTRY_KEY";

export function useSaved<T>(initial: T, valid: (x: T) => boolean) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const [volatile, setVolatile] = useState(false);
  const writable = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        const data = JSON.parse(raw);
        if (!valid(data)) throw Error("Invalid saved state");
        setValue(data);
      }
      writable.current = true;
    } catch {
      writable.current = false;
      setVolatile(true);
    }
    setReady(true);
  }, [valid]);

  function update(next: T) {
    if (!ready || !valid(next)) return;
    setValue(next);
    if (!writable.current) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      writable.current = false;
      setVolatile(true);
    }
  }
  return {state: value, update, ready, volatile};
}
