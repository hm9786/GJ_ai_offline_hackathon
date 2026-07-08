import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  LabelList,
  ResponsiveContainer,
} from 'recharts';
import type { AnalysisMetrics, AnalysisRegion } from '@/types';

/**
 * TOP3 지역 비교 차트.
 * - 4개 지표(주거/일자리/교육/문화)의 그룹형 막대 비교
 * - 지역별 매칭 점수 가로 막대
 *
 * 색상은 순위(entity)에 고정 매핑한다. dataviz 검증 통과 팔레트:
 * 인디고(브랜드 primary) / 그린 / 앰버 — CVD ΔE 35.3, 라이트 표면 대비 ≥3:1.
 */
export const REGION_COLORS = ['#4f46e5', '#0d8f5f', '#b97900'] as const;

const METRICS: ReadonlyArray<{ key: keyof AnalysisMetrics; label: string }> = [
  { key: 'housing', label: '주거' },
  { key: 'jobs', label: '일자리' },
  { key: 'education', label: '교육' },
  { key: 'culture', label: '문화' },
];

// 축/그리드/텍스트 토큰 (Tailwind neutral 스케일과 일치)
const AXIS_TICK = '#475569';
const GRID = '#e2e8f0';

interface RegionComparisonChartProps {
  regions: AnalysisRegion[];
}

const RegionComparisonChart: React.FC<RegionComparisonChartProps> = ({ regions }) => {
  if (!regions || regions.length === 0) return null;

  // 지표별 그룹 막대 데이터: { metric, [지역명]: 점수, ... }
  const metricData: Array<Record<string, string | number>> = METRICS.map((m) => {
    const row: Record<string, string | number> = { metric: m.label };
    regions.forEach((r) => {
      row[r.name] = r.metrics[m.key];
    });
    return row;
  });

  // 점수 막대 데이터
  const scoreData = regions.map((r) => ({ name: r.name, score: r.score }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 4개 지표 그룹 비교 */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">지표별 비교 (100점 만점)</h4>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={metricData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="20%">
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
            <XAxis dataKey="metric" tick={{ fill: AXIS_TICK, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis domain={[0, 100]} tick={{ fill: AXIS_TICK, fontSize: 12 }} tickLine={false} axisLine={false} width={40} />
            <Tooltip
              cursor={{ fill: 'rgba(79,70,229,0.06)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {regions.map((r, i) => (
              <Bar
                key={r.name}
                dataKey={r.name}
                fill={REGION_COLORS[i % REGION_COLORS.length]}
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 매칭 점수 비교 */}
      <div>
        <h4 className="text-sm font-semibold text-gray-900 mb-3">매칭 점수 비교</h4>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={scoreData} layout="vertical" margin={{ top: 8, right: 40, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
            <XAxis type="number" domain={[0, 100]} tick={{ fill: AXIS_TICK, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: AXIS_TICK, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip
              cursor={{ fill: 'rgba(79,70,229,0.06)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
            />
            <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={32}>
              {scoreData.map((_, i) => (
                <Cell key={i} fill={REGION_COLORS[i % REGION_COLORS.length]} />
              ))}
              <LabelList dataKey="score" position="right" style={{ fill: AXIS_TICK, fontSize: 12, fontWeight: 600 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default RegionComparisonChart;
