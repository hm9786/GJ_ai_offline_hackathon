import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import type { Region } from '@/types';

interface RegionComparisonChartsProps {
  regions: Region[];
}

const RegionComparisonCharts: React.FC<RegionComparisonChartsProps> = ({ regions }) => {
  // 바차트용 데이터 변환
  const barChartData = regions.map(region => ({
    name: region.name,
    주거비: region.housing,
    일자리: region.job,
    교육환경: region.education,
    문화생활: region.culture,
    매칭점수: region.score
  }));

  // 레이더차트용 데이터 변환
  const radarChartData = [
    {
      category: '주거비',
      광주광역시: regions.find(r => r.name === '광주광역시')?.housing || 0,
      전주시: regions.find(r => r.name === '전주시')?.housing || 0,
      세종시: regions.find(r => r.name === '세종시')?.housing || 0,
    },
    {
      category: '일자리',
      광주광역시: regions.find(r => r.name === '광주광역시')?.job || 0,
      전주시: regions.find(r => r.name === '전주시')?.job || 0,
      세종시: regions.find(r => r.name === '세종시')?.job || 0,
    },
    {
      category: '교육환경',
      광주광역시: regions.find(r => r.name === '광주광역시')?.education || 0,
      전주시: regions.find(r => r.name === '전주시')?.education || 0,
      세종시: regions.find(r => r.name === '세종시')?.education || 0,
    },
    {
      category: '문화생활',
      광주광역시: regions.find(r => r.name === '광주광역시')?.culture || 0,
      전주시: regions.find(r => r.name === '전주시')?.culture || 0,
      세종시: regions.find(r => r.name === '세종시')?.culture || 0,
    }
  ];

  // 라인차트용 데이터 (순위별 점수 변화)
  const lineChartData = regions.map(region => ({
    name: region.name,
    점수: region.score,
    순위: region.rank
  }));

  // 파이차트용 데이터 (매칭 점수 비율)
  const pieChartData = regions.map(region => ({
    name: region.name,
    value: region.score,
    rank: region.rank
  }));

  // 파이차트 색상
  const COLORS = ['#3B82F6', '#8B5CF6', '#F59E0B'];

  // 커스텀 툴팁
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {entry.dataKey}: {entry.value}
              {entry.dataKey === '주거비' ? '억원' : 
               entry.dataKey === '매칭점수' ? '점' : 
               ['일자리', '교육환경', '문화생활'].includes(entry.dataKey) ? '점' : ''}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8">
      {/* 종합 비교 바차트 */}
      <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
        <h3 className="text-xl font-bold text-gray-900 mb-4">지역별 종합 비교</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="매칭점수" fill="#3B82F6" name="매칭점수" />
              <Bar dataKey="일자리" fill="#10B981" name="일자리" />
              <Bar dataKey="교육환경" fill="#F59E0B" name="교육환경" />
              <Bar dataKey="문화생활" fill="#EF4444" name="문화생활" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 레이더 차트 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
          <h3 className="text-xl font-bold text-gray-900 mb-4">영역별 상세 비교</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarChartData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="category" />
                <PolarRadiusAxis angle={90} domain={[0, 10]} />
                <Radar
                  name="광주광역시"
                  dataKey="광주광역시"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Radar
                  name="전주시"
                  dataKey="전주시"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Radar
                  name="세종시"
                  dataKey="세종시"
                  stroke="#F59E0B"
                  fill="#F59E0B"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Legend />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 매칭 점수 파이차트 */}
        <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
          <h3 className="text-xl font-bold text-gray-900 mb-4">매칭 점수 분포</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value, rank }) => `${rank}위 ${name}: ${value}점`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 주거비 비교 라인차트 */}
      <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
        <h3 className="text-xl font-bold text-gray-900 mb-4">주거비 비교 분석</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={barChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="주거비" 
                stroke="#EF4444" 
                strokeWidth={3}
                dot={{ fill: '#EF4444', strokeWidth: 2, r: 6 }}
                name="주거비 (억원)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4">
          {regions.map((region, index) => (
            <div key={region.name} className="text-center p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">{region.name}</p>
              <p className="text-lg font-bold text-red-600">{region.housing}억원</p>
              <p className="text-xs text-gray-500">
                {index === 0 ? '가장 저렴' : index === regions.length - 1 ? '가장 비쌈' : '중간'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 상세 통계 테이블 */}
      <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
        <h3 className="text-xl font-bold text-gray-900 mb-4">상세 비교 데이터</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-semibold text-gray-900">지역</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-900">순위</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-900">매칭점수</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-900">주거비</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-900">일자리</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-900">교육환경</th>
                <th className="text-center py-3 px-4 font-semibold text-gray-900">문화생활</th>
              </tr>
            </thead>
            <tbody>
              {regions.map((region, index) => (
                <tr key={region.name} className={`border-b border-gray-100 ${index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                  <td className="py-3 px-4 font-medium text-gray-900">{region.name}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-white text-xs font-bold ${
                      region.rank === 1 ? 'bg-yellow-500' : 
                      region.rank === 2 ? 'bg-gray-400' : 'bg-orange-400'
                    }`}>
                      {region.rank}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center font-semibold text-indigo-600">{region.score}점</td>
                  <td className="py-3 px-4 text-center text-red-600">{region.housing}억원</td>
                  <td className="py-3 px-4 text-center text-green-600">{region.job}점</td>
                  <td className="py-3 px-4 text-center text-blue-600">{region.education}점</td>
                  <td className="py-3 px-4 text-center text-purple-600">{region.culture}점</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default RegionComparisonCharts;
