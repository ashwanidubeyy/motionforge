export type SceneStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

export function createBrowserSceneStorage(): SceneStorage | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage;
}

export function createMemorySceneStorage(
  initial?: Map<string, string>,
): SceneStorage {
  const map = new Map(initial);
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

export function isStorageQuotaError(error: unknown): boolean {
  if (!(error instanceof DOMException)) {
    return false;
  }
  return error.name === "QuotaExceededError" || error.code === 22;
}