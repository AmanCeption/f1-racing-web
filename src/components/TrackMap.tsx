import React from 'react';
import { LapCarSnapshot } from '../engine/types';
const TRACK = 'M 90 45 L 310 45 C 355 45 365 85 330 110 L 240 135 C 210 145 215 175 255 180 L 335 190 C 370 195 365 245 315 245 L 95 245 C 45 245 40 195 75 180 L 145 155 C 175 142 165 112 120 105 L 80 95 C 45 88 50 45 90 45 Z';
export const TrackMap: React.FC<{ standings: readonly LapCarSnapshot[]; primaryColor: string }> = ({ standings, primaryColor }) => (
  <div className="glass-card rounded-xl p-3 border border-slate-700/60">
    <div className="font-display text-xs uppercase text-slate-200 mb-2">Live Circuit Telemetry</div>
    <svg viewBox="0 0 410 290" className="w-full h-48 sm:h-56">
      <path d={TRACK} fill="none" stroke="#1e293b" strokeWidth="18" strokeLinejoin="round" />
      <path d={TRACK} fill="none" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="3" strokeDasharray="8 6" />
      {standings.slice(0, 12).map((car, i) => {
        const angle = ((i / Math.max(1, 12)) + ((car.position * 0.03) % 1)) * Math.PI * 2;
        const cx = 205 + Math.cos(angle) * 115;
        const cy = 145 + Math.sin(angle) * 68;
        const isPlayer = car.teamId === 'player_team';
        return (
          <g key={car.carId} transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}>
            <circle r={isPlayer ? 8 : 6} fill={isPlayer ? primaryColor : i === 0 ? '#facc15' : '#00e5ff'} stroke="#090b0f" strokeWidth="2" />
            <text y="-10" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontWeight="bold">P{car.position}</text>
          </g>
        );
      })}
    </svg>
  </div>
);
