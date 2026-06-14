import React from 'react';
import { Zap, Info } from 'lucide-react';
import { useDiceStore } from '../../store/useDiceStore';
import { analyzeAllCabins } from '../../utils/dice';
import type { CabinType, TacticalPattern, PatternEffect } from '../../types';

const cabinNames: Record<CabinType, string> = {
  engine: '引擎舱',
  shield: '护盾舱',
  weapon: '武器舱',
  repair: '维修舱',
  scanner: '扫描舱',
};

const cabinColors: Record<CabinType, { border: string; bg: string; text: string }> = {
  engine: { border: 'border-neon-purple', bg: 'bg-neon-purple/10', text: 'text-neon-purple' },
  shield: { border: 'border-neon-cyan', bg: 'bg-neon-cyan/10', text: 'text-neon-cyan' },
  weapon: { border: 'border-neon-red', bg: 'bg-neon-red/10', text: 'text-neon-red' },
  repair: { border: 'border-neon-green', bg: 'bg-neon-green/10', text: 'text-neon-green' },
  scanner: { border: 'border-neon-yellow', bg: 'bg-neon-yellow/10', text: 'text-neon-yellow' },
};

const PatternTag: React.FC<{ pattern: TacticalPattern }> = ({ pattern }) => (
  <div className={`
    inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs
    bg-space-800 border border-space-600
  `}>
    <span>{pattern.icon}</span>
    <span className="font-display font-semibold text-white">{pattern.name}</span>
    <span className="text-gray-500">({pattern.description})</span>
  </div>
);

const EffectTag: React.FC<{ effect: PatternEffect }> = ({ effect }) => {
  const colors = cabinColors[effect.cabinType];
  return (
    <div className={`
      inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs
      ${colors.bg} border ${colors.border} ${colors.text}
    `}>
      <span className="font-bold">✨{effect.effectName}</span>
      <span className="opacity-90">{effect.effectDescription}</span>
    </div>
  );
};

export const TacticalArrayDisplay: React.FC = () => {
  const { dice } = useDiceStore();
  const analysis = React.useMemo(() => analyzeAllCabins(dice), [dice]);

  const activeCabins = (Object.keys(analysis) as CabinType[]).filter(
    type => analysis[type].patterns.length > 0
  );

  const totalPatterns = activeCabins.reduce(
    (sum, type) => sum + analysis[type].patterns.length,
    0
  );

  const totalEffects = activeCabins.reduce(
    (sum, type) => sum + analysis[type].effects.length,
    0
  );

  if (totalPatterns === 0) {
    const hasAssignedDice = dice.some(d => d.assignedTo !== null && d.value > 0);
    return (
      <div className="glass-panel neon-border p-4 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-5 h-5 text-neon-yellow" />
          <h3 className="text-lg font-display font-bold text-neon-blue">战术阵列</h3>
          {totalPatterns > 0 && (
            <span className="ml-auto px-2 py-0.5 bg-neon-yellow/20 text-neon-yellow rounded-full text-xs font-bold">
              {totalPatterns} 阵列
            </span>
          )}
        </div>
        <div className="text-sm text-gray-500 flex items-center gap-2">
          <Info className="w-4 h-4" />
          {hasAssignedDice
            ? '尝试将相同点数、连续数字或奇偶组合的骰子分配到同一舱室触发特殊效果'
            : '分配骰子到舱室后，系统会自动识别战术阵列并触发额外效果'}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel neon-border p-4 rounded-xl">
      <div className="flex items-center gap-2 mb-3">
        <Zap className="w-5 h-5 text-neon-yellow animate-pulse" />
        <h3 className="text-lg font-display font-bold text-neon-blue">战术阵列</h3>
        <span className="ml-auto flex items-center gap-2">
          {totalPatterns > 0 && (
            <span className="px-2 py-0.5 bg-neon-yellow/20 text-neon-yellow rounded-full text-xs font-bold">
              {totalPatterns} 阵列
            </span>
          )}
          {totalEffects > 0 && (
            <span className="px-2 py-0.5 bg-neon-green/20 text-neon-green rounded-full text-xs font-bold">
              {totalEffects} 效果
            </span>
          )}
        </span>
      </div>

      <div className="space-y-3">
        {activeCabins.map(cabinType => {
          const result = analysis[cabinType];
          const colors = cabinColors[cabinType];
          return (
            <div
              key={cabinType}
              className={`
                p-3 rounded-lg border ${colors.border} ${colors.bg}
              `}
            >
              <div className={`font-display font-bold mb-2 ${colors.text}`}>
                {cabinNames[cabinType]}
              </div>

              {result.patterns.length > 0 && (
                <div className="mb-2">
                  <div className="text-xs text-gray-500 mb-1">检测到阵列:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.patterns.map((pattern, idx) => (
                      <PatternTag key={`${pattern.type}-${idx}`} pattern={pattern} />
                    ))}
                  </div>
                </div>
              )}

              {result.effects.length > 0 && (
                <div>
                  <div className="text-xs text-gray-500 mb-1">触发效果:</div>
                  <div className="flex flex-col gap-1">
                    {result.effects.map((effect, idx) => (
                      <EffectTag key={`${effect.patternType}-${idx}`} effect={effect} />
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-2 pt-2 border-t border-space-700/50 grid grid-cols-2 gap-1 text-xs">
                {result.totalBonus.damage > 0 && (
                  <span className="text-neon-red">⚔️ +{result.totalBonus.damage} 伤害</span>
                )}
                {result.totalBonus.shield > 0 && (
                  <span className="text-neon-cyan">🛡️ +{result.totalBonus.shield} 护盾</span>
                )}
                {result.totalBonus.heal > 0 && (
                  <span className="text-neon-green">💚 +{result.totalBonus.heal} 治疗</span>
                )}
                {result.totalBonus.evasion > 0 && (
                  <span className="text-neon-purple">💨 +{(result.totalBonus.evasion * 100).toFixed(0)}% 闪避</span>
                )}
                {result.totalBonus.evasionReduction > 0 && (
                  <span className="text-neon-yellow">🎯 -{(result.totalBonus.evasionReduction * 100).toFixed(0)}% 敌方闪避</span>
                )}
                {result.totalBonus.critRate > 0 && (
                  <span className="text-neon-orange">💥 +{(result.totalBonus.critRate * 100).toFixed(0)}% 暴击率</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
