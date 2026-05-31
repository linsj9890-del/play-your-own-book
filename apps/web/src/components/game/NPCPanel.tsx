// ==========================================
// @poyb/web — NPCPanel
// Sidebar section showing NPCs in the current area
// ==========================================

import type { NPCAgent } from '@poyb/shared';

interface NPCPanelProps {
  npcs: NPCAgent[];
  playerLocation: string;
}

export function NPCPanel({ npcs, playerLocation }: NPCPanelProps) {
  const nearbyNPCs = npcs.filter((n) => n.currentLocation === playerLocation);

  return (
    <div>
      <div className="sidebar-title mt-3">附近角色 ({nearbyNPCs.length})</div>

      {nearbyNPCs.length === 0 ? (
        <div className="text-xs text-[#555] pl-2">周围没有其他人</div>
      ) : (
        <div className="space-y-2">
          {nearbyNPCs.map((npc) => (
            <details key={npc.id} className="world-section">
              <summary className="cursor-pointer text-xs text-[var(--color-text-muted)] tracking-wider py-1 hover:text-[var(--color-theme)] flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    npc.relationshipToPlayer > 30
                      ? 'bg-green-500'
                      : npc.relationshipToPlayer < -30
                        ? 'bg-red-500'
                        : 'bg-gray-500'
                  }`}
                />
                {npc.name}
                <span className="text-[0.65em] text-[#555]">({npc.role})</span>
              </summary>
              <div className="text-[0.7em] text-[#999] leading-relaxed pl-4 py-1 space-y-1">
                <div>
                  <span className="text-[#666]">当前：</span>
                  {npc.currentActivity}
                </div>
                <div>
                  <span className="text-[#666]">性格：</span>
                  {npc.personality.speechPattern}
                </div>
                <div>
                  <span className="text-[#666]">动机：</span>
                  {npc.personality.motivations.slice(0, 2).join('、')}
                </div>
                {npc.memory.playerInteractions.length > 0 && (
                  <div>
                    <span className="text-[#666]">最近互动：</span>
                    {npc.memory.playerInteractions.slice(-1)[0]?.summary || ''}
                  </div>
                )}
                <div className="flex gap-1 mt-1">
                  <span className="text-[0.65em] text-[#555]">
                    关系：{npc.relationshipToPlayer > 50 ? '友好' : npc.relationshipToPlayer < -50 ? '敌对' : '中立'} ({npc.relationshipToPlayer})
                  </span>
                </div>
              </div>
            </details>
          ))}
        </div>
      )}

      {/* All known NPCs summary */}
      {npcs.length > nearbyNPCs.length && (
        <details className="world-section mt-2">
          <summary className="cursor-pointer text-[0.65em] text-[#555] tracking-wider py-1 hover:text-[#888]">
            全部已知角色 ({npcs.length})
          </summary>
          <div className="text-[0.65em] text-[#777] pl-2 space-y-0.5">
            {npcs
              .filter((n) => n.currentLocation !== playerLocation)
              .map((npc) => (
                <div key={npc.id} className="flex justify-between">
                  <span>{npc.name}</span>
                  <span className="text-[#555]">
                    {npc.currentLocation} · {npc.currentActivity}
                  </span>
                </div>
              ))}
          </div>
        </details>
      )}
    </div>
  );
}
