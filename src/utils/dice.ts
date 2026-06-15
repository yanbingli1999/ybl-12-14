import type { Die, CabinType, DiceFace, TacticalPattern, TacticalPatternType, PatternEffect, CabinPatternResult } from '../types';
import { standardDiceFaces } from '../data/diceFaces';

export function createDie(id: string): Die {
  return {
    id,
    value: 0,
    locked: false,
    assignedTo: null,
    isRolling: false,
  };
}

export function createInitialDice(count: number): Die[] {
  return Array.from({ length: count }, (_, i) => createDie(`die_${i + 1}`));
}

export function rollDie(diceFaces: DiceFace[] = standardDiceFaces): number {
  const index = Math.floor(Math.random() * diceFaces.length);
  return diceFaces[index].value;
}

export function rollDice(dice: Die[], diceFaces?: DiceFace[]): Die[] {
  return dice.map(die => {
    if (die.locked) return die;
    return {
      ...die,
      value: rollDie(diceFaces),
      isRolling: true,
    };
  });
}

export function toggleLock(dice: Die[], dieId: string): Die[] {
  return dice.map(die => {
    if (die.id !== dieId) return die;
    if (die.assignedTo !== null) return die;
    return {
      ...die,
      locked: !die.locked,
    };
  });
}

export function assignDieToCabin(dice: Die[], dieId: string, cabinType: CabinType | null): Die[] {
  return dice.map(die => {
    if (die.id !== dieId) return die;
    return {
      ...die,
      assignedTo: cabinType,
      locked: cabinType !== null,
    };
  });
}

export function unassignAllDice(dice: Die[]): Die[] {
  return dice.map(die => ({
    ...die,
    assignedTo: null,
    locked: false,
  }));
}

export function resetRollingState(dice: Die[]): Die[] {
  return dice.map(die => ({
    ...die,
    isRolling: false,
  }));
}

export function getTotalPointsByCabin(dice: Die[], cabinType: CabinType): number {
  return dice
    .filter(d => d.assignedTo === cabinType)
    .reduce((sum, d) => sum + d.value, 0);
}

export function getDiceByCabin(dice: Die[], cabinType: CabinType): Die[] {
  return dice.filter(d => d.assignedTo === cabinType);
}

export function getUnassignedDice(dice: Die[]): Die[] {
  return dice.filter(d => d.assignedTo === null);
}

export function getTotalPoints(dice: Die[]): number {
  return dice.reduce((sum, d) => sum + d.value, 0);
}

export function areAllDiceAssigned(dice: Die[]): boolean {
  return dice.every(d => d.assignedTo !== null);
}

export function hasAnyDiceAssigned(dice: Die[]): boolean {
  return dice.some(d => d.assignedTo !== null);
}

export function areAllRolledDiceAssigned(dice: Die[]): boolean {
  const rolledDice = dice.filter(d => d.value > 0);
  if (rolledDice.length === 0) return false;
  return rolledDice.every(d => d.assignedTo !== null);
}

export function getUnassignedRolledDiceCount(dice: Die[]): number {
  return dice.filter(d => d.value > 0 && d.assignedTo === null).length;
}

export function getCriticalCount(dice: Die[]): number {
  return dice.filter(d => d.value === 6).length;
}

export function calculateCritBonus(dice: Die[], baseRate: number, bonusRate: number): number {
  const criticalDice = getCriticalCount(dice);
  return baseRate + criticalDice * bonusRate;
}

export function calculateEnergyCost(dice: Die[], costPerPoint: number): number {
  return getTotalPoints(dice) * costPerPoint;
}

function getDiceValues(dice: Die[]): number[] {
  return dice.map(d => d.value).sort((a, b) => a - b);
}

function findDuplicates(values: number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const v of values) {
    counts.set(v, (counts.get(v) || 0) + 1);
  }
  return counts;
}

