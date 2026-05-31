import type { CharacterStats } from '@poyb/shared';

interface StatePanelProps {
  stats: CharacterStats;
  traits: string[];
  inventory: { name: string }[];
}

export function StatePanel({ stats, traits, inventory }: StatePanelProps) {
  const statConfigs = [
    { key: 'hp', label: 'HP', color: '#44cc88' },
    { key: 'sanity', label: '理智', color: '#8866dd' },
    { key: 'energy', label: '能量', color: '#dd8844' },
  ] as const;

  return (
    <div>
      {/* Stats */}
      <div className="sidebar-title">生命体征</div>
      {statConfigs.map(({ key, label, color }) => (
        <div key={key} className="flex items-center gap-2 text-xs my-1">
          <span className="w-10 text-[var(--color-text-muted)] flex-shrink-0">{label}</span>
          <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded overflow-hidden">
            <div
              className="h-full rounded transition-[width] duration-800"
              style={{ width: `${stats[key]}%`, backgroundColor: color }}
            />
          </div>
          <span className="w-8 text-right text-xs">{stats[key]}</span>
        </div>
      ))}

      {/* Traits */}
      <div className="sidebar-title mt-4">特质 & 物品</div>
      <div className="text-sm min-h-[20px] mb-2">
        {traits.length > 0 ? (
          traits.map((t, i) => (
            <span
              key={i}
              className="inline-block bg-[rgba(0,240,255,0.1)] border border-[rgba(0,240,255,0.25)] text-[var(--color-theme)] text-[0.7em] px-2 py-0.5 rounded-[10px] m-0.5"
            >
              {t}
            </span>
          ))
        ) : (
          <span className="text-[#555] text-xs">尚未获得</span>
        )}
      </div>
      <div className="text-sm">
        {inventory.length > 0 ? (
          inventory.map((item, i) => (
            <span
              key={i}
              className="inline-block bg-[rgba(255,255,255,0.05)] border border-[#333] text-[#aaa] text-[0.7em] px-2 py-0.5 rounded-[10px] m-0.5"
            >
              {item.name}
            </span>
          ))
        ) : null}
      </div>
    </div>
  );
}
