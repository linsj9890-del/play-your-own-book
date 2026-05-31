// ==========================================
// @poyb/web — LegacyImporter
// Import and set up a legacy world for exploration
// ==========================================

import { useState, useCallback } from 'react';
import type { WorldLegacyV1 } from '@poyb/shared';
import { LegacyExporter } from '@poyb/engine';
import { Button } from '../ui/Button.js';
import { Input } from '../ui/Input.js';

interface LegacyImporterProps {
  onStart: (legacy: WorldLegacyV1, newIdentity: string, newGoal: string) => void;
}

export function LegacyImporter({ onStart }: LegacyImporterProps) {
  const [legacy, setLegacy] = useState<WorldLegacyV1 | null>(null);
  const [newIdentity, setNewIdentity] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [error, setError] = useState('');
  const [timeSkip, setTimeSkip] = useState(50);

  // Handle file upload
  const handleFileLoad = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (data.type === 'world_legacy') {
          setLegacy(data);
          setError('');
        } else {
          setError('文件不是有效的世界遗产格式');
        }
      } catch {
        setError('文件解析失败');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }, []);

  // Handle URL paste
  const handleUrlImport = useCallback(() => {
    const input = window.prompt('粘贴世界遗产分享链接：');
    if (!input) return;

    try {
      const url = new URL(input);
      const legacyParam = url.searchParams.get('legacy');
      if (!legacyParam) {
        setError('链接中未找到世界遗产数据');
        return;
      }
      const data = LegacyExporter.fromShareString(legacyParam);
      if (data) {
        setLegacy(data);
        setError('');
      } else {
        setError('链接中的世界遗产数据无效');
      }
    } catch {
      // Try direct decode
      const data = LegacyExporter.fromShareString(input);
      if (data) {
        setLegacy(data);
        setError('');
      } else {
        setError('无法解析分享链接');
      }
    }
  }, []);

  const handleStart = useCallback(() => {
    if (!legacy) return;
    onStart(legacy, newIdentity || '后世旅人', newGoal || '探索这个古老的世界');
  }, [legacy, newIdentity, newGoal, onStart]);

  return (
    <div className="flex-1 overflow-y-auto p-6 font-serif">
      {!legacy ? (
        <div className="max-w-lg mx-auto text-center mt-20">
          <h2 className="text-2xl text-[var(--color-theme-gold)] tracking-wider mb-8">
            🌍 探索世界遗产
          </h2>
          <p className="text-[#999] mb-8 leading-relaxed">
            世界遗产是由其他玩家创造并分享的完整世界。
            <br />
            你将以全新的身份，在原旅程结束后的未来时间线中探索这个世界。
          </p>

          <div className="flex gap-4 justify-center">
            <label>
              <input type="file" accept=".json" onChange={handleFileLoad} className="hidden" />
              <Button variant="primary" onClick={() => {}}>
                📂 加载遗产文件
              </Button>
            </label>
            <Button variant="secondary" onClick={handleUrlImport}>
              🔗 从链接导入
            </Button>
          </div>

          {error && <p className="text-[#ef4444] text-sm mt-4">{error}</p>}
        </div>
      ) : (
        <div className="max-w-lg mx-auto mt-10">
          <h2 className="text-xl text-[var(--color-theme-gold)] tracking-wider mb-6 text-center">
            《{legacy.story.title}》
          </h2>

          {/* World Info */}
          <div className="bg-[rgba(0,0,0,0.3)] rounded-lg p-6 mb-6 space-y-3 text-sm">
            <div>
              <span className="text-[#666]">世界法则：</span>
              <span className="text-[#ccc]">{legacy.seed.worldRules}</span>
            </div>
            <div>
              <span className="text-[#666]">叙事风格：</span>
              <span className="text-[#ccc]">{legacy.seed.narrativeStyle}</span>
            </div>
            <div>
              <span className="text-[#666]">原主角：</span>
              <span className="text-[#ccc]">{legacy.seed.playerIdentity}</span>
            </div>
            <div>
              <span className="text-[#666]">作者：</span>
              <span className="text-[#ccc]">{legacy.author.name}</span>
            </div>
            <div>
              <span className="text-[#666]">旅程：</span>
              <span className="text-[#ccc]">{legacy.author.turnCount} 回合</span>
            </div>
            {legacy.story.chapters.length > 0 && (
              <div>
                <span className="text-[#666]">已记录章节：</span>
                <span className="text-[#ccc]">{legacy.story.chapters.length} 章</span>
              </div>
            )}
          </div>

          {/* Time Skip */}
          <div className="mb-4">
            <label className="text-xs text-[#666] block mb-2">
              时间跳跃（在原旅程结束后多少年进入世界）
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={5}
                max={500}
                value={timeSkip}
                onChange={(e) => setTimeSkip(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-[var(--color-theme)] text-sm w-16 text-right">{timeSkip} 年</span>
            </div>
          </div>

          {/* New Identity */}
          <div className="space-y-3 mb-6">
            <Input
              label="你的新身份"
              value={newIdentity}
              onChange={(e) => setNewIdentity(e.target.value)}
              placeholder={`${timeSkip}年后的探索者...`}
            />
            <Input
              label="你的执念"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder="你想在这个世界达成什么..."
            />
          </div>

          <Button onClick={handleStart} className="w-full">
            👁️ 进入这个世界遗产
          </Button>

          <button
            onClick={() => setLegacy(null)}
            className="w-full text-center text-xs text-[#666] hover:text-white mt-3 transition-colors"
          >
            返回选择
          </button>
        </div>
      )}
    </div>
  );
}
