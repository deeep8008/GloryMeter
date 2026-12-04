"use client";

import { useMemo } from "react";
import { Flame, CalendarDays } from "lucide-react";

interface GrindHeatmapProps {
  completionDates: string[]; // array of ISO strings or YYYY-MM-DD
  createdAt: string;
}

export default function GrindHeatmap({
  completionDates,
  createdAt,
}: GrindHeatmapProps) {
  // Normalize completion dates to YYYY-MM-DD counts
  const dateCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const d of completionDates) {
      if (!d) continue;
      const key = d.split("T")[0];
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [completionDates]);

  // Generate grid for last 10 weeks (70 days)
  const { weeks, totalConquered, bestDayCount } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // End on upcoming Saturday or today
    const daysToShow = 70; // 10 weeks
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - (daysToShow - 1));

    // Align start date to Sunday or Monday (let's do Monday = 1)
    const dayOfWeek = startDate.getDay(); // 0 is Sunday, 1 is Monday
    const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startDate.setDate(startDate.getDate() - offset);

    const generatedWeeks: {
      days: { date: string; count: number; isFuture: boolean; label: string }[];
    }[] = [];

    let currentWeek: { date: string; count: number; isFuture: boolean; label: string }[] = [];
    let cur = new Date(startDate);
    let total = 0;
    let max = 0;

    while (cur <= today || currentWeek.length > 0) {
      const dateStr = cur.toISOString().split("T")[0];
      const count = dateCounts[dateStr] || 0;
      const isFuture = cur > today;

      if (!isFuture) {
        total += count;
        if (count > max) max = count;
      }

      currentWeek.push({
        date: dateStr,
        count,
        isFuture,
        label: cur.toLocaleDateString("en", {
          month: "short",
          day: "numeric",
          weekday: "short",
        }),
      });

      if (currentWeek.length === 7) {
        generatedWeeks.push({ days: currentWeek });
        currentWeek = [];
        if (cur > today) break;
      }

      cur.setDate(cur.getDate() + 1);
    }

    return { weeks: generatedWeeks, totalConquered: total, bestDayCount: max };
  }, [dateCounts]);

  const getCellClass = (count: number, isFuture: boolean) => {
    if (isFuture) return "bg-[#0B1017]/30 opacity-20 border-transparent";
    if (count === 0) return "bg-[#0B1017] border-[#16202C]";
    if (count <= 2) return "bg-[#0E3A4A] border-[#00F0FF]/30 text-[#F8FAFC]";
    if (count <= 4) return "bg-[#00A8B5] border-[#00F0FF]/70 text-[#070B10]";
    return "bg-[#00FF9D] border-[#00FF9D] text-[#070B10] shadow-[0_0_10px_rgba(0,255,157,0.4)]";
  };

  return (
    <div className="glass rounded-2xl p-5 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#00F0FF]" />
          <h3 className="text-sm font-semibold text-[#F8FAFC]">
            Grind Heatmap
          </h3>
          <span className="text-xs text-[#8B9EB3]">(Last 10 Weeks)</span>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#8B9EB3]">
          {bestDayCount > 0 && (
            <span className="flex items-center gap-1 text-[#00FF9D] font-semibold">
              <Flame className="w-3.5 h-3.5" />
              Best: {bestDayCount} vids/day
            </span>
          )}
          <span>{totalConquered} logged in period</span>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[480px]">
          <div className="flex gap-1.5">
            {/* Day of week labels */}
            <div className="flex flex-col justify-between py-0.5 text-[10px] text-[#5E7187] font-mono w-4 select-none">
              <span>M</span>
              <span>W</span>
              <span>F</span>
              <span>S</span>
            </div>

            {/* Weeks */}
            <div className="flex gap-1.5 flex-1">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5 flex-1">
                  {week.days.map((day, dIdx) => (
                    <div
                      key={dIdx}
                      data-tip={`${day.label}: ${day.count} video${day.count === 1 ? "" : "s"}`}
                      className={`tooltip h-4 w-full rounded-[4px] border transition-all duration-200 ${
                        !day.isFuture
                          ? "hover:scale-125 hover:z-20 cursor-pointer"
                          : ""
                      } ${getCellClass(day.count, day.isFuture)}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#1B2838] text-[11px] text-[#5E7187]">
        <span>Consistency builds legacy.</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          <div className="w-3 h-3 rounded-[3px] bg-[#0B1017] border border-[#16202C]" />
          <div className="w-3 h-3 rounded-[3px] bg-[#0E3A4A] border border-[#00F0FF]/30" />
          <div className="w-3 h-3 rounded-[3px] bg-[#00A8B5] border border-[#00F0FF]/70" />
          <div className="w-3 h-3 rounded-[3px] bg-[#00FF9D] border border-[#00FF9D] shadow-[0_0_8px_rgba(0,255,157,0.4)]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
