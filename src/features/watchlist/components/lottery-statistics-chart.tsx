"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  ResponsiveContainer,
} from "recharts";
import type {
  ChartType,
  TemplateStatistics,
} from "@/features/watchlist/types";
import { cn } from "@/shared/lib/cn";
import { Select } from "@/shared/ui/select";

const CHART_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
];

type Props = {
  statistics: TemplateStatistics;
  chartType: ChartType;
  onChartTypeChange: (type: ChartType) => void;
  className?: string;
};

function getChartData(statistics: TemplateStatistics) {
  return statistics.templateOptions.map((option) => ({
    name: option,
    count: statistics.optionCounts[option] || 0,
    percentage: statistics.totalSpins > 0
      ? ((statistics.optionCounts[option] || 0) / statistics.totalSpins) * 100
      : 0,
  }));
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
}) {
  if (active && payload && payload.length > 0 && payload[0] !== undefined) {
    const firstPayload = payload[0];
    return (
      <div className="glass-surface rounded-[var(--radius-sm)] border border-white/10 p-3">
        <p className="text-sm font-medium text-[var(--text)]">{label}</p>
        <p className="text-xs text-[var(--text-soft)]">
          中獎次數: <span className="text-[var(--primary)]">{firstPayload.value}</span>
        </p>
      </div>
    );
  }
  return null;
}

function PieTooltip({ active, payload }: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; payload?: { percentage?: number } }>;
}) {
  if (active && payload && payload.length > 0 && payload[0] !== undefined) {
    const data = payload[0];
    return (
      <div className="glass-surface rounded-[var(--radius-sm)] border border-white/10 p-3">
        <p className="text-sm font-medium text-[var(--text)]">{data.name}</p>
        <p className="text-xs text-[var(--text-soft)]">
          中獎次數: <span className="text-[var(--primary)]">{data.value}</span>
        </p>
        {data.payload?.percentage !== undefined && (
          <p className="text-xs text-[var(--text-soft)]">
            占比: <span className="text-[var(--primary)]">{data.payload.percentage.toFixed(1)}%</span>
          </p>
        )}
      </div>
    );
  }
  return null;
}

export function LotteryStatisticsChart({
  statistics,
  chartType,
  onChartTypeChange,
  className,
}: Props) {
  const chartData = useMemo(() => getChartData(statistics), [statistics]);

  const chartOptions = [
    { value: "bar", label: "長條圖" },
    { value: "pie", label: "圓餅圖" },
    { value: "line", label: "折線圖" },
  ] as const;

  if (statistics.totalSpins === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-white/10 bg-white/[0.02] p-8", className)}>
        <p className="text-sm text-[var(--text-muted)]">
          此模板尚無抽籤記錄
        </p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-medium text-[var(--text)]">
            {statistics.templateTitle}
          </h3>
          <p className="text-sm text-[var(--text-muted)]">
            總共抽籤 <span className="text-[var(--primary)]">{statistics.totalSpins}</span> 次
            {statistics.lastSpunAt && (
              <span> · 最後抽籤: {new Date(statistics.lastSpunAt).toLocaleString("zh-TW")}</span>
            )}
          </p>
        </div>
        <div className="w-32">
          <Select
            value={chartType}
            onChange={(e) => onChartTypeChange(e.target.value as ChartType)}
          >
            <option value="bar">長條圖</option>
            <option value="pie">圓餅圖</option>
            <option value="line">折線圖</option>
          </Select>
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartType === "bar" && (
            <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--text-soft)", fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis
                tick={{ fill: "var(--text-soft)", fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="var(--primary)" radius={[4, 4, 0, 0]}>
                {chartData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={CHART_COLORS[index % CHART_COLORS.length] ?? "#3b82f6"}
                  />
                ))}
              </Bar>
            </BarChart>
          )}

          {chartType === "pie" && (
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => {
                  const safePercent = percent ?? 0;
                  return `${name} (${(safePercent * 100).toFixed(1)}%)`;
                }}
                outerRadius={100}
                innerRadius={40}
                dataKey="count"
                paddingAngle={2}
              >
                {chartData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={CHART_COLORS[index % CHART_COLORS.length] ?? "#3b82f6"}
                  />
                ))}
              </Pie>
              <Tooltip content={<PieTooltip />} />
              <Legend
                verticalAlign="bottom"
                height={36}
                formatter={(value) => <span className="text-sm text-[var(--text-soft)]">{value}</span>}
              />
            </PieChart>
          )}

          {chartType === "line" && (
            <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--text-soft)", fontSize: 12 }}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis
                tick={{ fill: "var(--text-soft)", fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="count"
                stroke="var(--primary)"
                strokeWidth={2}
                dot={{ fill: "var(--primary)", r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {chartData.map((item, index) => (
          <div
            key={item.name}
            className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-white/[0.02] p-2"
          >
            <div
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
            />
            <div className="min-w-0">
              <p className="truncate text-xs text-[var(--text)]">{item.name}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {item.count} 次 ({item.percentage.toFixed(1)}%)
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
