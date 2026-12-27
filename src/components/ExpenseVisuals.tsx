"use client";

import React, { useState } from "react";
import { formatRupiahCompact } from "@/lib/format";
import type { DailyExpensePoint, PlanBreakdown } from "@/types/trip";

export function ExpenseBubbleChart({ breakdown }: { breakdown: PlanBreakdown }) {
  return (
    <div className="flex h-full flex-col justify-between">
      <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
        Porsi Pengeluaran
      </p>

      <div className="relative mx-auto my-1 h-[122px] w-[176px]">
        <div
          className="absolute left-1/2 top-0.5 flex h-[74px] w-[74px] -translate-x-1/2 flex-col items-center justify-center rounded-full border-2 border-white bg-brand-dark text-white"
          title={`Hotel: ${breakdown.hotelSharePct}%`}
        >
          <span className="font-display text-lg font-bold leading-none">
            {breakdown.hotelSharePct}%
          </span>
        </div>

        <div
          className="absolute bottom-1 left-2 flex h-[62px] w-[62px] flex-col items-center justify-center rounded-full border-2 border-white bg-brand-mid text-white"
          title={`Wisata & Makan: ${breakdown.wisataMakanSharePct}%`}
        >
          <span className="font-display text-base font-bold leading-none">
            {breakdown.wisataMakanSharePct}%
          </span>
        </div>

        <div
          className="absolute bottom-0 right-2 flex h-[54px] w-[54px] flex-col items-center justify-center rounded-full border-2 border-white bg-brand-light text-navy"
          title={`Transport: ${breakdown.transportSharePct}%`}
        >
          <span className="font-display text-sm font-bold leading-none">
            {breakdown.transportSharePct}%
          </span>
        </div>
      </div>

      <p className="text-center text-[11px] font-medium text-ink-muted">
        Hotel {breakdown.hotelSharePct}% · Wisata {breakdown.wisataMakanSharePct}% · Trsp{" "}
        {breakdown.transportSharePct}%
      </p>
    </div>
  );
}

export function DailySpendingWave({
  points,
  totalAmount,
}: {
  points: DailyExpensePoint[];
  totalAmount: number;
}) {
  const [activeIndex, setActiveIndex] = useState(
    Math.min(1, Math.max(0, points.length - 1)),
  );

  const safePoints =
    points.length > 0 ? points : [{ day: 1, label: "Hari 1", amount: totalAmount }];
  const maxVal = Math.max(...safePoints.map((p) => p.amount), 1);
  const minVal = Math.min(...safePoints.map((p) => p.amount), 0);
  const baseVal = safePoints.length > 1 ? Math.max(0, minVal * 0.72) : 0;
  const spanVal = Math.max(1, maxVal - baseVal);

  const width = 440;
  const height = 108;
  const padX = 24;
  const padTop = 18;
  const padBottom = 14;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;

  const coords = safePoints.map((p, i) => {
    const x =
      safePoints.length === 1
        ? width / 2
        : padX + (i / (safePoints.length - 1)) * usableW;
    const normalized = (p.amount - baseVal) / spanVal;
    const y = padTop + usableH - normalized * usableH * 0.88;
    return { x, y, ...p };
  });

  const linePath = coords.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = coords[i - 1];
    const cpX = (prev.x + pt.x) / 2;
    return `${acc} C ${cpX} ${prev.y}, ${cpX} ${pt.y}, ${pt.x} ${pt.y}`;
  }, "");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - 4} L ${coords[0].x} ${height - 4} Z`;
  const activePt = coords[activeIndex] ?? coords[0];

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide text-ink">
          Estimasi Pengeluaran Harian
        </p>
        <span className="rounded-lg bg-subtle px-2.5 py-1 text-xs font-bold text-brand-dark">
          {formatRupiahCompact(totalAmount)} Total
        </span>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-[104px] w-full"
          role="img"
          aria-label="Grafik estimasi pengeluaran harian per hari perjalanan"
        >
          <defs>
            <linearGradient id="twWaveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2196F3" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#2196F3" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {coords.map((pt) => (
            <line
              key={pt.day}
              x1={pt.x}
              y1={pt.y}
              x2={pt.x}
              y2={height - 4}
              stroke="#D3E4F8"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          ))}

          <path d={areaPath} fill="url(#twWaveGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="#0D47A1"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {coords.map((pt, i) => {
            const isSel = i === activeIndex;
            return (
              <circle
                key={pt.day}
                cx={pt.x}
                cy={pt.y}
                r={isSel ? 5.5 : 4}
                fill={isSel ? "#2196F3" : "#0D47A1"}
                stroke="#FFFFFF"
                strokeWidth="2"
                onClick={() => setActiveIndex(i)}
                className="cursor-pointer"
              />
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        {safePoints.map((pt, i) => (
          <button
            key={pt.day}
            type="button"
            onClick={() => setActiveIndex(i)}
            className={`rounded-md px-2 py-0.5 transition-colors ${
              activePt.day === pt.day
                ? "bg-subtle font-bold text-brand-dark"
                : "font-medium text-ink-muted hover:text-ink"
            }`}
          >
            {pt.label} ({formatRupiahCompact(pt.amount)})
          </button>
        ))}
      </div>
    </div>
  );
}
