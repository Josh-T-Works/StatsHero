// Necessary Libraries
import { memo, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Sector,
  type PieSectorDataItem,
  Cell,
  LabelList,
} from 'recharts';
import { Wordcloud as VisxWordCloud } from '@visx/wordcloud';
import { scalePower } from '@visx/scale';
import { ParentSize } from '@visx/responsive';
import type {
  BarGraphDatum,
  LeaderboardDatum,
  PieGraphDatum,
  TimeFilter,
  WordCloudDatum,
} from '../types';

const intervals: TimeFilter[] = ['By Day', 'By Week', 'By Month', 'By Year'];

const CLOUD_COLORS = [
  '#FF1744', '#FF9100', '#e0cf13', '#00E676', '#00E5FF', '#2979FF', '#651FFF', '#ff04c5',
  '#D50000', '#FF6D00', '#FFD600', '#00C853', '#00B8D4', '#2962FF', '#6200EA', '#ea3bb8',
  '#F44336', '#FF9800', '#e9d837', '#4CAF50', '#00BCD4', '#2196F3', '#9C27B0', '#eb5cda',
  '#EF5350', '#FFA726', '#e9d736', '#66BB6A', '#26C6DA', '#42A5F5', '#AB47BC', '#d306be',
  '#E53935', '#FB8C00', '#FDD835', '#43A047', '#00ACC1', '#1E88E5', '#8E24AA', '#f83edf',
  '#FF0040', '#FF7F00', '#e4c309', '#33FF33', '#00c6c6', '#0000FF', '#8B00FF', '#d500d5',
];

// Intro Stickers Frontend Component
export const IntroStickers = ({
  startDate,
  endDate,
  totalVideos,
  totalChannels,
  totalHoursWatched,
  totalActiveDays,
}: {
  startDate: string;
  endDate: string;
  totalVideos: number;
  totalChannels: number;
  totalHoursWatched: number;
  totalActiveDays: number;
}) => {
  return (
    <div className="bg-white flex flex-col items-center py-16 px-6 gap-6 mb-24">
      <h2 className="text-5xl font-semibold text-slate-800">
        Your stats are ready! Take a look!
      </h2>
      <p className="text-2xl mb-6" id="stats-ready-header">(Found data from <b>{startDate}</b> to <b>{endDate}</b>)</p>
      <div className="flex flex-wrap justify-center gap-6 w-full max-w-7xl">
        <div className="flex flex-col items-center flex-1 min-w-[280px] bg-blue-200 rounded-3xl p-8">
          <span className="text-blue-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Total Videos
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-blue-900">
            {totalVideos}
          </span>
        </div>

        <div className=" flex flex-col items-center flex-1 min-w-[280px] bg-purple-200 rounded-3xl p-8">
          <span className="text-purple-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Identified Channels
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-purple-900">
            {totalChannels}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-6 w-full max-w-7xl">
        <div className="flex flex-col items-center flex-1 min-w-[280px] bg-red-200 rounded-3xl p-8">
          <span className="text-red-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Hours of Clicked Videos
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-red-900">
            {totalHoursWatched}
          </span>
        </div>

        <div className="flex flex-col items-center flex-1 min-w-[280px] bg-green-200 rounded-3xl p-8">
          <span className="text-green-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Active Days on YouTube
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-green-900">
            {totalActiveDays}
          </span>
        </div>
      </div>
    </div>
  );
};

