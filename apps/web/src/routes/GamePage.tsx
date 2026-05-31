// ==========================================
// @poyb/web — GamePage
// Main gameplay interface with sidebar, story stream, and input
// ==========================================

import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SaveManager } from '@poyb/engine';
import type { SaveData } from '@poyb/engine';
import { cleanDisplayText } from '@poyb/shared';
import { useWorldStore } from '../stores/worldStore.js';
import { useNovelStore } from '../stores/novelStore.js';
import { useCausalStore } from '../stores/causalStore.js';
import { useMapStore } from '../stores/mapStore.js';
import { useUIStore } from '../stores/uiStore.js';
import { useSettingsStore } from '../stores/settingsStore.js';
import { getGameService, resetGameService } from '../services/GameService.js';
import { getAudioService } from '../services/AudioService.js';
import { createAIAdapter } from '../services/AIService.js';
import { StoryNode } from '../components/game/StoryNode.js';
import { InputBar } from '../components/game/InputBar.js';
import { StatePanel } from '../components/game/StatePanel.js';
import { TimelinePanel } from '../components/game/TimelinePanel.js';
import { EyeAnimation } from '../components/game/EyeAnimation.js';
import { LoadingOverlay } from '../components/game/LoadingOverlay.js';
import { NovelReader } from '../components/novel/NovelReader.js';
import { CausalGraph } from '../components/causal/CausalGraph.js';
import { ReverseFlowPanel } from '../components/causal/ReverseFlowPanel.js';
import { WorldMap } from '../components/map/WorldMap.js';
import { NPCPanel } from '../components/game/NPCPanel.js';
import { HelpButton } from '../components/ui/HelpPanel.js';
import { LegacySharePanel } from '../components/legacy/LegacySharePanel.js';
import { LegacyExporter } from '@poyb/engine';
import { Button } from '../components/ui/Button.js';
import { Modal } from '../components/ui/Modal.js';

type ActiveView = 'game' | 'novel' | 'causal' | 'map';

