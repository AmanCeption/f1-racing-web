import React from 'react';
import { TyreCompound } from '../engine/types';
const META: Record<TyreCompound, { short: string; color: string }> = {
  soft: { short: 'S', color: '#ef4444' }, medium: { short: 'M', color: '#eab308' },
  hard: { short: 'H', color: '#e2e8f0' }, intermediate: { short: 'I', color: '#22c55e' }, wet: { short: 'W', color: '#3b82f6' },
};
export const TyreIcon: React.FC<{ compound: TyreCompound; age?: number }> = ({ compound, age }) => (
  <span className="inline-flex items-center gap-1 text-xs font-bold">
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-display font-extrabold text-slate-950" style={{ backgroundColor: META[compound].color }}>{META[compound].short}</span>
    {typeof age === 'number' && <span className="text-slate-400">{age}L</span>}
  </span>
);