// Bar Chart Frontend Component
export const BarGraph = memo(({
  title,
  data,
  showIntervalTabs = false,
  timeFilter,
  setTimeFilter,
}: {
  title?: string;
  data: BarGraphDatum[];
  showIntervalTabs?: boolean;
  timeFilter?: TimeFilter;
  setTimeFilter?: (filter: TimeFilter) => void;
}) => {
  return (
    <div className="relative flex flex-col items-center w-full bg-white">
      <span className="text-4xl font-medium text-slate-700 mb-2">
        {title}
      </span>
      {showIntervalTabs && setTimeFilter && timeFilter && (
        <div className="flex flex-wrap gap-2 px-6 my-2" role="group" aria-label="Video chart interval">
          {intervals.map((interval) => {
            const isActive = timeFilter === interval;
            return (
              <button
                key={interval}
                type="button"
                aria-pressed={isActive}
                className={`cursor-pointer rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-blue-500 bg-blue-500 text-white'
                    : 'border-blue-500 bg-transparent text-blue-500 hover:bg-blue-50'
                }`}
                onClick={() => setTimeFilter(interval)}
              >
                {interval}
              </button>
            );
          })}
        </div>
      )}
      <div className="h-[70vh] w-full max-w-8xl bg-white px-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 40, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#64748B" />
            <XAxis
              dataKey="label"
              tick={{ fill: '#334155', fontSize: 16 }}
              tickLine={false}
              axisLine={true}
              angle={-45}
              textAnchor="end"
              height={80}
              tickFormatter={(val) => val.length > 20 ? val.substring(0, 20) + '...' : val}
            />
            <YAxis tick={{ fill: '#334155' }} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: '#d0d0d0' }}
              contentStyle={{ borderRadius: '8px', border: 'none', fontSize: 18, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey="x" name="Videos Watched" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

// Pie Chart Shape Function
const renderActiveShape = (props: PieSectorDataItem) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;

  const sin = Math.sin(-RADIAN * (midAngle ?? 0));
  const cos = Math.cos(-RADIAN * (midAngle ?? 0));
  const sx = (cx ?? 0) + ((outerRadius ?? 0) + 10) * cos;
  const sy = (cy ?? 0) + ((outerRadius ?? 0) + 10) * sin;
  const mx = (cx ?? 0) + ((outerRadius ?? 0) + 18) * cos;
  const my = (cy ?? 0) + ((outerRadius ?? 0) + 18) * sin;

  const isBottomHalf = sin >= 0;
  const ex = mx;
  const ey = my + (isBottomHalf ? 1 : -1) * 12;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="font-semibold text-xl">
        {(payload as any).name}
      </text>
      <Sector
        cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius}
        startAngle={startAngle} endAngle={endAngle} fill={fill}
      />
      <Sector
        cx={cx} cy={cy} startAngle={startAngle} endAngle={endAngle}
        innerRadius={(outerRadius as number) + 2} outerRadius={(outerRadius as number) + 8} fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text x={ex + (cos >= 0 ? 1 : -1) * 6} y={ey} textAnchor={textAnchor} fill="#334155" className="font-medium text-lg">
        {`${value} `}
        <tspan className="text-sm">videos</tspan>
      </text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 6} y={ey} dy={18} textAnchor={textAnchor} fill="#64748b" className="text-lg">
        {`(${((percent ?? 0) * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};

// Pie Chart Frontend Component
export const PieGraph = memo(({
  title,
  data,
  tooltip,
}: {
  title?: string;
  data: PieGraphDatum[];
  tooltip?: string;
}) => {
  const [showTooltip, setShowTooltip] = useState(false);
  return (
    <div className="relative flex min-h-svh flex-col items-center bg-white px-2">
      <div className="flex items-center justify-center gap-3">
        <span className="text-center text-4xl font-medium text-slate-700">
          {title}
        </span>
        {tooltip && (
          <button
            type="button"
            className="relative z-50 flex cursor-help items-center justify-center rounded-full w-7 h-7 bg-slate-300 text-sm font-bold"
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
          >
            ?
            {showTooltip && (
              <div className="absolute bottom-full left-1/2 mb-2 w-65 -translate-x-1/2 rounded-lg border-2 border-slate-700 p-3 text-center text-sm font-normal">
                {tooltip}
              </div>
            )}
          </button>
        )}
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            activeShape={renderActiveShape}
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="30%"
            outerRadius="65%"
            dataKey="value"
            startAngle={90}
            endAngle={-270}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
});

// Leaderboard Frontend Component
export const LeaderboardChart = memo(({
  title,
  data,
}: {
  title?: string;
  data: LeaderboardDatum[];
}) => {
  return (
    <div className="relative flex flex-col items-center justify-center min-h-svh bg-white px-6">
      <span className="text-4xl font-medium">
        {title}
      </span>
      <div className="w-full max-w-8xl h-[70vh] mt-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 10, right: 80, left: 10, bottom: 0 }}
          >
            <XAxis
              type="number"
              tick={false}
              tickLine={false}
              axisLine={true}
            />
            <YAxis
              type="category"
              dataKey="label"
              axisLine={true}
              tickLine={false}
              width={280}
              tick={{ fill: '#334155', fontSize: 16, fontWeight: 500 }}
              tickFormatter={(val) => val.length > 25 ? val.substring(0, 25) + '...' : val}
            />
            <Tooltip
              cursor={{ fill: '#d0d0d0' }}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
              labelStyle={{
                color: '#475569',
                fontWeight: 600,
                fontSize: 18,
              }}
              itemStyle={{
                color: '#334155',
                fontWeight: 600,
                fontSize: 18,
              }}
            />
            <Bar dataKey="value" name="Times Watched" radius={[0, 4, 4, 0]} maxBarSize={48}>
              <LabelList
                dataKey="desc"
                position="insideLeft"
                fill="#ffffff"
                offset={12}
                fontSize={16}
                fontWeight={600}
              />
              <LabelList
                dataKey={(row: any) => row.value}
                position="right"
                fill="#334155"
                offset={12}
                fontSize={16}
                fontWeight={600}
              />
              {data.map((___, index) => {
                const medalColors = ['#fbbf24', '#94a3b8', '#d97706'];
                const barColor = medalColors[index] || '#fd9393';
                return <Cell key={`cell-${index}`} fill={barColor} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

// Word Cloud Frontend Component
export const WordCloudChart = memo(({
  title,
  data,
}: {
  title?: string;
  data: WordCloudDatum[];
  maxWords?: number;
}) => {
  const startOffset = useMemo(() => Math.floor(Math.random() * CLOUD_COLORS.length), []);

  const getCyclicColor = (index: number) => {
    return CLOUD_COLORS[(index + startOffset) % CLOUD_COLORS.length];
  };

  const fontScale = useMemo(() => {
    if (data.length === 0) return () => 20;
    const values = data.map((word) => word.value);
    const min = Math.min(...values);
    const max = Math.max(...values);

    if (min === max || !isFinite(min) || !isFinite(max)) {
      return () => 20;
    }

    return scalePower({
      domain: [min, max],
      range: [20, 80], 
      exponent: 0.5,
    });
  }, [data]);

  return (
    <div className="relative w-full flex flex-col items-center p-8 mt-8 mb-8">
      {title && (
        <span className="text-4xl font-medium text-slate-700 mb-2">
          {title}
        </span>
      )}
      <p className="text-xl text-slate-700 font-medium mb-8">(2-3 Word Phrases)</p>
      <div className="relative w-full max-w-8xl h-[1000px] bg-white p-6">
        <ParentSize>
          {({ width, height }) => {
            if (width < 10 || height < 10) return null;
            return (
              <VisxWordCloud
                words={data}
                width={width}
                height={height}
                fontSize={(w) => fontScale(w.value)}
                font="Playfair Display, serif"
                padding={2}
                spiral="archimedean"
                rotate={0}
                random={() => 0.5}
              >
                {(cloudWords) =>
                  cloudWords.map((w, i) => (
                    <text
                      key={w.text}
                      fill={getCyclicColor(i)}
                      textAnchor="middle"
                      transform={`translate(${w.x}, ${w.y}) rotate(${w.rotate})`}
                      fontSize={w.size}
                      fontFamily={w.font}
                      className="font-semibold transition-all duration-300"
                    >
                      {w.text}
                    </text>
                  ))
                }
              </VisxWordCloud>
            );
          }}
        </ParentSize>
      </div>
    </div>
  );
});