function detectDoubles(values: number[]): TacticalPattern[] {
  if (values.length < 2) return [];
  const counts = findDuplicates(values);
  const results: TacticalPattern[] = [];
  for (const [value, count] of counts.entries()) {
    if (count >= 2 && count < 3) {
      const diceValues = values.filter(v => v === value);
      results.push({
        type: 'doubles',
        name: '双点阵列',
        description: `两个相同点数 (${value})`,
        icon: '🎯',
        diceValues,
        strength: 1,
      });
    }
  }
  return results;
}

function detectTriples(values: number[]): TacticalPattern[] {
  if (values.length < 3) return [];
  const counts = findDuplicates(values);
  const results: TacticalPattern[] = [];
  for (const [value, count] of counts.entries()) {
    if (count >= 3) {
      const diceValues = values.filter(v => v === value);
      results.push({
        type: 'triples',
        name: '三点阵列',
        description: `三个或更多相同点数 (${value})`,
        icon: '💥',
        diceValues,
        strength: 2,
      });
    }
  }
  return results;
}

function detectSmallStraight(values: number[]): TacticalPattern | null {
  if (values.length < 4) return null;
  const unique = [...new Set(values)];
  if (unique.length < 4) return null;
  for (let start = 1; start <= 3; start++) {
    const needed = [start, start + 1, start + 2, start + 3];
    if (needed.every(n => unique.includes(n))) {
      return {
        type: 'small_straight',
        name: '小顺子',
        description: `连续4个数 (${start}-${start + 3})`,
        icon: '📈',
        diceValues: needed,
        strength: 2,
      };
    }
  }
  return null;
}

function detectLargeStraight(values: number[]): TacticalPattern | null {
  if (values.length < 5) return null;
  const unique = [...new Set(values)].sort((a, b) => a - b);
  if (unique.length < 5) return null;
  const smallStraight = detectSmallStraight(values);
  if (!smallStraight) return null;
  for (let start = 1; start <= 2; start++) {
    const needed = [start, start + 1, start + 2, start + 3, start + 4];
    if (needed.every(n => unique.includes(n))) {
      return {
        type: 'large_straight',
        name: '大顺子',
        description: `连续5个数 (${start}-${start + 4})`,
        icon: '🚀',
        diceValues: needed,
        strength: 3,
      };
    }
  }
  return null;
}

function detectAllOdd(values: number[]): TacticalPattern | null {
  if (values.length < 2) return null;
  if (values.every(v => v % 2 === 1)) {
    return {
      type: 'all_odd',
      name: '奇数阵列',
      description: `全部为奇数 (${values.join(',')})`,
      icon: '⚡',
      diceValues: values,
      strength: 1,
    };
  }
  return null;
}

function detectAllEven(values: number[]): TacticalPattern | null {
  if (values.length < 2) return null;
  if (values.every(v => v % 2 === 0)) {
    return {
      type: 'all_even',
      name: '偶数阵列',
      description: `全部为偶数 (${values.join(',')})`,
      icon: '🔷',
      diceValues: values,
      strength: 1,
    };
  }
  return null;
}

function detectHighDouble(values: number[]): TacticalPattern[] {
  if (values.length < 2) return [];
  const counts = findDuplicates(values);
  const results: TacticalPattern[] = [];
  for (const [value, count] of counts.entries()) {
    if (value >= 5 && count >= 2) {
      const diceValues = values.filter(v => v === value);
      results.push({
        type: 'high_double',
        name: '高点双阵列',
        description: `高点数双点 (${value})`,
        icon: '⭐',
        diceValues,
        strength: 2,
      });
    }
  }
  return results;
}

function detectLowStable(values: number[]): TacticalPattern | null {
  if (values.length < 3) return null;
  if (values.every(v => v <= 3)) {
    return {
      type: 'low_stable',
      name: '低点稳定阵列',
      description: `低点数稳定组 (${values.join(',')})`,
      icon: '🛡️',
      diceValues: values,
      strength: 2,
    };
  }
  return null;
}

