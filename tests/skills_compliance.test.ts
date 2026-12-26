import { describe, expect, it } from 'vitest';
import achievementsJson from '../src/config/achievements.json';
import anomaliesJson from '../src/config/anomalies.json';
import balanceJson from '../src/config/balance.json';
import biomesJson from '../src/config/biomes.json';
import charactersJson from '../src/config/characters.json';
import corkboardJson from '../src/config/corkboard.json';
import dialogueJson from '../src/config/dialogue.json';
import directivesJson from '../src/config/directives.json';
import nightsJson from '../src/config/nights.json';
import storyJson from '../src/config/story.json';
import upgradesJson from '../src/config/upgrades.json';
import {
  buildInterrogationQuestions,
  evaluateInterrogationQuestion
} from '../src/engine/DialogueEngine';
import {
  BALANCE,
  DAILY_COMPLETION_BONUS,
  FIXABLE_HELP_BONUS,
  MAX_LIVES,
  REWARD_PER_CAR,
  XRAY_GRID_COST_BASE
} from '../src/engine/GameState';
import { DRIVER_PERSONAS, generateNightEncounters, getNightConfig } from '../src/engine/NightGenerator';
import type { CarEncounter } from '../src/engine/types';

function collectStrings(value: unknown, path = 'root'): Array<{ path: string; text: string }> {
  if (typeof value === 'string') {
    return [{ path, text: value }];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => collectStrings(item, `${path}[${index}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, val]) => collectStrings(val, `${path}.${key}`));
  }
  return [];
}

describe('Skills Compliance: zhivoy prose & anti-cliche checks', () => {
  it('contains zero AI cliche openers, empty endings, or exclamation chains in configs', () => {
    const configGroups: Array<[string, unknown]> = [
      ['achievements.json', achievementsJson],
      ['dialogue.json', dialogueJson],
      ['story.json', storyJson],
      ['anomalies.json', anomaliesJson],
      ['nights.json', nightsJson],
      ['upgrades.json', upgradesJson],
      ['directives.json', directivesJson],
      ['biomes.json', biomesJson],
      ['corkboard.json', corkboardJson],
      ['characters.json', charactersJson]
    ];

    const forbiddenProsePatterns: Array<{ label: string; regex: RegExp }> = [
      { label: 'в современном мире', regex: /в современном мире/i },
      { label: 'стоит отметить', regex: /стоит отметить/i },
      { label: 'важно помнить', regex: /важно помнить/i },
      { label: 'в заключение', regex: /в заключение/i },
      { label: 'подводя итог', regex: /подводя итог/i },
      { label: 'не теряй бдительность', regex: /не теряй бдительность/i },
      { label: 'добро пожаловать на кпп', regex: /добро пожаловать на кпп/i },
      { label: 'ситуация вышла из-под контроля', regex: /ситуация вышла из-под контроля/i },
      { label: 'outdated 15 anomalies count', regex: /\b15 аномал/i },
      { label: 'exclamation chain', regex: /!{2,}/ }
    ];

    for (const [name, data] of configGroups) {
      const strings = collectStrings(data, name);
      expect(strings.length).toBeGreaterThan(0);
      for (const { path, text } of strings) {
        for (const rule of forbiddenProsePatterns) {
          expect(text, `zhivoy violation (${rule.label}) at ${path}: "${text}"`).not.toMatch(
            rule.regex
          );
        }
      }
    }
  });

  it('gives distinct spoken voices to driver personas during clean interrogation', () => {
    const night1 = getNightConfig(1);
    const baseCar = generateNightEncounters(night1, 1001)[0];
    const routeReplies = new Set<string>();
    const cargoReplies = new Set<string>();

    for (const persona of DRIVER_PERSONAS) {
      const car: CarEncounter = {
        ...baseCar,
        anomalyId: null,
        fixableIssue: null,
        driver: { ...persona },
        pass: { ...baseCar.pass, driverRole: persona.roleLabel, waybillVerified: true }
      };
      const routeOut = evaluateInterrogationQuestion(car, 'route', 'Куда едете?');
      const cargoOut = evaluateInterrogationQuestion(car, 'cargo', 'Что везёте?');
      routeReplies.add(routeOut.exchange.answer);
      cargoReplies.add(cargoOut.exchange.answer);
    }

    expect(routeReplies.size).toBe(DRIVER_PERSONAS.length);
    expect(cargoReplies.size).toBe(DRIVER_PERSONAS.length);
  });
});

describe('Skills Compliance: mobile 844x390 line length limits', () => {
  it('keeps intercom lines, rules, anomaly hints, and interrogation prompts within UI length caps', () => {
    const intercomLines = collectStrings(dialogueJson, 'dialogue');
    for (const { path, text } of intercomLines) {
      expect(text.length, `Intercom line too long (${text.length} > 96) at ${path}`).toBeLessThanOrEqual(
        96
      );
    }

    for (const night of nightsJson) {
      for (const rule of night.rules) {
        expect(
          rule.length,
          `Night ${night.nightNumber} rule too long (${rule.length} > 96): "${rule}"`
        ).toBeLessThanOrEqual(96);
      }
    }

    for (const anomaly of anomaliesJson) {
      expect(
        anomaly.radioHint.length,
        `Anomaly ${anomaly.id} radioHint too long (${anomaly.radioHint.length} > 110)`
      ).toBeLessThanOrEqual(110);
      expect(
        anomaly.failReason.length,
        `Anomaly ${anomaly.id} failReason too long (${anomaly.failReason.length} > 120)`
      ).toBeLessThanOrEqual(120);
    }

    const night5 = getNightConfig(5);
    const sampleCars = generateNightEncounters(night5, 4242);
    for (const car of sampleCars) {
      const questions = buildInterrogationQuestions(car);
      for (const q of questions) {
        expect(q.label.length, `Question too long: "${q.label}"`).toBeLessThanOrEqual(52);
        const res = evaluateInterrogationQuestion(car, q.id, q.label);
        expect(
          res.exchange.answer.length,
          `Answer too long (${res.exchange.answer.length} > 150): "${res.exchange.answer}"`
        ).toBeLessThanOrEqual(150);
      }
    }
  });
});

describe('Skills Compliance: dev-strict code & config hygiene', () => {
  it('forbids TODO/FIXME stubs, silent catch handlers, and explicit any in src/**/*.ts', () => {
    const rawTsFiles = import.meta.glob('../src/**/*.ts', {
      query: '?raw',
      import: 'default',
      eager: true
    }) as Record<string, string>;

    const entries = Object.entries(rawTsFiles);
    expect(entries.length).toBeGreaterThan(10);

    const forbiddenCodePatterns: Array<{ label: string; regex: RegExp }> = [
      { label: 'TODO/FIXME stub', regex: /\b(TODO|FIXME)\b/ },
      { label: 'placeholder stub comment', regex: /остальной код без изменений/i },
      { label: 'silent parameterless catch', regex: /\bcatch\s*\{/ },
      { label: 'empty promise catch', regex: /\.catch\(\s*\(\s*\)\s*=>\s*\{\s*\}\s*\)/ },
      { label: 'explicit any type', regex: /:\s*any\b|\bas\s+any\b/ },
      { label: 'outdated 15 anomalies string', regex: /\b15 аномал/i }
    ];

    for (const [relPath, source] of entries) {
      for (const rule of forbiddenCodePatterns) {
        expect(source, `dev-strict violation (${rule.label}) in ${relPath}`).not.toMatch(rule.regex);
      }
    }
  });

  it('loads balance parameters from src/config/balance.json cleanly', () => {
    expect(BALANCE).toEqual(balanceJson);
    expect(MAX_LIVES).toBe(balanceJson.maxLives);
    expect(FIXABLE_HELP_BONUS).toBe(balanceJson.fixableHelpBonus);
    expect(XRAY_GRID_COST_BASE).toBe(balanceJson.xray.gridCostBase);
    expect(REWARD_PER_CAR).toEqual(balanceJson.rewardPerCar);
    expect(DAILY_COMPLETION_BONUS).toBe(balanceJson.dailyCompletionBonus);
  });
});
