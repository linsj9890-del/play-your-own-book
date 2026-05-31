// ==========================================
// @poyb/web — SetupPage
// World creation, provider selection, save loading
// ==========================================

import { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PROVIDER_DB, ALL_PROVIDERS } from '@poyb/shared';
import type { ProviderId } from '@poyb/shared';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import { Select } from '../components/ui/Select.js';
import { LoadingOverlay } from '../components/game/LoadingOverlay.js';
import { useSettingsStore } from '../stores/settingsStore.js';
import { createAIAdapter } from '../services/AIService.js';
import { ShareService } from '../services/ShareService.js';
import { LegacyExporter } from '@poyb/engine';
import { LegacyImporter } from '../components/legacy/LegacyImporter.js';

export function SetupPage() {
  const navigate = useNavigate();
  const settings = useSettingsStore();

  const [worldRules, setWorldRules] = useState('');
  const [narrativeStyle, setNarrativeStyle] = useState('');
  const [playerIdentity, setPlayerIdentity] = useState('');
  const [playerGoal, setPlayerGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [legacyDetected, setLegacyDetected] = useState(false);
  const [legacyTitle, setLegacyTitle] = useState('');
  const [showLegacyImporter, setShowLegacyImporter] = useState(false);

  // Check for world legacy in URL hash on mount
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#share:')) {
      const data = ShareService.parseShareHash();
      if (data) {
        setWorldRules(data.worldRules);
        setNarrativeStyle(data.narrativeStyle);
        setPlayerIdentity(data.playerIdentity);
        setPlayerGoal(data.playerGoal);
        setLegacyDetected(true);
        setLegacyTitle('分享的世界');
      }
    }
    // Check for full legacy in query string
    const params = new URLSearchParams(window.location.search);
    const legacyParam = params.get('legacy');
    if (legacyParam) {
      const legacy = LegacyExporter.fromShareString(legacyParam);
      if (legacy) {
        setWorldRules(legacy.seed.worldRules);
        setNarrativeStyle(legacy.seed.narrativeStyle);
        setPlayerIdentity(legacy.seed.playerIdentity);
        setPlayerGoal(legacy.seed.playerGoal);
        setLegacyDetected(true);
        setLegacyTitle(legacy.story.title);
      }
    }
  }, []);

  const providerOptions = ALL_PROVIDERS.map((id) => ({
    value: id,
    label: PROVIDER_DB[id].name,
  }));

  // ---- Dice Roll Helpers ----

  const rollField = useCallback(
    async (targetSetter: (v: string) => void, sysMsg: string) => {
      if (!settings.apiKey) {
        setError('需要引擎密令 (API KEY)');
        return;
      }
      setLoading(true);
      try {
        const adapter = createAIAdapter(settings.apiKey);
        const res = await adapter.chat(sysMsg, '生成设定');
        let j = res.replace(/```json/gi, '').replace(/```/g, '').trim();
        j = j.substring(j.indexOf('{'), j.lastIndexOf('}') + 1);
        const d = JSON.parse(j);
        targetSetter(d.value || Object.values(d)[0] || '');
      } catch (e) {
        setError(`生成失败：${(e as Error).message}`);
      } finally {
        setLoading(false);
      }
    },
    [settings.apiKey],
  );

  const rollWorld = () =>
    rollField(
      setWorldRules,
      '你是一位中文网文世界架构师。请随机生成一个吸引人的世界背景（15-25字），必须是中文叙事主流类型：玄幻、仙侠、武侠、科幻、悬疑、盗墓、宫斗、都市异能、末日废土、历史权谋、中式克苏鲁等。JSON格式：{"world":"..."}"',
    );

  const rollStyle = () => {
    if (!worldRules) return setError('请先生成世界法则');
    rollField(
      setNarrativeStyle,
      `当前世界背景："${worldRules}"。请选择最适合这个世界法则的叙事风格（如：仙侠/悬疑/赛博朋克/克苏鲁/史诗奇幻/末日废土/武侠等），氛围必须与世界法则高度契合。JSON格式：{"style":"..."}"`,
    );
  };

  const rollPersona = () => {
    if (!worldRules || !narrativeStyle) return setError('请先生成世界法则和叙事风格');
    rollField(
      setPlayerIdentity,
      `当前设定：世界="${worldRules}"，风格="${narrativeStyle}"。请生成一个身份（8-15字），必须既符合世界法则，又契合叙事风格，让玩家能自然代入。JSON格式：{"persona":"..."}"`,
    );
  };

  const rollGoal = () => {
    if (!worldRules || !narrativeStyle || !playerIdentity) return setError('请先生成世界法则、叙事风格和身份');
    rollField(
      setPlayerGoal,
      `当前设定：世界="${worldRules}"，风格="${narrativeStyle}"，身份="${playerIdentity}"。请生成一个执念目标（10-20字），必须优先由身份推导，再符合世界法则，最后契合叙事风格。JSON格式：{"goal":"..."}"`,
    );
  };

  const rollDestiny = async () => {
    if (!settings.apiKey) {
      setError('需要引擎密令 (API KEY)');
      return;
    }
    setLoading(true);
    try {
      const adapter = createAIAdapter(settings.apiKey);
      const res = await adapter.chat(
        `你是一位中文网文/影视/游戏的世界架构师。请随机生成一套完整的文字游戏设定，要求：
1. 灵感来源必须是中文叙事作品的主流类型：玄幻、仙侠、武侠、科幻、悬疑、盗墓、宫斗、都市异能、末日废土、历史权谋、克苏鲁中式改编等。
2. 四个维度的推导逻辑为：世界法则→叙事风格→你的身份→初始执念。
3. 不要生成孤立或抽象的概念，要让玩家一眼就能脑补出一部小说或游戏的序幕。
严格以JSON格式返回，不要任何markdown标记：
{"world":"世界背景(20字)","style":"叙事风格","persona":"玩家身份(10字)","goal":"玩家执念(15字)"}`,
        '生成随机设定',
      );
      let j = res.replace(/```json/gi, '').replace(/```/g, '').trim();
      j = j.substring(j.indexOf('{'), j.lastIndexOf('}') + 1);
      const d = JSON.parse(j);
      setWorldRules(d.world || '');
      setNarrativeStyle(d.style || '');
      setPlayerIdentity(d.persona || '');
      setPlayerGoal(d.goal || '');
    } catch (e) {
      setError(`命运扭曲失败：${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // ---- Boot ----

  const startWorld = () => {
    if (!settings.apiKey) {
      setError('需要引擎密令 (API KEY)');
      return;
    }
    if (!worldRules.trim() || !playerIdentity.trim()) {
      setError('请至少填写世界法则和你的身份');
      return;
    }

    // Store world config in sessionStorage for GamePage to read
    sessionStorage.setItem(
      'poyb_world_config',
      JSON.stringify({
        worldRules: worldRules.trim(),
        narrativeStyle: narrativeStyle.trim() || '未知',
        playerIdentity: playerIdentity.trim(),
        playerGoal: playerGoal.trim() || '活下去',
      }),
    );

    navigate('/game');
  };

  // ---- Load Game ----

  const handleLoadGame = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        sessionStorage.setItem('poyb_load_data', JSON.stringify(data));
        navigate('/game?load=1');
      } catch {
        setError('读取世界内核失败：存档格式无效');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex justify-center items-center w-full h-full p-5">
      <LoadingOverlay show={loading} />

      <div className="setup-box w-[700px] max-w-[90%] bg-[var(--color-panel)] p-10 rounded-xl border-t-2 border-[var(--color-theme)] [box-shadow:0_20px_50px_rgba(0,0,0,0.9)] max-h-[95vh] overflow-y-auto">
        {legacyDetected && (
          <div className="mb-6 p-3 bg-[rgba(212,175,55,0.1)] border border-[rgba(212,175,55,0.3)] rounded text-center">
            <span className="text-[var(--color-theme-gold)] text-sm">🌍 世界遗产已加载：{legacyTitle}</span>
            <p className="text-[#888] text-xs mt-1">设定已自动填充，你可以调整后进入，或直接开始探索</p>
          </div>
        )}

        <h1 className="mb-6 text-[26px] uppercase font-serif tracking-[3px] text-[var(--color-theme)] text-center">
          AWAKEN YOUR WORLD
        </h1>

        {/* Platform Selector */}
        <div className="flex gap-4">
          <Select
            label="AI 平台"
            options={providerOptions}
            value={settings.provider}
            onChange={(e) => settings.setProvider(e.target.value as ProviderId)}
          />
        </div>

        {/* API Key — one key for all modalities */}
        <Input
          label={<span>API Key <span className="text-[#ff5555]">*必填（文本/图像/语音共用）</span></span>}
          type="password"
          value={settings.apiKey}
          onChange={(e) => settings.setApiKey(e.target.value)}
          placeholder="输入密钥，文本·图像·语音三模通用..."
        />

        {/* Proxy */}
        <Input
          label={<span>CORS 代理 <span className="text-[#888] text-xs">(API 若被浏览器跨域拦截时填写)</span></span>}
          type="text"
          value={settings.proxyUrl}
          onChange={(e) => settings.setProxyUrl(e.target.value)}
          placeholder="例如 https://corsproxy.io/? 留空则直连"
        />

        {/* Text Model */}
        <Select
          label="📝 文本模型"
          options={PROVIDER_DB[settings.provider].textModels.map(m => ({ value: m.id, label: m.name }))}
          value={settings.textModel}
          onChange={(e) => settings.setTextModel(e.target.value)}
        />

        {/* Image Model */}
        {PROVIDER_DB[settings.provider].imageModels && PROVIDER_DB[settings.provider].imageModels!.length > 0 && (
          <Select
            label="🎨 图像模型"
            options={[
              { value: '', label: '不使用（免费 Pollinations 兜底）' },
              ...PROVIDER_DB[settings.provider].imageModels!.map(m => ({ value: m.id, label: m.name })),
            ]}
            value={settings.imageModel}
            onChange={(e) => settings.setImageModel(e.target.value)}
          />
        )}

        {/* TTS Model */}
        <Select
          label="🔊 语音模型"
          options={[
            { value: 'web-speech', label: '浏览器内置 (免费)' },
            ...(PROVIDER_DB[settings.provider].ttsModels || []).map(m => ({ value: m.id, label: m.name })),
          ]}
          value={settings.ttsModel}
          onChange={(e) => settings.setTTSModel(e.target.value)}
        />

        {/* ===== 高级模式：逐模块覆盖 ===== */}
        <div className="border-t border-[#222] my-4 pt-4">
          <label className="flex items-center gap-2 cursor-pointer text-xs text-[var(--color-text-muted)] hover:text-white transition-colors">
            <input
              type="checkbox"
              checked={settings.advancedMode}
              onChange={(e) => settings.setAdvancedMode(e.target.checked)}
              className="accent-[var(--color-theme)]"
            />
            ⚙️ 高级模式 — 单独设置图像/语音平台和 Key
          </label>

          {settings.advancedMode && (
            <div className="mt-3 space-y-3 pl-2 border-l-2 border-[#333]">
              {/* 图像覆盖 */}
              <div>
                <label className="text-[#ffaa55] text-xs mb-1 block">🎨 图像引擎覆盖</label>
                <div className="flex gap-2">
                  <Select
                    options={[{ value: '', label: '跟随主平台' }, ...ALL_PROVIDERS.map(id => ({ value: id, label: PROVIDER_DB[id].name }))]}
                    value={settings.imageOverrideProvider}
                    onChange={(e) => settings.setImageOverrideProvider(e.target.value as ProviderId | '')}
                  />
                  {settings.imageOverrideProvider && (
                    <Input
                      type="password"
                      value={settings.imageOverrideKey}
                      onChange={(e) => settings.setImageOverrideKey(e.target.value)}
                      placeholder="图像独立 Key"
                    />
                  )}
                </div>
                {settings.imageOverrideProvider && PROVIDER_DB[settings.imageOverrideProvider as ProviderId]?.imageModels && (
                  <Select
                    options={PROVIDER_DB[settings.imageOverrideProvider as ProviderId].imageModels!.map(m => ({ value: m.id, label: m.name }))}
                    value={settings.imageModel}
                    onChange={(e) => settings.setImageModel(e.target.value)}
                  />
                )}
              </div>

              {/* TTS 覆盖 */}
              <div>
                <label className="text-[#ffaa55] text-xs mb-1 block">🔊 语音引擎覆盖</label>
                <div className="flex gap-2">
                  <Select
                    options={[{ value: '', label: '跟随主平台' }, ...ALL_PROVIDERS.map(id => ({ value: id, label: PROVIDER_DB[id].name }))]}
                    value={settings.ttsOverrideProvider}
                    onChange={(e) => settings.setTTSOverrideProvider(e.target.value as ProviderId | '')}
                  />
                  {settings.ttsOverrideProvider && (
                    <Input
                      type="password"
                      value={settings.ttsOverrideKey}
                      onChange={(e) => settings.setTTSOverrideKey(e.target.value)}
                      placeholder="TTS 独立 Key"
                    />
                  )}
                </div>
                {settings.ttsOverrideProvider && PROVIDER_DB[settings.ttsOverrideProvider as ProviderId]?.ttsModels && (
                  <Select
                    options={[
                      { value: 'web-speech', label: '浏览器内置 (免费)' },
                      ...PROVIDER_DB[settings.ttsOverrideProvider as ProviderId].ttsModels!.map(m => ({ value: m.id, label: m.name })),
                    ]}
                    value={settings.ttsModel}
                    onChange={(e) => settings.setTTSModel(e.target.value)}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Idle */}
        <Input
          label={<span>世界自动演进间隔 <span className="text-[#ffaa55] text-xs">(分钟·无操作时 AI 会主动推动时间)</span></span>}
          type="number"
          value={String(settings.idleMinutes)}
          onChange={(e) => settings.setIdleMinutes(parseInt(e.target.value) || 3)}
          min={1}
          max={30}
        />

        <div className="border-t border-[#222] my-6" />

        {/* Dice */}
        <Button variant="secondary" onClick={rollDestiny} disabled={loading} className="w-full mb-4">
          🎲 掷入命运之轮 (AI随机生成全套脑洞)
        </Button>

        {/* World inputs */}
        <div className="flex gap-4">
          <Input
            label={<span>【世界法则】 <span className="dice-mini cursor-pointer" onClick={rollWorld}>🎲</span></span>}
            value={worldRules}
            onChange={(e) => setWorldRules(e.target.value)}
            placeholder="深海封闭堡垒，人类靠提取荧光水母生存"
          />
          <Input
            label={<span>【叙事风格】 <span className="dice-mini cursor-pointer" onClick={rollStyle}>🎲</span></span>}
            value={narrativeStyle}
            onChange={(e) => setNarrativeStyle(e.target.value)}
            placeholder="克苏鲁恐怖 / 压抑"
          />
        </div>
        <div className="flex gap-4">
          <Input
            label={<span>【你的身份】 <span className="dice-mini cursor-pointer" onClick={rollPersona}>🎲</span></span>}
            value={playerIdentity}
            onChange={(e) => setPlayerIdentity(e.target.value)}
            placeholder="即将变异的潜水员"
          />
          <Input
            label={<span>【初始执念】 <span className="dice-mini cursor-pointer" onClick={rollGoal}>🎲</span></span>}
            value={playerGoal}
            onChange={(e) => setPlayerGoal(e.target.value)}
            placeholder="找到传说中能见到太阳的舱门"
          />
        </div>

        <div className="border-t border-[#222] my-4" />


        {/* Action Buttons */}
        <div className="flex gap-4 mt-4">
          <Button onClick={startWorld} disabled={loading} className="flex-[2]">
            👁️ 连接神经突触 (进入世界)
          </Button>
          <input
            type="file"
            id="fileLoadInput"
            accept=".json"
            onChange={handleLoadGame}
            className="hidden"
          />
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => document.getElementById('fileLoadInput')?.click()}
          >
            唤醒旧世界 (读档)
          </Button>
        </div>

        {/* World Legacy Import */}
        <div className="border-t border-[#222] my-4 pt-4">
          <button
            onClick={() => setShowLegacyImporter(!showLegacyImporter)}
            className="text-xs text-[#888] hover:text-[var(--color-theme-gold)] transition-colors w-full text-center"
          >
            {showLegacyImporter ? '收起' : '🌍 探索世界遗产...'}
          </button>

          {showLegacyImporter && (
            <LegacyImporter
              onStart={(legacy, newIdentity, newGoal) => {
                sessionStorage.setItem('poyb_world_config', JSON.stringify({
                  worldRules: legacy.seed.worldRules,
                  narrativeStyle: legacy.seed.narrativeStyle,
                  playerIdentity: newIdentity,
                  playerGoal: newGoal,
                }));
                navigate('/game');
              }}
            />
          )}
        </div>

        {error && (
          <div className="text-[#ef4444] mt-4 text-sm text-center">{error}</div>
        )}
      </div>
    </div>
  );
}