export function detectTacticalPatterns(dice: Die[]): TacticalPattern[] {
  const validDice = dice.filter(d => d.value > 0);
  if (validDice.length < 2) return [];

  const values = getDiceValues(validDice);
  const patterns: TacticalPattern[] = [];

  const triples = detectTriples(values);
  patterns.push(...triples);

  const largeStraight = detectLargeStraight(values);
  if (largeStraight) patterns.push(largeStraight);

  const smallStraight = detectSmallStraight(values);
  if (smallStraight && !largeStraight) patterns.push(smallStraight);

  const highDoubles = detectHighDouble(values);
  patterns.push(...highDoubles);

  if (triples.length === 0 && highDoubles.length === 0) {
    const doubles = detectDoubles(values);
    patterns.push(...doubles);
  }

  const lowStable = detectLowStable(values);
  if (lowStable) patterns.push(lowStable);

  const allEven = detectAllEven(values);
  if (allEven) patterns.push(allEven);

  const allOdd = detectAllOdd(values);
  if (allOdd && !allEven) patterns.push(allOdd);

  return patterns.sort((a, b) => b.strength - a.strength);
}

const cabinPatternRules: Array<{
  cabinType: CabinType;
  patternType: TacticalPatternType;
  trigger: PatternEffect['trigger'];
  effectName: string;
  effectDescription: (pattern: TacticalPattern) => string;
  bonusType: PatternEffect['bonusType'];
  bonusValue: number;
  bonusMultiplier: number;
}> = [
  {
    cabinType: 'weapon',
    patternType: 'triples',
    trigger: 'weapon_volley',
    effectName: '齐射爆发',
    effectDescription: (p) => `三点同发，造成 ${p.strength * 15} 点额外伤害`,
    bonusType: 'damage',
    bonusValue: 15,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'weapon',
    patternType: 'doubles',
    trigger: 'weapon_volley',
    effectName: '协同齐射',
    effectDescription: (p) => `双点协同，造成 ${p.strength * 8} 点额外伤害`,
    bonusType: 'damage',
    bonusValue: 8,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'weapon',
    patternType: 'high_double',
    trigger: 'weapon_volley',
    effectName: '重弹齐射',
    effectDescription: (p) => `高点暴击，暴击率 +${p.strength * 20}%`,
    bonusType: 'crit_rate',
    bonusValue: 0.2,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'shield',
    patternType: 'large_straight',
    trigger: 'shield_expansion',
    effectName: '顺子扩容',
    effectDescription: (p) => `五连顺扩容，额外护盾 +${p.strength * 12}`,
    bonusType: 'shield',
    bonusValue: 12,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'shield',
    patternType: 'small_straight',
    trigger: 'shield_expansion',
    effectName: '序列扩容',
    effectDescription: (p) => `四连顺扩容，额外护盾 +${p.strength * 8}`,
    bonusType: 'shield',
    bonusValue: 8,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'shield',
    patternType: 'all_even',
    trigger: 'shield_expansion',
    effectName: '共振护盾',
    effectDescription: (p) => `偶数共振，额外护盾 +${p.strength * 6}`,
    bonusType: 'shield',
    bonusValue: 6,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'engine',
    patternType: 'low_stable',
    trigger: 'engine_maneuver',
    effectName: '低点机动',
    effectDescription: (p) => `稳定机动，闪避率 +${p.strength * 10}%`,
    bonusType: 'evasion',
    bonusValue: 0.1,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'engine',
    patternType: 'all_odd',
    trigger: 'engine_maneuver',
    effectName: '脉冲推进',
    effectDescription: (p) => `奇数脉冲，闪避率 +${p.strength * 7}%`,
    bonusType: 'evasion',
    bonusValue: 0.07,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'engine',
    patternType: 'large_straight',
    trigger: 'engine_maneuver',
    effectName: '全速冲刺',
    effectDescription: (p) => `全速冲刺，闪避率 +${p.strength * 12}%`,
    bonusType: 'evasion',
    bonusValue: 0.12,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'repair',
    patternType: 'all_even',
    trigger: 'repair_array',
    effectName: '偶数组修复',
    effectDescription: (p) => `偶数谐振修复，额外治疗 +${p.strength * 8}`,
    bonusType: 'heal',
    bonusValue: 8,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'repair',
    patternType: 'doubles',
    trigger: 'repair_array',
    effectName: '双线修复',
    effectDescription: (p) => `双点同步修复，额外治疗 +${p.strength * 6}`,
    bonusType: 'heal',
    bonusValue: 6,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'repair',
    patternType: 'triples',
    trigger: 'repair_array',
    effectName: '过载修复',
    effectDescription: (p) => `三点过载修复，额外治疗 +${p.strength * 12}`,
    bonusType: 'heal',
    bonusValue: 12,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'scanner',
    patternType: 'small_straight',
    trigger: 'scanner_lock',
    effectName: '扫描锁',
    effectDescription: (p) => `序列锁定，敌方闪避 -${p.strength * 8}%`,
    bonusType: 'evasion_reduction',
    bonusValue: 0.08,
    bonusMultiplier: 1,
  },
  {
    cabinType: 'scanner',
    patternType: 'high_double',
    trigger: 'scanner_lock',
    effectName: '精确定位',
    effectDescription: (p) => `高点定位，敌方闪避 -${p.strength * 12}%`,
    bonusType: 'evasion_reduction',
    bonusValue: 0.12,
    bonusMultiplier: 1,
  },
];

