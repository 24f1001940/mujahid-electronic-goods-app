'use client';

import React from 'react';
import { Truck, CheckCircle2 } from 'lucide-react';

const STEPS = ['NEW', 'CONFIRMED', 'PACKED', 'DELIVERED'];

export function normalizeOrderStepIndex(status) {
  const s = String(status || 'NEW').toUpperCase();
  if (s === 'READY') return 2;
  const idx = STEPS.indexOf(s);
  return idx >= 0 ? idx : 0;
}

export default function DeliveryTruckTracker({ status = 'NEW' }) {
  const stepIdx = normalizeOrderStepIndex(status);
  const progressPct = (stepIdx / (STEPS.length - 1)) * 100;

  return (
    <div className="pt-3 pb-1 px-1 space-y-2">
      <div className="relative h-9 flex items-center">
        {/* Track Background */}
        <div className="w-full h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400 transition-all duration-700 ease-out"
            style={{ width: `${Math.max(4, progressPct)}%` }}
          />
        </div>

        {/* Step Dots */}
        <div className="absolute inset-0 flex items-center justify-between pointer-events-none">
          {STEPS.map((st, idx) => {
            const done = idx <= stepIdx;
            return (
              <div
                key={st}
                className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-500 flex items-center justify-center ${
                  done
                    ? 'bg-blue-600 border-cyan-300 shadow-[0_0_8px_rgba(56,189,248,0.7)]'
                    : 'bg-slate-200 dark:bg-slate-800 border-slate-400 dark:border-slate-600'
                }`}
              >
                {done && idx < stepIdx && <CheckCircle2 className="w-2.5 h-2.5 text-white" />}
              </div>
            );
          })}
        </div>

        {/* Animated Moving Truck Icon */}
        <div
          className="absolute -top-0.5 -translate-x-1/2 transition-all duration-700 ease-out z-10"
          style={{ left: `calc(${progressPct}% ${stepIdx === 0 ? '+ 10px' : stepIdx === 3 ? '- 10px' : ''})` }}
        >
          <div className={`flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg border-2 border-white dark:border-slate-900 ${stepIdx < 3 ? 'animate-bounce' : ''}`}>
            <Truck className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Labels */}
      <div className="grid grid-cols-4 gap-1">
        {STEPS.map((st, idx) => (
          <span
            key={st}
            className={`text-[9px] sm:text-[10px] font-extrabold text-center tracking-wide ${
              idx <= stepIdx ? 'text-sky-400' : 'text-slate-500'
            }`}
          >
            {st}
          </span>
        ))}
      </div>
    </div>
  );
}
