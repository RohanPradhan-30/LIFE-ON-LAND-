import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { ANNUAL_TREE_TARGET } from '../lib/validation.ts';
import type { AppView, PlantationRecord, PublicContributor } from '../types/models.ts';

interface ProgressDashboardProps {
  totalUsers: number;
  approvedPlantations: PlantationRecord[];
  contributors: PublicContributor[];
  onNavigate: (view: AppView) => void;
  isSignedIn: boolean;
}

const CHART_COLORS = ['#14532D', '#16A34A', '#4D7C5D', '#795548', '#86EFAC', '#A1887F'];

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-').map(Number);
  if (!year || !month) return ym;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleString('en-US', { month: 'short', year: '2-digit' });
}

export function ProgressDashboard({
  totalUsers,
  approvedPlantations,
  contributors,
  onNavigate,
  isSignedIn,
}: ProgressDashboardProps) {
  const summary = useMemo(() => {
    const totalTrees = approvedPlantations.reduce((sum, p) => sum + p.treeCount, 0);
    const totalActivities = approvedPlantations.length;
    const progressPct = Math.min(100, Math.round((totalTrees / ANNUAL_TREE_TARGET) * 100));
    const uniqueSites = new Set(
      approvedPlantations.map((p) => p.location.trim().toLowerCase())
    ).size;

    const monthlyMap = new Map<string, { monthKey: string; trees: number; drives: number }>();
    const speciesMap = new Map<string, number>();
    const contributorMap = new Map<
      string,
      { name: string; trees: number; activities: number }
    >();

    for (const c of contributors) {
      contributorMap.set(c.uid, { name: c.displayName, trees: 0, activities: 0 });
    }

    for (const rec of approvedPlantations) {
      const monthKey = rec.plantationDate.slice(0, 7);
      const curMonth = monthlyMap.get(monthKey) || { monthKey, trees: 0, drives: 0 };
      curMonth.trees += rec.treeCount;
      curMonth.drives += 1;
      monthlyMap.set(monthKey, curMonth);

      const speciesKey = rec.treeName.split('(')[0].trim();
      speciesMap.set(speciesKey, (speciesMap.get(speciesKey) || 0) + rec.treeCount);

      const existing = contributorMap.get(rec.userId) || {
        name: rec.planterName,
        trees: 0,
        activities: 0,
      };
      existing.trees += rec.treeCount;
      existing.activities += 1;
      if (!existing.name) existing.name = rec.planterName;
      contributorMap.set(rec.userId, existing);
    }

    const monthlyData = Array.from(monthlyMap.values())
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .slice(-8)
      .map((item) => ({
        month: formatMonthLabel(item.monthKey),
        trees: item.trees,
        drives: item.drives,
      }));

    const speciesData = Array.from(speciesMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    const leaderboard = Array.from(contributorMap.values())
      .filter((c) => c.trees > 0)
      .sort((a, b) => b.trees - a.trees)
      .slice(0, 8);

    const recentActivities = [...approvedPlantations]
      .sort((a, b) => b.plantationDate.localeCompare(a.plantationDate))
      .slice(0, 8);

    return {
      totalTrees,
      totalActivities,
      progressPct,
      uniqueSites,
      monthlyData,
      speciesData,
      leaderboard,
      recentActivities,
    };
  }, [approvedPlantations, contributors]);

  return (
    <section className="max-w-[1200px] mx-auto px-6 py-12 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-semibold text-[#14532D] tracking-tight mb-2">
            Progress monitoring dashboard
          </h1>
          <p className="text-sm md:text-base text-[#46604E]">
            Live environmental statistics computed directly from verified plantation
            records and registered community contributors.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(isSignedIn ? 'plantations' : 'auth')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          Log New Plantation
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6">
          <p className="text-xs font-medium text-[#46604E] mb-1.5">Registered Users</p>
          <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
            {totalUsers.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6">
          <p className="text-xs font-medium text-[#46604E] mb-1.5">Total Trees Planted</p>
          <p className="font-mono text-3xl font-semibold text-[#16A34A] tabular-nums">
            {summary.totalTrees.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6">
          <p className="text-xs font-medium text-[#46604E] mb-1.5">
            Plantation Activities
          </p>
          <p className="font-mono text-3xl font-semibold text-[#14532D] tabular-nums">
            {summary.totalActivities.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6">
          <p className="text-xs font-medium text-[#46604E] mb-1.5">Active Sites</p>
          <p className="font-mono text-3xl font-semibold text-[#795548] tabular-nums">
            {summary.uniqueSites.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Overall Project Progress Bar */}
      <div className="bg-white border border-[#D8E4D5] rounded-2xl p-6 md:p-7 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14532D]">
              Overall project progress
            </h2>
            <p className="text-xs text-[#46604E]">
              Target: {ANNUAL_TREE_TARGET.toLocaleString()} verified native trees
            </p>
          </div>
          <p className="font-mono text-lg font-semibold text-[#14532D] tabular-nums">
            {summary.totalTrees.toLocaleString()} / {ANNUAL_TREE_TARGET.toLocaleString()} (
            {summary.progressPct}%)
          </p>
        </div>
        <div
          className="h-3.5 w-full rounded-full bg-[#E8F2E6] overflow-hidden"
          role="progressbar"
          aria-valuenow={summary.progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#14532D] to-[#16A34A] transition-all duration-500"
            style={{ width: `${Math.max(summary.progressPct, summary.totalTrees > 0 ? 2 : 0)}%` }}
          />
        </div>
      </div>

      {approvedPlantations.length === 0 ? (
        <div className="bg-white border border-[#D8E4D5] rounded-2xl p-12 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#14532D]">
            Waiting for verified plantation records
          </h2>
          <p className="text-sm text-[#46604E] max-w-md mx-auto leading-relaxed">
            Charts and contributor rankings update automatically as soon as plantation
            entries are logged and approved.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(isSignedIn ? 'plantations' : 'auth')}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#14532D] text-white text-sm font-medium hover:bg-[#16A34A] transition-colors cursor-pointer"
          >
            Log First Plantation
          </button>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white border border-[#D8E4D5] rounded-2xl p-6 flex flex-col">
              <div className="mb-5">
                <h2 className="font-display text-xl font-semibold text-[#14532D]">
                  Monthly plantation progress
                </h2>
                <p className="text-xs text-[#46604E]">
                  Verified trees planted per month across community drives
                </p>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.monthlyData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4EDE1" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 12, fill: '#46604E' }}
                      axisLine={{ stroke: '#D8E4D5' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: '#46604E' }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #D8E4D5',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="trees"
                      name="Trees Planted"
                      fill="#16A34A"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#D8E4D5] rounded-2xl p-6 flex flex-col">
              <div className="mb-5">
                <h2 className="font-display text-xl font-semibold text-[#14532D]">
                  Top species planted
                </h2>
                <p className="text-xs text-[#46604E]">
                  Share of verified saplings by species group
                </p>
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={summary.speciesData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {summary.speciesData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #D8E4D5',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 text-xs">
                {summary.speciesData.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 truncate text-[#46604E]">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono font-medium text-[#14532D] tabular-nums shrink-0">
                      {item.value.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tables Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Individual User Contributions */}
            <div className="lg:col-span-5 bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden">
              <div className="px-6 py-5 border-b border-[#E4EDE1]">
                <h2 className="font-display text-xl font-semibold text-[#14532D]">
                  Individual user contributions
                </h2>
                <p className="text-xs text-[#46604E] mt-0.5">
                  Community leaders based on verified submissions
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F9F4] text-xs text-[#46604E]">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Member</th>
                      <th className="text-right font-medium px-4 py-3">Drives</th>
                      <th className="text-right font-medium px-6 py-3">Trees</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8F0E6]">
                    {summary.leaderboard.map((entry) => (
                      <tr key={entry.name} className="hover:bg-[#F5F9F4]/60">
                        <td className="px-6 py-3 font-medium text-[#14532D]">{entry.name}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#46604E]">
                          {entry.activities}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#16A34A]">
                          {entry.trees.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Plantation Activities */}
            <div className="lg:col-span-7 bg-white border border-[#D8E4D5] rounded-2xl overflow-hidden">
              <div className="px-6 py-5 border-b border-[#E4EDE1]">
                <h2 className="font-display text-xl font-semibold text-[#14532D]">
                  Recent plantation activities
                </h2>
                <p className="text-xs text-[#46604E] mt-0.5">
                  Latest approved community tree planting records
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F5F9F4] text-xs text-[#46604E]">
                    <tr>
                      <th className="text-left font-medium px-6 py-3">Species &amp; Site</th>
                      <th className="text-left font-medium px-4 py-3">Contributor</th>
                      <th className="text-left font-medium px-4 py-3">Date</th>
                      <th className="text-right font-medium px-6 py-3">Count</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8F0E6]">
                    {summary.recentActivities.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F5F9F4]/60">
                        <td className="px-6 py-3">
                          <p className="font-medium text-[#14532D]">{item.treeName}</p>
                          <p className="text-xs text-[#46604E]">{item.location}</p>
                        </td>
                        <td className="px-4 py-3 text-[#46604E]">{item.planterName}</td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#46604E] whitespace-nowrap">
                          {item.plantationDate}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#14532D]">
                          {item.treeCount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
