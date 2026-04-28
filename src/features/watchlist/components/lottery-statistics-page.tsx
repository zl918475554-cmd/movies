"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type {
  ChartType,
  LotteryRecord,
  LotteryTemplate,
  TemplateStatistics,
} from "@/features/watchlist/types";
import {
  calculateStatistics,
  readRecordsFromStorage,
  readTemplatesFromStorage,
} from "@/features/watchlist/lib/lottery-template";
import { LotteryStatisticsChart } from "@/features/watchlist/components/lottery-statistics-chart";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";

type StorageState = {
  templates: LotteryTemplate[];
  records: LotteryRecord[];
  statistics: TemplateStatistics[];
};

function getStorage(): Storage | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage;
}

function loadData(): StorageState {
  const storage = getStorage();
  if (!storage) {
    return { templates: [], records: [], statistics: [] };
  }
  const templates = readTemplatesFromStorage(storage);
  const records = readRecordsFromStorage(storage);
  const statistics = calculateStatistics(records, templates);
  return { templates, records, statistics };
}

export function LotteryStatisticsPage() {
  const [storageState, setStorageState] = useState<StorageState>({
    templates: [],
    records: [],
    statistics: [],
  });
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const data = loadData();
    setStorageState(data);

    if (data.statistics.length > 0) {
      const firstStat = data.statistics[0];
      if (firstStat) {
        setSelectedTemplateId(firstStat.templateId);
      }
    }
    setIsInitialized(true);
  }, []);

  const { statistics } = storageState;
  const selectedStatistics = statistics.find((s) => s.templateId === selectedTemplateId);

  const totalSpins = statistics.reduce((sum, s) => sum + s.totalSpins, 0);
  const totalTemplates = statistics.length;

  if (!isInitialized) {
    return (
      <section className="flex flex-col items-center justify-center gap-4 xl:h-[calc(100dvh-9.5rem)]">
        <div className="glass-surface rounded-[var(--radius-lg)] p-8 text-center">
          <p className="text-lg text-[var(--text-muted)]">載入中...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4 xl:h-[calc(100dvh-9.5rem)]">
      <header className="glass-surface rounded-[var(--radius-lg)] p-4 md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-5xl text-[var(--text)] md:text-6xl">
              抽籤統計
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              查看您使用過的抽籤模板中獎記錄統計。
              {totalSpins > 0 && (
                <span className="ml-2 inline-flex items-center gap-1">
                  <span className="text-[var(--primary)]">●</span>
                  累積抽籤 <span className="text-[var(--primary)] font-medium">{totalSpins}</span> 次
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/watchlist/lottery">
              <Button type="button" variant="secondary">
                返回抽籤頁
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[0.35fr_0.65fr]">
        <section className="glass-surface flex min-h-0 flex-col rounded-[var(--radius-md)] p-4">
          <h2 className="text-2xl text-[var(--text)]">統計概覽</h2>
          
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-[var(--radius-md)] bg-white/[0.02] p-4 text-center">
              <p className="text-3xl font-bold text-[var(--primary)]">
                {totalTemplates}
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                使用過的模板
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-white/[0.02] p-4 text-center">
              <p className="text-3xl font-bold text-[var(--primary)]">
                {totalSpins}
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                總抽籤次數
              </p>
            </div>
          </div>

          <h3 className="mt-6 text-lg text-[var(--text)]">模板列表</h3>
          
          {statistics.length === 0 ? (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-4">
              <div className="mx-auto h-16 w-16 rounded-full bg-white/5" />
              <div className="text-center">
                <p className="text-lg text-[var(--text)]">
                  尚無抽籤記錄
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  請先使用抽籤功能，抽籤記錄將自動顯示在這裡。
                </p>
              </div>
              <Link href="/watchlist/lottery">
                <Button type="button">
                  前往抽籤
                </Button>
              </Link>
            </div>
          ) : (
            <div className="mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
              {statistics.map((stat) => (
                <button
                  key={stat.templateId}
                  type="button"
                  onClick={() => {
                    setSelectedTemplateId(stat.templateId);
                    setChartType("bar");
                  }}
                  className={cn(
                    "flex flex-col items-start rounded-[var(--radius-sm)] border p-3 text-left transition-colors",
                    selectedTemplateId === stat.templateId
                      ? "border-[var(--primary)]/40 bg-[var(--primary)]/8"
                      : "border-white/5 bg-white/[0.02] hover:bg-white/[0.04]",
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className={cn(
                      "truncate text-sm font-medium",
                      selectedTemplateId === stat.templateId
                        ? "text-[var(--primary)]"
                        : "text-[var(--text)]",
                    )}>
                      {stat.templateTitle}
                    </span>
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">
                      {stat.templateType === "quick" ? "快速模板" : "自訂模板"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {stat.totalSpins} 次抽籤 · {Object.values(stat.optionCounts).filter((c) => c > 0).length} 個中獎選項
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="glass-surface flex min-h-0 flex-col rounded-[var(--radius-md)] p-4">
          {statistics.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="text-center">
                <div className="mx-auto h-16 w-16 rounded-full bg-white/5" />
                <p className="mt-4 text-lg text-[var(--text)]">
                  尚無統計數據
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  完成抽籤後，統計圖表將顯示在這裡
                </p>
              </div>
            </div>
          ) : selectedStatistics ? (
            <LotteryStatisticsChart
              statistics={selectedStatistics}
              chartType={chartType}
              onChartTypeChange={setChartType}
              className="flex-1"
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="text-center">
                <div className="mx-auto h-16 w-16 rounded-full bg-white/5" />
                <p className="mt-4 text-lg text-[var(--text)]">
                  選擇一個模板查看統計
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  點擊左側列表中的模板來查看詳細統計圖表
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