export function getPatternEffectsForCabin(
  patterns: TacticalPattern[],
  cabinType: CabinType
): PatternEffect[] {
  const effects: PatternEffect[] = [];

  for (const pattern of patterns) {
    const rules = cabinPatternRules.filter(
      r => r.cabinType === cabinType && r.patternType === pattern.type
    );
    for (const rule of rules) {
      effects.push({
        patternType: pattern.type,
        cabinType: rule.cabinType,
        trigger: rule.trigger,
        effectName: rule.effectName,
        effectDescription: rule.effectDescription(pattern),
        bonusType: rule.bonusType,
        bonusValue: rule.bonusValue * pattern.strength * rule.bonusMultiplier,
        bonusMultiplier: rule.bonusMultiplier,
      });
    }
  }

  return effects;
}

export function analyzeCabinPatterns(
  allDice: Die[],
  cabinType: CabinType
): CabinPatternResult {
  const cabinDice = getDiceByCabin(allDice, cabinType);
  const patterns = detectTacticalPatterns(cabinDice);
  const effects = getPatternEffectsForCabin(patterns, cabinType);

  const totalBonus: CabinPatternResult['totalBonus'] = {
    damage: 0,
    shield: 0,
    heal: 0,
    evasion: 0,
    evasionReduction: 0,
    critRate: 0,
  };

  for (const effect of effects) {
    switch (effect.bonusType) {
      case 'damage':
        totalBonus.damage += effect.bonusValue;
        break;
      case 'shield':
        totalBonus.shield += effect.bonusValue;
        break;
      case 'heal':
        totalBonus.heal += effect.bonusValue;
        break;
      case 'evasion':
        totalBonus.evasion += effect.bonusValue;
        break;
      case 'evasion_reduction':
        totalBonus.evasionReduction += effect.bonusValue;
        break;
      case 'crit_rate':
        totalBonus.critRate += effect.bonusValue;
        break;
    }
  }

  return {
    cabinType,
    patterns,
    effects,
    totalBonus,
  };
}

export function analyzeAllCabins(allDice: Die[]): Record<CabinType, CabinPatternResult> {
  const cabinTypes: CabinType[] = ['engine', 'shield', 'weapon', 'repair', 'scanner'];
  const result: Partial<Record<CabinType, CabinPatternResult>> = {};

  for (const type of cabinTypes) {
    result[type] = analyzeCabinPatterns(allDice, type);
  }

  return result as Record<CabinType, CabinPatternResult>;
}
