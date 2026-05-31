import type { TimelineEntry, Location } from '@poyb/shared';

interface TimelinePanelProps {
  timeline: TimelineEntry[];
  locations: Location[];
}

export function TimelinePanel({ timeline, locations }: TimelinePanelProps) {
  const recentEntries = timeline.slice(-15);

  return (
    <>
      {/* Locations */}
      <div className="sidebar-title mt-3">已探索地点</div>
      {locations.length > 0 ? (
        <div className="text-xs text-[#999] leading-relaxed pl-2">
          {locations.map((l) => (
            <div key={l.id} className="my-1">
              <span className="text-white">📍 {l.name}</span>
              <br />
              <span className="text-[#777]">{l.description}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-[#555] pl-2">尚未记录</div>
      )}

      {/* Timeline */}
      <div className="sidebar-title mt-3">旅程时间线</div>
      {recentEntries.length > 0 ? (
        <div className="text-xs text-[#777]">
          {recentEntries.map((t, i) => (
            <div key={i} className="py-1 border-b border-[#111] flex gap-1.5">
              <span className="text-[var(--color-theme)] opacity-60 flex-shrink-0">#{t.turn}</span>
              <span>{t.event}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs text-[#555]">等待故事开始...</div>
      )}
    </>
  );
}
