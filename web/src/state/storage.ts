/**
 * Where the store keeps the saved state. The app uses the browser's
 * localStorage; tests use memory, so the store can be checked in Node.
 */
export interface StateStorage {
  /** The saved state as written, or null when nothing is saved or it cannot be read. */
  read(): string | null;
  /** Saves the state. Saving is best effort; a failure leaves the demo running from memory. */
  write(raw: string): void;
  /** Calls back when another tab changes the saved state, and returns a function that stops it. */
  onExternalChange(callback: () => void): () => void;
}

/** The saved state in this browser's localStorage, shared by every tab of the app. */
export function localStorageAdapter(key: string): StateStorage {
  return {
    read() {
      try {
        return window.localStorage.getItem(key);
      } catch {
        // Storage can be unavailable, for example in a locked-down browser.
        return null;
      }
    },
    write(raw) {
      try {
        window.localStorage.setItem(key, raw);
      } catch {
        // Not saving is fine; the demo keeps working from memory.
      }
    },
    onExternalChange(callback) {
      // The browser fires `storage` only in the other tabs, never in the one that wrote.
      const onStorage = (event: Event) => {
        if ((event as StorageEvent).key === key) callback();
      };
      window.addEventListener("storage", onStorage);
      return () => window.removeEventListener("storage", onStorage);
    },
  };
}

/** Storage in memory for tests, with a way to play a write from another tab. */
export interface MemoryStorage extends StateStorage {
  writeFromAnotherTab(raw: string | null): void;
}

export function memoryStorage(initial: string | null = null): MemoryStorage {
  let saved = initial;
  const callbacks = new Set<() => void>();
  return {
    read: () => saved,
    write(raw) {
      saved = raw;
    },
    onExternalChange(callback) {
      callbacks.add(callback);
      return () => callbacks.delete(callback);
    },
    writeFromAnotherTab(raw) {
      saved = raw;
      callbacks.forEach((callback) => callback());
    },
  };
}
