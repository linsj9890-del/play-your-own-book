// ==========================================
// @poyb/engine — StateManager
// Immutable state updates with event sourcing
// ==========================================

import type { GameWorld, StateChange, CharacterStats, Location } from '@poyb/shared';
import { generateId, MAX_TIMELINE_ITEMS } from '@poyb/shared';

export interface StateEvent {
  id: string;
  turn: number;
  timestamp: number;
  change: StateChange;
  snapshot: GameWorld; // State snapshot BEFORE this event was applied
}

export class StateManager {
  private events: StateEvent[] = [];

  /**
   * Apply a StateChange to the world, producing a new immutable state.
   * Also records the event for undo/rewind capability.
   */
  applyChange(world: GameWorld, change: StateChange): GameWorld {
    const snapshot = structuredClone(world);
    const event: StateEvent = {
      id: generateId('evt'),
      turn: world.turn,
      timestamp: Date.now(),
      change: structuredClone(change),
      snapshot,
    };
    this.events.push(event);

    const next = structuredClone(world);

    // Apply stats changes (delta)
    if (change.stats) {
      const stats = next.player.stats;
      const keys: (keyof CharacterStats)[] = ['hp', 'sanity', 'energy'];
      for (const key of keys) {
        const delta = change.stats[key];
        if (delta !== undefined) {
          stats[key] = Math.max(0, Math.min(100, stats[key] + delta));
        }
      }
      // Custom stats
      if (change.stats.custom) {
        stats.custom = { ...stats.custom };
        for (const [k, v] of Object.entries(change.stats.custom)) {
          stats.custom[k] = (stats.custom[k] ?? 0) + (v ?? 0);
        }
      }
    }

    // Apply traits (add new ones, skip duplicates)
    if (change.traits) {
      for (const t of change.traits) {
        const clean = t.replace(/^add:/i, '');
        if (!next.player.traits.includes(clean)) {
          next.player.traits = [...next.player.traits, clean];
        }
      }
    }

    // Apply inventory
    if (change.inventory) {
      for (const item of change.inventory) {
        const clean = item.replace(/^add:/i, '');
        if (!next.player.inventory.find(i => i.name === clean)) {
          next.player.inventory = [
            ...next.player.inventory,
            { id: generateId('item'), name: clean, description: '', quantity: 1, properties: {} },
          ];
        }
      }
    }

    // Apply flags
    if (change.flags) {
      next.flags = { ...next.flags, ...change.flags };
    }

    // Apply locations
    if (change.locations) {
      for (const loc of change.locations) {
        if (!next.locations.find(l => l.name === loc.name)) {
          const newLoc: Location = {
            id: generateId('loc'),
            name: loc.name,
            description: loc.desc,
            connectedTo: [],
            discoveredAt: next.turn,
            tags: [],
          };
          next.locations = [...next.locations, newLoc];
        }
      }
    }

    // Apply timeline
    if (change.timeline?.event) {
      next.timeline = [
        ...next.timeline,
        { turn: next.turn, timestamp: Date.now(), event: change.timeline.event, category: 'world_event' },
      ];
      if (next.timeline.length > MAX_TIMELINE_ITEMS) {
        next.timeline = next.timeline.slice(-MAX_TIMELINE_ITEMS);
      }
    }

    // Apply mood
    if (change.mood) {
      next.mood = change.mood;
    }

    next.metadata.updatedAt = Date.now();
    return next;
  }

  /**
   * Get the state snapshot at a specific event, enabling reverse flow.
   */
  getSnapshotAtEvent(eventId: string): GameWorld | null {
    const evt = this.events.find(e => e.id === eventId);
    return evt ? structuredClone(evt.snapshot) : null;
  }

  /**
   * Get all events after a specific event (for timeline comparison).
   */
  getEventsSince(eventId: string): StateEvent[] {
    const idx = this.events.findIndex(e => e.id === eventId);
    return idx >= 0 ? this.events.slice(idx + 1) : [];
  }

  /** Get all recorded events */
  getEvents(): StateEvent[] {
    return [...this.events];
  }

  /** Clear event history (for new game) */
  reset(): void {
    this.events = [];
  }
}
