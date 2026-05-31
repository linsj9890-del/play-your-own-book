// ==========================================
// @poyb/web — ShareService
// URL compression, QR code, clipboard for world sharing
// ==========================================

export class ShareService {
  /** Encode an object to a URL-safe base64 string. */
  static encode(data: Record<string, unknown>): string {
    try {
      return btoa(encodeURIComponent(JSON.stringify(data)));
    } catch {
      return '';
    }
  }

  /** Decode a URL-safe base64 string to an object. */
  static decode(encoded: string): Record<string, unknown> | null {
    try {
      return JSON.parse(decodeURIComponent(atob(encoded)));
    } catch {
      return null;
    }
  }

  /** Generate a shareable URL with the world seed encoded. */
  static generateWorldShareURL(seed: {
    worldRules: string;
    narrativeStyle: string;
    playerIdentity: string;
    playerGoal: string;
  }): string {
    const encoded = this.encode(seed as unknown as Record<string, unknown>);
    return `${window.location.origin}${window.location.pathname}#share:${encoded}`;
  }

  /** Parse a share URL hash to extract the world seed. */
  static parseShareHash(): {
    worldRules: string;
    narrativeStyle: string;
    playerIdentity: string;
    playerGoal: string;
  } | null {
    const hash = window.location.hash;
    if (!hash.startsWith('#share:')) return null;

    const encoded = hash.slice(7);
    const data = this.decode(encoded);
    if (!data) return null;

    return {
      worldRules: (data.w || data.worldRules || '') as string,
      narrativeStyle: (data.s || data.narrativeStyle || '') as string,
      playerIdentity: (data.p || data.playerIdentity || '') as string,
      playerGoal: (data.g || data.playerGoal || '') as string,
    };
  }

  /** Generate QR code URL. */
  static qrCode(data: string, size = 200): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}`;
  }

  /** Copy text to clipboard. */
  static async copyToClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const success = document.execCommand('copy');
      document.body.removeChild(textarea);
      return success;
    }
  }

  /** Download a JSON file. */
  static downloadJSON(data: unknown, filename: string): void {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
