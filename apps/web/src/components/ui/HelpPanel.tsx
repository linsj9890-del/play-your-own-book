// ==========================================
// @poyb/web — HelpPanel
// In-game help overlay with tips
// ==========================================

import { useState } from 'react';

export function HelpButton() {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-5 z-[9000] w-9 h-9 rounded-full border border-[#555] text-[#888] bg-[rgba(0,0,0,0.8)] hover:border-[var(--color-theme)] hover:text-[var(--color-theme)] transition-all text-sm font-bold"
        title="帮助"
      >
        ?
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[10001] flex justify-center items-center bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)}>
      <div className="bg-[#0a0a0a] border border-[var(--color-theme)] max-w-[650px] w-[92%] max-h-[85vh] overflow-y-auto rounded-lg p-8 font-sans text-sm" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-[var(--color-theme)] text-lg font-serif tracking-wider">📖 玩出你的一本书！— 帮助</h2>
          <button onClick={() => setOpen(false)} className="text-[#888] hover:text-white text-lg">✕</button>
        </div>

        <div className="space-y-5 text-[#ccc] leading-relaxed">
          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">🎮 游戏视图</h3>
            <p>输入行动描述，AI 将基于世界法则推演后果。<strong>你是主角也是作者</strong>——可以角色扮演，也可以用「作者模式」干预世界。</p>
            <p className="text-[#888] text-xs mt-1">💡 提示：用 /设定、/旁白、/章节 等指令切换作者视角</p>
          </section>

          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">📖 小说视图</h3>
            <p>每回合自动将游戏叙事转换为第三人称文学段落。主角名取自你设定的「身份」。章节在 ~10 回合后自动断开并生成标题。</p>
          </section>

          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">🗺️ 地图视图</h3>
            <p>探索新地点时自动标记在地图上。战争迷雾会随着探索逐渐消散。地图从第 1 回合就有价值——初始区域 + NPC 位置都会显示。</p>
          </section>

          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">🔗 因果图谱</h3>
            <p>每个回合自动创建一个节点，回合之间串联成因果链。状态变化（HP 增减、获得特质、发现地点）会产生子节点。</p>
          </section>

          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">🔄 逆流模式</h3>
            <p>开启后可以回到过去决策点，创建平行世界线。<strong>需要先创建分支</strong>（点「+ 从当前时刻分支」），然后才能回溯。</p>
          </section>

          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">⚙️ 三大引擎独立配置</h3>
            <ul className="list-disc list-inside text-xs text-[#999] space-y-1">
              <li><strong>文本 AI</strong>：推荐 DeepSeek V3（性价比最高）或智谱 GLM-4 Flash（免费）</li>
              <li><strong>图像引擎</strong>：Pollinations 免费无需 Key；通义万相/ CogView 需 Key</li>
              <li><strong>语音 TTS</strong>：浏览器内置免费；Edge TTS 免费中文神经语音</li>
            </ul>
          </section>

          <section>
            <h3 className="text-[var(--color-theme-gold)] font-bold mb-2">⌨️ 快捷键</h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-[#999]">
              <span>Enter</span><span>发送行动</span>
              <span>🎤 按钮</span><span>语音输入 (需麦克风)</span>
              <span>侧栏 🔊</span><span>朗读 AI 回复</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
