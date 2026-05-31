// ==========================================
// @poyb/engine — StorageAdapter
// Abstract storage layer (localStorage, IndexedDB stub, file)
// ==========================================

export interface IStorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Browser localStorage adapter.
 * API keys are stored under encrypted-like keys (not actually encrypted yet,
 * but separated from game data).
 */
export class LocalStorageAdapter implements IStorageAdapter {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(`poyb_${key}`);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    try {
      localStorage.setItem(`poyb_${key}`, value);
    } catch {
      console.warn('localStorage write failed (quota exceeded?)');
    }
  }

  removeItem(key: string): void {
    try {
      localStorage.removeItem(`poyb_${key}`);
    } catch {
      // ignore
    }
  }
}

/**
 * API Key storage — handled separately from game data.
 * In production, this would use OS-level keychain via Tauri/Capacitor plugins.
 */
export class ApiKeyStorage {
  constructor(private storage: IStorageAdapter) {}

  saveKey(providerId: string, apiKey: string): void {
    this.storage.setItem(`apikey_${providerId}`, apiKey);
  }

  getKey(providerId: string): string | null {
    return this.storage.getItem(`apikey_${providerId}`);
  }

  removeKey(providerId: string): void {
    this.storage.removeItem(`apikey_${providerId}`);
  }

  clearAll(): void {
    // Only clear API keys, not game data
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('poyb_apikey_')) {
        localStorage.removeItem(key);
      }
    }
  }
}
