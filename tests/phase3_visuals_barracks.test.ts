import { describe, expect, it } from 'vitest';
import { GameState } from '../src/engine/GameState';
import {
  BIOMES,
  CORKBOARD,
  NIGHTS,
  VEHICLE_TYPES,
  buildDailyShift,
  generateNightEncounters,
  getBiomeConfig,
  getNightConfig
} from '../src/engine/NightGenerator';
import { SaveManager } from '../src/engine/SaveManager';
import { GameStorage } from '../src/engine/Storage';
import type {
  CarEncounter,
  NpcExpression,
  VehicleType,
  WeatherBiome
} from '../src/engine/types';
import { renderBarracksMarkup } from '../src/ui/BarracksView';
import { renderCorkboardMarkup } from '../src/ui/CorkboardModal';
import { renderMainMenuMarkup } from '../src/ui/MainMenuView';
import { NPC_LIST, renderNpcPortraitSvg } from '../src/ui/NpcPortraitRenderer';
import { renderCheckpointScene } from '../src/ui/SceneRenderer';
import { renderXRayScene } from '../src/ui/XRayRenderer';

class MemoryStore {
  private readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function createTestState(): GameState {
  const store = new MemoryStore();
  return new GameState({
    storage: new GameStorage(store),
    saveManager: new SaveManager(store)
  });
}

describe('Phase 3: Classic Main Menu, 6 Biomes, 8 Vehicles, 6 NPCs & Barracks', () => {
  it('renders clean classic Main Menu with title and exact 4 stacked buttons', () => {
    const state = createTestState();
    const html = renderMainMenuMarkup(state.getSnapshot());
    expect(html).toContain('НОЧНАЯ СМЕНА');
    expect(html).toContain('КПП-9');
    expect(html).toContain('НОВАЯ ИГРА');
    expect(html).toContain('ЗАГРУЗИТЬ ИГРУ');
    expect(html).toContain('НАСТРОЙКИ');
    expect(html).toContain('ВЫЙТИ');
    const btnMatches = html.match(/class="title-btn/g) ?? [];
    expect(btnMatches).toHaveLength(4);
  });

  it('defines all 6 weather biomes and maps story nights + fuse blackout properly', () => {
    const expected: WeatherBiome[] = ['rain', 'fog', 'storm', 'snow', 'ash', 'blackout'];
    expect(BIOMES.map((b) => b.id)).toEqual(expected);
    for (const id of expected) {
      const cfg = getBiomeConfig(id);
      expect(cfg.id).toBe(id);
      expect(cfg.label.length).toBeGreaterThan(2);
      expect(cfg.osdTag.length).toBeGreaterThan(2);
    }

    const nightBiomes = NIGHTS.map((n) => n.weatherBiome);
    expect(nightBiomes).toHaveLength(14);
    expect(nightBiomes.slice(0, 5)).toEqual(['rain', 'fog', 'storm', 'snow', 'ash']);
    for (const biome of nightBiomes) {
      expect(expected).toContain(biome);
    }

    const dailyA = buildDailyShift('2026-12-25');
    expect(expected).toContain(dailyA.nightConfig.weatherBiome);

    const state = createTestState();
    state.startNight(4, 4444);
    expect(state.getSnapshot().weatherBiome).toBe('snow');
  });

  it('renders all 8 vehicle types across CAM-1, CAM-4, and X-Ray', () => {
    const expectedTypes: VehicleType[] = [
      'sedan',
      'suv',
      'van',
      'pickup',
      'ambulance',
      'truck',
      'volga',
      'utility'
    ];
    expect(VEHICLE_TYPES.map((v) => v.type)).toEqual(expectedTypes);

    const baseCar = generateNightEncounters(getNightConfig(5), 5555)[0];

    for (const spec of VEHICLE_TYPES) {
      const car: CarEncounter = {
        ...baseCar,
        vehicle: {
          ...baseCar.vehicle,
          type: spec.type,
          typeLabel: spec.label
        }
      };

      const cam1Html = renderCheckpointScene({
        car,
        upcomingCars: [car],
        camera: 'cam1',
        mode: 'story',
        shiftPhase: 'inspecting',
        remainingQueueCount: 2,
        spotlightOn: true,
        fuseTripped: false,
        feedback: null,
        highlightZone: null,
        forestClose: false,
        criticalTension: false,
        hallucination: null,
        weatherBiome: 'snow'
      });
      expect(cam1Html).toContain('<svg');
      expect(cam1Html).toContain('scene-svg');

      const cam4Html = renderCheckpointScene({
        car,
        upcomingCars: [car],
        camera: 'cam4',
        mode: 'story',
        shiftPhase: 'inspecting',
        remainingQueueCount: 2,
        spotlightOn: false,
        fuseTripped: false,
        feedback: null,
        highlightZone: null,
        forestClose: false,
        criticalTension: false,
        hallucination: null,
        weatherBiome: 'ash'
      });
      expect(cam4Html).toContain('scene-svg');

      const xrayHtml = renderXRayScene(car, 'ready', 20);
      expect(xrayHtml).toContain('xray-svg');
    }
  });

  it('renders all 6 recurring NPC portraits across calm, nervous, and distorted expressions', () => {
    expect(NPC_LIST).toHaveLength(6);
    const expressions: NpcExpression[] = ['calm', 'nervous', 'distorted'];
    for (const npc of NPC_LIST) {
      for (const expr of expressions) {
        const svg = renderNpcPortraitSvg(npc.id, expr, { blinkless: expr === 'distorted' });
        expect(svg).toContain('<svg');
        expect(svg).toContain('viewBox="0 0 48 48"');
      }
    }
  });

  it('supports full morning Barracks hub, Corkboard clues/tapes, and Mother treatment fund', () => {
    const state = createTestState();
    state.startNight(1, 1001);

    // Complete Night 1 cleanly
    while (state.getSnapshot().screen === 'playing') {
      const car = state.getSnapshot().currentCar!;
      const shouldAllow = !car.anomalyId;
      state.submitDecision(shouldAllow ? 'allow' : 'deny');
      state.advanceAfterFeedback();
    }

    expect(state.getSnapshot().screen).toBe('night_complete');
    expect(state.getSnapshot().worldFlags.discoveredClues).toContain('clue_volkov_note');
    expect(state.getSnapshot().worldFlags.collectedTapes).toContain('tape_01');

    // Enter morning Barracks
    expect(state.enterBarracks()).toBe(true);
    const barracksSnap = state.getSnapshot();
    expect(barracksSnap.screen).toBe('barracks');

    const barracksHtml = renderBarracksMarkup(barracksSnap);
    expect(barracksHtml).toContain('Казарма поста КПП-9');
    expect(barracksHtml).toContain('Перевод на лечение матери');
    expect(barracksHtml).toContain('Пробковая доска и кассетник');

    // Pay 100 credits into Mother's fund
    const beforeCredits = barracksSnap.save.credits;
    expect(beforeCredits).toBeGreaterThanOrEqual(100);
    expect(state.payMotherFund(100)).toBe(true);
    const afterPay = state.getSnapshot();
    expect(afterPay.save.credits).toBe(beforeCredits - 100);
    expect(afterPay.worldFlags.motherFundPaid).toBe(100);
    expect(afterPay.worldFlags.humanity).toBeGreaterThan(barracksSnap.worldFlags.humanity);

    // Open Corkboard & verify all 3 tabs render cleanly
    state.setCorkboardOpen(true);
    expect(state.getSnapshot().corkboardOpen).toBe(true);

    for (const tab of ['board', 'tapes', 'roster'] as const) {
      const corkHtml = renderCorkboardMarkup({
        completedNight: 1,
        worldFlags: state.getSnapshot().worldFlags,
        activeTab: tab,
        selectedClueId: CORKBOARD.clues[0].id,
        activeTapeId: CORKBOARD.tapes[0].id
      });
      expect(corkHtml).toContain('Пробковая доска и кассетник');
    }

    // Almanac allowed in barracks
    state.setDossierOpen(true);
    expect(state.getSnapshot().dossierOpen).toBe(true);
    expect(state.getSnapshot().corkboardOpen).toBe(false);
  });
});
