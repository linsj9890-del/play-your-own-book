// ==========================================
// @poyb/web — LegacySharePanel
// Sharing UI: QR code, copy link, download legacy file
// ==========================================

import { useState, useCallback } from 'react';
import type { WorldLegacyV1 } from '@poyb/shared';
import { LegacyExporter } from '@poyb/engine';
import { ShareService } from '../../services/ShareService.js';
import { Button } from '../ui/Button.js';

interface LegacySharePanelProps {
  legacy: WorldLegacyV1;
}

export function LegacySharePanel({ legacy }: LegacySharePanelProps) {
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState(false);

  // Use a short share URL to avoid QR API length limits
  const shareUrl = (() => {
    try {
      return LegacyExporter.generateShareUrl(legacy);
    } catch {
      return window.location.href;
    }
  })();

  // QR code — handle load errors gracefully
  const qrUrl = (() => {
    try {
      // Limit URL length for QR API compatibility
      const shortUrl = shareUrl.length > 2000
        ? `${window.location.origin}${window.location.pathname}#share:${LegacyExporter.toShareString(legacy).slice(0, 500)}`
        : shareUrl;
      return ShareService.qrCode(shortUrl.slice(0, 1500));
    } catch {
      return '';
    }
  })();

  const handleCopyLink = useCallback(async () => {
    const ok = await ShareService.copyToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [shareUrl]);

  const handleDownload = useCallback(() => {
    ShareService.downloadJSON(
      legacy,
      `WorldLegacy_${(legacy.story.title || 'World').replace(/[^a-zA-Z0-9一-龥]/g, '')}_${Date.now()}.json`,
    );
  }, [legacy]);

  return (
    <div className="text-center">
      <div className="text-sm text-[var(--color-theme-gold)] mb-4 font-serif tracking-wider">
        ✨ 铭刻之页 — 分享你的世界
      </div>

      {/* QR Code */}
      {!qrError && qrUrl ? (
        <div className="inline-block bg-white p-2 rounded mb-3">
          <img
            src={qrUrl}
            alt="QR Code"
            className="w-[160px] h-[160px]"
            onError={() => setQrError(true)}
          />
        </div>
      ) : (
        <div className="inline-block bg-[#111] p-4 rounded mb-3 border border-dashed border-[#333]">
          <p className="text-[#666] text-xs">QR 码生成失败</p>
          <p className="text-[#555] text-[0.6em]">请使用下方链接或下载文件分享</p>
        </div>
      )}

      <p className="text-xs text-[#666] mb-3">
        扫描二维码或复制链接，让他人从你的世界出发
      </p>

      {/* Share URL */}
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          readOnly
          value={shareUrl}
          onClick={(e) => (e.target as HTMLInputElement).select()}
          className="flex-1 bg-black/60 border border-[#333] text-[#aaa] text-xs px-3 py-2 rounded outline-none text-center truncate"
        />
        <Button variant="secondary" onClick={handleCopyLink} className="!text-xs !px-3 !py-2 flex-shrink-0">
          {copied ? '✓ 已复制' : '复制'}
        </Button>
      </div>

      {/* Download as file */}
      <Button variant="ghost" onClick={handleDownload} className="!text-xs">
        💾 下载世界遗产文件 (.json)
      </Button>

      <p className="text-[0.6em] text-[#555] mt-3">
        {legacy.author?.name || '匿名旅人'} · {legacy.author?.turnCount || 0} 回合 ·{' '}
        {legacy.author?.completedAt ? new Date(legacy.author.completedAt).toLocaleDateString('zh-CN') : ''}
      </p>
    </div>
  );
}
