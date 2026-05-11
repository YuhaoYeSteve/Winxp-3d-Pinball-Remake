import type { GameZoneKind } from "@/game/types/core";

export interface ZoneActor {
  id: string;
  kind: GameZoneKind;
}

export function createZoneActor(id: string, kind: GameZoneKind): ZoneActor {
  return { id, kind };
}
