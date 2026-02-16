"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { TrendingUp } from "lucide-react";
import type { DailyTrendPoint } from "@/lib/dashboard-metrics";

interface TrendChartsProps {
  data: DailyTrendPoint[];
  tier?: "free" | "starter" | "growth" | "business";
}

function formatDateShort(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function TrendCharts({ data, tier }: TrendChartsProps) {
  if (tier === "free" || !data?.length) return null;

  const hasActivity = data.some((d) => d.created > 0 || d.paid > 0);
  if (!hasActivity) return null;

  const maxValue = Math.max(
    ...data.map((d) => Math.max(d.created, d.paid)),
    1,
  );

  return (
    <div className="relative rounded-2xl overflow-hidden bg-white/90 backdrop-blur border border-slate-200/80 shadow-sm hover:shadow-lg hover:border-slate-300/80 transition-all duration-300">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-amber-500 via-slate-300 to-emerald-500 rounded-l-2xl" />
      <div className="p-6 pl-7">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-orange-500" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
            Trends (Last 30 days)
          </h3>
        </div>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="createdGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
                <linearGradient
                  id="paidGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor="#059669" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#059669" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tickFormatter={formatDateShort}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={{ stroke: "#e2e8f0" }}
              />
              <YAxis
                domain={[0, maxValue]}
                allowDecimals={false}
                tick={{ fontSize: 10, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                width={24}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
                labelFormatter={(label) => formatDateShort(label)}
                formatter={(value: number, name: string) => [
                  value,
                  name === "created" ? "Created" : "Paid",
                ]}
              />
              <Area
                type="monotone"
                dataKey="created"
                stroke="#f59e0b"
                strokeWidth={2}
                fill="url(#createdGradient)"
                name="created"
              />
              <Area
                type="monotone"
                dataKey="paid"
                stroke="#059669"
                strokeWidth={2}
                fill="url(#paidGradient)"
                name="paid"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <div
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "#f59e0b" }}
            />
            <span className="text-[10px] font-medium text-slate-500">
              Created
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "#059669" }}
            />
            <span className="text-[10px] font-medium text-slate-500">Paid</span>
          </div>
        </div>
      </div>
    </div>
  );
}
