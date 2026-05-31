// ==========================================
// @poyb/web — ReverseFlowPanel
// UI for rewinding decisions and exploring alternate world lines
// ==========================================

import { useState } from 'react';
import type { WorldBranch } from '@poyb/engine';

interface ReverseFlowPanelProps {
  branches: WorldBranch[];
  activeBranchId: string;
  onSwitchBranch: (branchId: string) => void;
  onCreateBranch: (label: string, fromBranchId: string) => void;
  onRewind: (branchId: string, turn: number) => void;
  enabled: boolean;
  onToggle: () => void;
}

export function ReverseFlowPanel({
  branches,
  activeBranchId,
  onSwitchBranch,
  onRewind,
  enabled,
  onToggle,
}: ReverseFlowPanelProps) {
  const [newBranchLabel, setNewBranchLabel] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div>
      <div className="sidebar-title mt-3 flex justify-between items-center">
        <span>逆流 · 世界线</span>
        <button
          onClick={onToggle}
          className={`text-[0.65em] px-2 py-0.5 rounded transition-colors ${
            enabled
              ? 'bg-[rgba(212,175,55,0.15)] text-[var(--color-theme-gold)] border border-[rgba(212,175,55,0.3)]'
              : 'bg-transparent text-[#555] border border-[#333]'
          }`}
        >
          {enabled ? 'ON' : 'OFF'}
        </button>
      </div>

      {!enabled && (
        <p className="text-[0.65em] text-[#555] mt-2">
          开启后可在任意决策点回溯时间，创造平行世界线。
          <br />
          ⚠️ 此模式下世界将产生更多可能性。
        </p>
      )}

      {enabled && (
        <div className="space-y-1 mt-2">
          {/* Branch list */}
          {branches.map((branch) => (
            <div
              key={branch.branchId}
              className={`p-2 rounded text-[0.7em] cursor-pointer transition-colors border ${
                branch.branchId === activeBranchId
                  ? 'bg-[rgba(0,240,255,0.08)] border-[rgba(0,240,255,0.3)]'
                  : 'border-transparent hover:bg-[rgba(255,255,255,0.03)]'
              }`}
            >
              <div className="flex justify-between items-center">
                <span
                  className={`font-bold ${
                    branch.branchId === activeBranchId
                      ? 'text-[var(--color-theme)]'
                      : 'text-[#ccc]'
                  }`}
                  onClick={() => onSwitchBranch(branch.branchId)}
                >
                  {branch.branchId === activeBranchId ? '● ' : '○ '}
                  {branch.label}
                </span>
                <button
                  onClick={() => onRewind(branch.branchId, branch.divergenceTurn)}
                  className="text-[0.65em] px-2 py-0.5 rounded border border-[#555] text-[#888] hover:text-[var(--color-theme)] hover:border-[var(--color-theme)] transition-colors"
                  title="回溯到这条世界线的分歧点"
                >
                  ↩ 回溯
                </button>
              </div>
              <div className="text-[#555] mt-0.5">
                分歧于回合 #{branch.divergenceTurn} · {branch.events.length} 事件
              </div>
            </div>
          ))}

          {/* Create new branch */}
          {showCreate ? (
            <div className="flex gap-1 mt-2">
              <input
                type="text"
                value={newBranchLabel}
                onChange={(e) => setNewBranchLabel(e.target.value)}
                placeholder="新世界线名称..."
                className="flex-1 bg-black/60 border border-[#333] text-white text-xs px-2 py-1 rounded outline-none focus:border-[var(--color-theme)]"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onSwitchBranch(activeBranchId); // stays on current
                    setShowCreate(false);
                    setNewBranchLabel('');
                  }
                }}
              />
              <button
                onClick={() => { setShowCreate(false); setNewBranchLabel(''); }}
                className="text-xs text-[#888] hover:text-white"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowCreate(true)}
              className="w-full text-[0.65em] text-[#888] hover:text-[var(--color-theme)] py-1 border border-dashed border-[#333] rounded transition-colors"
            >
              + 从当前时刻分支
            </button>
          )}
        </div>
      )}
    </div>
  );
}