export function GamePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isLoad = searchParams.get('load') === '1';

  const world = useWorldStore((s) => s.world);
  const gameActive = useWorldStore((s) => s.gameActive);
  const novel = useNovelStore();
  const causal = useCausalStore();
  const mapStore = useMapStore();
  const { loading, epicModalOpen, error } = useUIStore();
  const setLoading = useUIStore((s) => s.setLoading);
  const setEpicModalOpen = useUIStore((s) => s.setEpicModalOpen);
  const setError = useUIStore((s) => s.setError);
  const settings = useSettingsStore();

  // Service ref — MUST be declared before any useState that references it
  const serviceRef = useRef(getGameService());

  // Reverse flow state
  const [reverseFlowEnabled, setReverseFlowEnabled] = useState(false);
  const [branches, setBranches] = useState(serviceRef.current.butterfly.allBranches);
  const [activeBranchId, setActiveBranchId] = useState(serviceRef.current.butterfly.activeBranch?.branchId || '');

  // View switching
  const [activeView, setActiveView] = useState<ActiveView>('game');

  // Stream display state
  const [streamNodes, setStreamNodes] = useState<Array<{ type: 'player' | 'ai' | 'error' | 'system'; content: string; raw?: boolean }>>([]);
  const [streamingNodeContent, setStreamingNodeContent] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  // Epic modal state
  const [epicTitle, setEpicTitle] = useState('');
  const [epicText, setEpicText] = useState('');
  const [epicReady, setEpicReady] = useState(false);
  const [worldLegacy, setWorldLegacy] = useState<any>(null);

  // Error page state (shown when init fails, so user stays on this page)
  const [initError, setInitError] = useState<string | null>(null);
  const [initPhase, setInitPhase] = useState('');
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sidebar toggle for mobile
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const streamRef = useRef<HTMLDivElement>(null);

  // ---- Initialize World ----

  useEffect(() => {
    const service = serviceRef.current;

    const init = async () => {
      if (isLoad) {
        // Load saved game
        const loadDataStr = sessionStorage.getItem('poyb_load_data');
        if (!loadDataStr) {
          setInitError('未找到存档数据 — 请从首页重新开始');
          return;
        }

        try {
          const data = JSON.parse(loadDataStr);
          const save = SaveManager.deserialize(JSON.stringify(data));
          service.restoreFromSave(save.world, save.history || [], data.fullLog || '');
          sessionStorage.removeItem('poyb_load_data');

          // Reconstruct stream from saved world state + history
          const nodes: Array<{ type: 'player' | 'ai' | 'error' | 'system'; content: string; raw?: boolean }> = [];

          // World summary header
          const w = save.world;
          nodes.push({
            type: 'system',
            content: `📖 世界已恢复 · 第 ${w.turn} 回合 · ${w.player.identity} · HP:${w.player.stats.hp} SAN:${w.player.stats.sanity}`,
          });

          // Reconstruct story from history (last 20 messages)
          const historyMsgs = save.history || data.history || [];
          const recentMsgs = historyMsgs.slice(-20);
          for (const msg of recentMsgs) {
            if (msg.role === 'user') {
              nodes.push({ type: 'player', content: msg.content });
            } else if (msg.role === 'assistant') {
              const clean = msg.content
                .replace(/\[STATE\]\s*\{[\s\S]*?\}/g, '')
                .replace(/\[MOOD:[^\]]+\]/gi, '')
                .replace(/\[NOVEL\][\s\S]*?(?=\[|$)/gi, '')
                .replace(/\[CAUSAL\]\s*\{[\s\S]*?\}/g, '')
                .replace(/\[NPC\]\s*\{[\s\S]*?\}/g, '')
                .replace(/\[MAP\]\s*\{[\s\S]*?\}/g, '')
                .trim();
              if (clean) {
                nodes.push({ type: 'ai', content: clean, raw: true });
              }
            }
          }

          // If no history reconstructed, show restore message
          if (nodes.length <= 1) {
            nodes.push({ type: 'ai', content: '存档恢复成功，记忆锚点已重新建立。世界在等待你的下一步行动。', raw: false });
          }

          setStreamNodes(nodes);
          getAudioService().init();
        } catch (e) {
          console.error('Load failed:', e);
          setInitError(`读档失败：${(e as Error).message}`);
          return;
        }
      } else {
        // New world
        const configStr = sessionStorage.getItem('poyb_world_config');
        if (!configStr) {
          setInitError('未找到世界配置 — 请从首页重新开始');
          return;
        }

        const config = JSON.parse(configStr);
        sessionStorage.removeItem('poyb_world_config');

        setInitPhase('正在初始化世界引擎...');
        setLoading(true);
        setStreamNodes([]);
        setStreamingNodeContent('');

        try {
          setInitPhase('正在连接音频系统...');
          const audio = getAudioService();
          audio.init();

          setInitPhase('正在创建世界...');
          service.initialize(
            config.worldRules,
            config.narrativeStyle,
            config.playerIdentity,
            config.playerGoal,
          );

          // Setup adapter with API key
          setInitPhase('正在连接 AI 引擎...');
          createAIAdapter(settings.apiKey);

          // Verify we have key
          if (!settings.apiKey) {
            throw new Error('API Key 未设置，请返回首页填入密钥');
          }

          setInitPhase('正在唤醒世界...');
          audio.playHeartbeat();

          const content = await service.processOpening(async (delta) => {
            setStreamingNodeContent((prev) => prev + delta);
          });

          // Finalize the streaming content
          setStreamNodes([{ type: 'ai', content: cleanDisplayText(content), raw: true }]);
          setStreamingNodeContent('');
          setIsStreaming(false);
          setInitPhase('');
        } catch (e) {
          console.error('World init failed:', e);
          useWorldStore.getState().setGameActive(false);
          setInitError(`世界唤醒失败：${(e as Error).message}`);
          setLoading(false);
          return;
        } finally {
          setLoading(false);
        }
      }

      // Start idle timer
      resetIdleTimer();
    };

    init();

    // Beforeunload handler
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (gameActive) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- Auto-scroll ----

  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [streamNodes, streamingNodeContent]);

  // ---- Idle Timer ----

  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    const ms = (settings.idleMinutes || 3) * 60 * 1000;
    idleTimerRef.current = setTimeout(() => {
      processIdle();
    }, ms);
  }, [settings.idleMinutes]);

  // ---- Process Player Action ----

  const handleAction = useCallback(
    async (action: string) => {
      if (isStreaming) return;
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

      const service = serviceRef.current;

      setStreamNodes((prev) => [...prev, { type: 'player', content: action }]);
      setIsStreaming(true);
      setStreamingNodeContent('');

      try {
        const content = await service.processAction(action, false, async (delta) => {
          setStreamingNodeContent((prev) => prev + delta);
        });

        const cleanContent = cleanDisplayText(content);

        setStreamNodes((prev) => [
          ...prev,
          { type: 'ai', content: cleanContent, raw: true },
        ]);
        setStreamingNodeContent('');
      } catch (e) {
        setStreamNodes((prev) => [
          ...prev,
          { type: 'error', content: `[世界裂隙] ${(e as Error).message}` },
        ]);
      } finally {
        setIsStreaming(false);
        resetIdleTimer();
      }
    },
    [isStreaming],
  );

  // ---- Process Idle ----

  const processIdle = useCallback(async () => {
    if (isStreaming) {
      resetIdleTimer();
      return;
    }

    const service = serviceRef.current;
    setIsStreaming(true);
    setStreamingNodeContent('');

    try {
      const content = await service.processIdleAction(async (delta) => {
        setStreamingNodeContent((prev) => prev + delta);
      });

      const cleanContent = cleanDisplayText(content);
      setStreamNodes((prev) => [
        ...prev,
        { type: 'system', content: `[世界自动演进 - 回合 ${service.world.turn}]` },
        { type: 'ai', content: cleanContent, raw: true },
      ]);
      setStreamingNodeContent('');
    } catch (e) {
      console.warn('Idle trigger failed:', e);
    } finally {
      setIsStreaming(false);
      resetIdleTimer();
    }
  }, [isStreaming]);

  // ---- Crystallize World (Epic Summary) ----

  const crystallizeWorld = useCallback(async () => {
    setEpicModalOpen(true);
    setEpicReady(false);
    setEpicTitle('虚空凝结中...');
    setEpicText('时空记录者正在回溯你的旅程，提炼这个独一无二的宇宙。<br><br><i>(需要处理全局因果记录，请等待...)</i>');

    const service = serviceRef.current;
    const audio = getAudioService();
    audio.setMood('epic');
    setLoading(true);

    try {
      const epicContent = await service.crystallizeWorld();
      const titleMatch = epicContent.match(/# (.*)/);

      const title = titleMatch ? titleMatch[1]!.trim() : '未名者的旅途';
      setEpicTitle(`《${title}》`);
      setEpicText(
        epicContent
          .replace(/# .*/, '')
          .trim()
          .replace(/\n/g, '<br>'),
      );

      // Generate world legacy for sharing
      const svc = serviceRef.current;
      const legacy = LegacyExporter.createLegacy({
        world: svc.world,
        history: svc.history,
        chapters: svc.novel.chapters,
        map: svc.map.map,
        npcs: svc.npcs.allNPCs,
      });
      setWorldLegacy(legacy);

      setEpicReady(true);
    } catch (e) {
      setEpicTitle('史诗崩坏');
      setEpicText((e as Error).message);
      setEpicReady(true);
    } finally {
      setLoading(false);
    }
  }, [setEpicModalOpen, setLoading]);

  // ---- Export / Save ----

  const downloadSave = useCallback(() => {
    const service = serviceRef.current;
    const data = service.getSaveData();
    const save = SaveManager.createSave(data.world, data.history, data.providerSettings, {
      streamHTML: streamRef.current?.innerHTML,
    });
    SaveManager.download(save, `InfiniteStream_${Date.now()}.json`);
  }, []);

  const exportWorldBook = useCallback(() => {
    const service = serviceRef.current;
    const world = service.world;

    // Simple HTML book export
    const bookHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>《${epicTitle || '未名者的旅途'}》 — 世界之书</title>
<style>
body { background: #f5f0e8; color: #2c1810; font-family: serif; max-width: 780px; margin: 0 auto; padding: 40px 20px; }
h1 { text-align: center; font-size: 42px; }
</style>
</head>
<body>
<h1>《${epicTitle || '未名者的旅途'}》</h1>
<div>${epicText}</div>
<p style="text-align:center;color:#999;">由「玩出你的一本书！」引擎生成</p>
</body>
</html>`;

    const blob = new Blob([bookHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${epicTitle || 'WorldBook'}_世界之书.html`;
    a.click();
    URL.revokeObjectURL(url);
  }, [epicTitle, epicText]);

  // ---- Generate Scene Image ----

  const generateSceneImage = useCallback(async () => {
    const service = serviceRef.current;
    // Get last AI content from stream nodes
    const lastAINode = [...streamNodes].reverse().find((n) => n.type === 'ai');
    const sourceText = lastAINode?.content || '';

    setLoading(true);
    try {
      const imgUrl = await service.generateSceneImage(sourceText);
      setStreamNodes((prev) => [
        ...prev,
        {
          type: 'ai',
          content: `<img src="${imgUrl}" alt="场景图像" class="scene-image my-4 ml-5 rounded max-w-full border border-[#333] animate-fade-in" onerror="this.outerHTML='<span style=color:#ff4444;font-size:0.8em;>[图像生成失败]</span>'" />`,
          raw: true,
        },
      ]);
    } catch (e) {
      setStreamNodes((prev) => [
        ...prev,
        { type: 'error', content: `[图像生成失败] ${(e as Error).message}` },
      ]);
    } finally {
      setLoading(false);
    }
  }, [streamNodes, setLoading]);

  // ---- Override Settings ----

  const handleOverride = useCallback(() => {
    alert('覆写功能已生效');
  }, []);

  // ---- Reverse Flow Handlers ----

  const handleToggleReverseFlow = useCallback(() => {
    const service = serviceRef.current;
    const enabled = service.toggleReverseFlow();
    setReverseFlowEnabled(enabled);
  }, []);

  const handleSwitchBranch = useCallback((branchId: string) => {
    try {
      const service = serviceRef.current;
      service.switchBranch(branchId);
      setActiveBranchId(branchId);
      setBranches(service.butterfly.allBranches);
      setStreamNodes([{ type: 'system', content: `已切换到世界线：${service.butterfly.activeBranch?.label || '未知'}` }]);
    } catch (e) {
      console.error('Switch branch failed:', e);
      setStreamNodes([{ type: 'error', content: `切换失败：${(e as Error).message}` }]);
    }
  }, []);

  const handleRewind = useCallback((branchId: string, turn: number) => {
    try {
      const service = serviceRef.current;
      const branch = service.butterfly.allBranches.find(b => b.branchId === branchId);
      if (!branch || !branch.worldState || Object.keys(branch.worldState).length <= 1) {
        setStreamNodes([{ type: 'error', content: '该世界线状态不完整，无法回溯。请先创建一个新分支。' }]);
        return;
      }
      service.rewindToBranch(branchId);
      setActiveBranchId(branchId);
      setBranches(service.butterfly.allBranches);
      setStreamNodes([{ type: 'system', content: `⏪ 已回溯到分歧点 (回合 #${turn})。输入新行动探索不同可能性...` }]);
    } catch (e) {
      console.error('Rewind failed:', e);
      setStreamNodes([{ type: 'error', content: `回溯失败：${(e as Error).message}` }]);
    }
  }, []);

  // Show loading/error page if not yet fully initialized
  if ((!gameActive || initError) && !isStreaming && streamNodes.length === 0) {
    return (
      <div className="flex justify-center items-center h-full bg-black">
        <LoadingOverlay show={loading} />
        <div className="text-center max-w-lg px-8">
          {initError ? (
            /* Error state */
            <div className="space-y-6">
              <div className="text-4xl">⚠️</div>
              <h2 className="text-xl text-[#ff4444] font-serif">世界唤醒失败</h2>
              <p className="text-[#ccc] leading-relaxed text-sm bg-[rgba(255,68,68,0.1)] border border-[rgba(255,68,68,0.3)] rounded-lg p-4">
                {initError}
              </p>
              <div className="text-xs text-[#666] space-y-2">
                <p>常见原因：</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>API Key 无效或已过期</li>
                  <li>网络连接问题或 CORS 跨域拦截</li>
                  <li>API 提供商服务不可用</li>
                </ul>
              </div>
              <button
                onClick={() => navigate('/')}
                className="px-6 py-3 border border-[var(--color-theme)] text-[var(--color-theme)] rounded font-bold hover:bg-[var(--color-theme)] hover:text-black transition-all"
              >
                ← 返回首页重试
              </button>
            </div>
          ) : (
            /* Loading state */
            <div className="space-y-4">
              <div className="w-10 h-10 border-[3px] border-[#333] border-t-[var(--color-theme)] rounded-full animate-[spin_0.8s_linear_infinite] mx-auto" />
              <p className="text-[var(--color-text-muted)] font-serif text-lg">正在初始化世界...</p>
              {initPhase && (
                <p className="text-[#666] text-xs animate-pulse">{initPhase}</p>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex gap-5 max-w-[1600px] mx-auto p-5" style={{ minHeight: 0 }}>
      <LoadingOverlay show={loading} />

      {/* Sidebar Overlay (mobile) */}
      <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />

      {/* Mobile Toggle */}
      <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
        ☰ 世界
      </button>

      {/* Sidebar */}
      <div
        className={`sidebar ${
          sidebarOpen ? 'open' : ''
        } w-80 bg-[var(--color-panel)] border border-[#1a1a1a] rounded-lg p-5 flex flex-col overflow-y-auto gap-2`}
        style={{ flexShrink: 0, minHeight: 0 }}
      >
        {/* Audio indicator */}
        <div className="flex items-center gap-2 mb-4 text-xs text-[var(--color-theme)]">
          <div className="flex gap-0.5 h-3 items-end">
            <div className="w-0.5 bg-[var(--color-theme)] animate-[eq_1s_ease-in-out_infinite_alternate]" style={{ height: '2px' }} />
            <div className="w-0.5 bg-[var(--color-theme)] animate-[eq_1s_ease-in-out_infinite_alternate] [animation-delay:0.2s]" style={{ height: '4px' }} />
            <div className="w-0.5 bg-[var(--color-theme)] animate-[eq_1s_ease-in-out_infinite_alternate] [animation-delay:0.4s]" style={{ height: '6px' }} />
          </div>
          <span>BGM: {world.mood?.toUpperCase() || 'NEUTRAL'}</span>
        </div>

        <StatePanel stats={world.player.stats} traits={world.player.traits} inventory={world.player.inventory} />

        {/* World Details */}
        <details className="world-section">
          <summary className="cursor-pointer text-[var(--color-text-muted)] text-xs tracking-wider py-1 hover:text-[var(--color-theme)]">
            世界法则
          </summary>
          <div className="text-xs text-[#999] leading-relaxed pl-3 py-1">{world.rules.description || '未设定'}</div>
        </details>
        <details className="world-section">
          <summary className="cursor-pointer text-[var(--color-text-muted)] text-xs tracking-wider py-1 hover:text-[var(--color-theme)]">
            身份 & 执念
          </summary>
          <div className="text-xs text-[#999] leading-relaxed pl-3 py-1">
            <b>身份：</b>{world.player.identity || '未设定'}<br />
            <b>执念：</b>{world.player.goal || '未设定'}
          </div>
        </details>
        <details className="world-section">
          <summary className="cursor-pointer text-[var(--color-text-muted)] text-xs tracking-wider py-1 hover:text-[var(--color-theme)]">
            叙事风格
          </summary>
          <div className="text-xs text-[#999] leading-relaxed pl-3 py-1">{world.rules.narrativeStyle || '未设定'}</div>
        </details>

        <TimelinePanel timeline={world.timeline} locations={world.locations} />

        {/* NPC Panel */}
        <NPCPanel
          npcs={serviceRef.current.npcs.allNPCs}
          playerLocation={world.locations[world.locations.length - 1]?.name || '初始地点'}
        />

        {/* Reverse Flow Panel */}
        <ReverseFlowPanel
          branches={branches}
          activeBranchId={activeBranchId}
          onSwitchBranch={handleSwitchBranch}
          onCreateBranch={(label) => {
            const service = serviceRef.current;
            service.createReverseFlowBranch(label);
            setBranches(service.butterfly.allBranches);
          }}
          onRewind={handleRewind}
          enabled={reverseFlowEnabled}
          onToggle={handleToggleReverseFlow}
        />

        {/* Action Buttons */}
        <div className="border-t border-[#1a1a1a] my-2" />

        <Button variant="ghost" onClick={generateSceneImage} className="!w-full">
          🎨 生成当前场景图像
        </Button>
        <Button variant="epic" onClick={crystallizeWorld} className="!w-full">
          凝聚世界之书 (结算/存档)
        </Button>
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex flex-col relative min-w-0" style={{ minHeight: 0 }}>
        {/* View Tabs */}
        <div className="flex gap-1 mb-3 bg-[rgba(0,0,0,0.3)] rounded-lg p-1 self-start">
          {([
            ['game', '🎮 游戏'],
            ['novel', '📖 小说'],
            ['map', '🗺️ 地图'],
            ['causal', '🔗 因果'],
          ] as [ActiveView, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveView(key)}
              className={`px-4 py-1.5 rounded text-xs font-bold tracking-wider transition-all ${
                activeView === key
                  ? 'bg-[var(--color-theme)] text-black'
                  : 'text-[#666] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Eye Animation (game view only) */}
        {activeView === 'game' && <EyeAnimation play={true} />}

        {/* ---- Game View ---- */}
        {activeView === 'game' && (
          <>
            <div
              ref={streamRef}
              className="flex-1 overflow-y-auto px-10 pb-5 leading-8 text-[1.15em] scroll-smooth font-serif text-[#d1d1d1]"
            >
              {streamNodes.map((node, i) => (
                <StoryNode key={i} type={node.type} content={node.content} raw={node.raw} />
              ))}

              {isStreaming && (
                <div className="mb-8 animate-slide-up pl-5 border-l-2 border-[rgba(0,240,255,0.1)]">
                  <div
                    className="leading-8 text-[1.15em] text-[#d1d1d1]"
                    dangerouslySetInnerHTML={{
                      __html: streamingNodeContent
                        .replace(/\[STATE\]\s*\{[\s\S]*?\}/g, '')
                        .replace(/\[MOOD:[^\]]+\]/gi, '')
                        .replace(/\n/g, '<br>'),
                    }}
                  />
                </div>
              )}
            </div>

            <InputBar
              onAction={handleAction}
              disabled={isStreaming}
              placeholder={
                isStreaming ? '世界正在衍化...' : '世界在等你行动，输入决定并按 Enter...'
              }
            />
          </>
        )}

        {/* ---- Novel View ---- */}
        {activeView === 'novel' && (
          <NovelReader
            chapters={novel.chapters}
            currentDraft={novel.currentDraft}
            title={novel.title}
            totalWordCount={novel.totalWordCount}
          />
        )}

        {/* ---- Causal View ---- */}
        {activeView === 'causal' && (
          <CausalGraph nodes={causal.nodes} edges={causal.edges} />
        )}

        {/* ---- Map View ---- */}
        {activeView === 'map' && mapStore.map && (
          <WorldMap map={mapStore.map} />
        )}
        {activeView === 'map' && !mapStore.map && (
          <div className="flex-1 flex justify-center items-center text-[var(--color-text-muted)] font-serif">
            <div className="text-center">
              <p className="text-2xl mb-4">🗺️</p>
              <p>世界地图尚未生成</p>
            </div>
          </div>
        )}
      </div>

      {/* Epic Modal */}
      <Modal open={epicModalOpen} onClose={() => setEpicModalOpen(false)}>
        <h2 className="text-[32px] text-[var(--color-theme-gold)] mb-8 tracking-[5px]">{epicTitle}</h2>
        <div
          className="text-[1.1em] leading-8 text-[#ccc] text-justify whitespace-pre-line mb-10 flex-1 overflow-y-auto pr-2"
          dangerouslySetInnerHTML={{ __html: epicText }}
        />
        {epicReady && (
          <div className="flex gap-5 justify-center border-t border-[#333] pt-5">
            <Button variant="epic" onClick={exportWorldBook}>
              📖 导出世界之书
            </Button>
            <Button variant="epic" onClick={downloadSave}>
              刻印世界之核 (下载存档)
            </Button>
          </div>
        )}
        {/* Legacy Share Panel */}
        {epicReady && worldLegacy && (
          <div className="border-t border-[#333] mt-5 pt-5">
            <LegacySharePanel legacy={worldLegacy} />
          </div>
        )}
      </Modal>

      {/* Help button */}
      <HelpButton />

      {/* Error display */}
      {error && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-red-900/80 text-white px-6 py-3 rounded-lg z-[10001] text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-4 text-white/60 hover:text-white">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
