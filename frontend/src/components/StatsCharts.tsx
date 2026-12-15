// Necessary Libraries
import { memo, useEffect, useMemo, useState } from 'react';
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

// Detects mobile users and formats the screen accordingly
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const updateIsMobile = () => setIsMobile(mediaQuery.matches);
    updateIsMobile();
    mediaQuery.addEventListener('change', updateIsMobile);
    return () => mediaQuery.removeEventListener('change', updateIsMobile);
  }, []);

  return isMobile;
};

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
    <div className="flex flex-col items-center gap-4 bg-white px-4 py-8 mb-12 sm:gap-6 sm:px-6 sm:py-12 md:mb-24 md:py-16">
      <h2 className="text-center text-3xl font-semibold text-slate-800 md:text-5xl">
        Your stats are ready! Take a look!
      </h2>
      <p className="mb-3 text-center text-base sm:text-lg md:mb-6 md:text-2xl" id="stats-ready-header">(Found data from <b>{startDate}</b> to <b>{endDate}</b>)</p>
      <div className="flex flex-wrap justify-center gap-6 w-full max-w-7xl mb-2 sm:mb-0">
        <div className="flex basis-full min-w-0 flex-col items-center rounded-3xl bg-blue-200 p-6 sm:min-w-[280px] sm:flex-1 sm:p-8">
          <span className="mb-3 text-center text-lg font-semibold uppercase tracking-wider text-blue-600 sm:text-2xl">
            Total Videos
          </span>
          <span className="text-8xl font-extrabold text-blue-900 md:text-9xl">
            {totalVideos}
          </span>
        </div>

        <div className="flex basis-full min-w-0 flex-col items-center rounded-3xl bg-purple-200 p-6 sm:min-w-[280px] sm:flex-1 sm:p-8">
          <span className="mb-3 text-center text-lg font-semibold uppercase tracking-wider text-purple-600 sm:text-2xl">
            Identified Channels
          </span>
          <span className="text-8xl font-extrabold text-purple-900 md:text-9xl">
            {totalChannels}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-6 w-full max-w-7xl">
        <div className="flex basis-full min-w-0 flex-col items-center rounded-3xl bg-red-200 p-6 sm:min-w-[280px] sm:flex-1 sm:p-8">
          <span className="mb-3 text-center text-lg font-semibold uppercase tracking-wider text-red-600 sm:text-2xl">
            Hours of Clicked Videos
          </span>
          <span className="text-8xl font-extrabold text-red-900 md:text-9xl">
            {totalHoursWatched}
          </span>
        </div>

        <div className="flex basis-full min-w-0 flex-col items-center rounded-3xl bg-green-200 p-6 sm:min-w-[280px] sm:flex-1 sm:p-8">
          <span className="mb-3 text-center text-lg font-semibold uppercase tracking-wider text-green-600 sm:text-2xl">
            Active Days on YouTube
          </span>
          <span className="text-8xl font-extrabold text-green-900 md:text-9xl">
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
  mobileDataSelection = 'first',
  timeFilter,
  setTimeFilter,
}: {
  title?: string;
  data: BarGraphDatum[];
  showIntervalTabs?: boolean;
  mobileDataSelection?: 'first' | 'last';
  timeFilter?: TimeFilter;
  setTimeFilter?: (filter: TimeFilter) => void;
}) => {
  const isMobile = useIsMobile();
  const chartData = isMobile
    ? (mobileDataSelection === 'last' ? data.slice(-10) : data.slice(0, 10))
    : data;

  const formatTickLabel = (label: string) => {
    const maxLength = isMobile ? 18 : 20;
    return label.length > maxLength ? `${label.substring(0, maxLength)}...` : label;
  };

  return (
    <div className="relative flex flex-col items-center w-full bg-white">
      <span className="mb-2 px-4 text-center text-2xl font-medium text-slate-700 md:text-4xl">
        {title}
      </span>
      {showIntervalTabs && setTimeFilter && timeFilter && (
        <div className="my-2 flex flex-wrap justify-center gap-2 px-3 sm:px-6" role="group" aria-label="Video chart interval">
          {intervals.map((interval) => {
            const isActive = timeFilter === interval;
            return (
              <button
                key={interval}
                type="button"
                aria-pressed={isActive}
                className={`cursor-pointer rounded-lg border px-3 py-1 text-sm font-medium transition-colors md:px-4 md:py-2 ${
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
      <div className="h-[42vh] min-h-[270px] max-h-[380px] w-full max-w-8xl bg-white px-2 sm:px-4 md:h-[70vh] md:max-h-none md:px-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={isMobile
              ? { top: 12, right: 8, left: 0, bottom: 72 }
              : { top: 20, right: 40, left: 20, bottom: 60 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#64748B" />
            <XAxis
              dataKey="label"
              interval="preserveStartEnd"
              tick={{ fill: '#334155', fontSize: 16 }}
              tickLine={false}
              axisLine={true}
              angle={isMobile ? -65 : -45}
              textAnchor="end"
              height={80}
              tickFormatter={formatTickLabel}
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
const renderActiveShape = (props: PieSectorDataItem, isCompact: boolean) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;

  const sin = Math.sin(-RADIAN * (midAngle ?? 0));
  const cos = Math.cos(-RADIAN * (midAngle ?? 0));
  const sx = (cx ?? 0) + ((outerRadius ?? 0) + (isCompact ? 3 : 10)) * cos;
  const sy = (cy ?? 0) + ((outerRadius ?? 0) + (isCompact ? 3 : 10)) * sin;
  const mx = (cx ?? 0) + ((outerRadius ?? 0) + (isCompact ? 8 : 18)) * cos;
  const my = (cy ?? 0) + ((outerRadius ?? 0) + (isCompact ? 8 : 18)) * sin;

  const isBottomHalf = sin >= 0;
  const ex = mx;
  const ey = my + (isBottomHalf ? 1 : -1) * (isCompact ? 5 : 12);
  const textAnchor = cos >= 0 ? 'start' : 'end';
  const chartHeight = (cy ?? 0) * 2;
  const compactEy = Math.max(20, Math.min(chartHeight - 32, ey));
  const labelY = isCompact ? compactEy : ey;
  const sideLabelX = ex + (cos >= 0 ? 1 : -1) * 6;

  return (
    <g>
      <Sector
        cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius}
        startAngle={startAngle} endAngle={endAngle} fill={fill}
      />
      <Sector
        cx={cx} cy={cy} startAngle={startAngle} endAngle={endAngle}
        innerRadius={(outerRadius as number) + 2} outerRadius={(outerRadius as number) + (isCompact ? 5 : 8)} fill={fill}
      />
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} fontSize={isCompact ? 14 : 20} fontWeight={600}>
        {(payload as any).name}
      </text>
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${labelY}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={labelY} r={2} fill={fill} stroke="none" />
      <text x={sideLabelX} y={labelY} textAnchor={textAnchor} fill="#334155" fontSize={isCompact ? 12 : 18} fontWeight={500}>
        {`${value} `}
        <tspan fontSize={isCompact ? 12 : 14}>videos</tspan>
      </text>
      <text x={sideLabelX} y={labelY} dy={isCompact ? 14 : 18} textAnchor={textAnchor} fill="#64748b" fontSize={isCompact ? 12 : 18}>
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
  const isMobile = useIsMobile();

  return (
    <div className="relative flex h-[min(100vw,420px)] min-h-[360px] flex-col items-center bg-white px-2 md:h-svh md:min-h-0">
      <div className="relative flex w-fit max-w-full items-center justify-center gap-3">
        <span className="px-2 text-center text-2xl font-medium text-slate-700 md:text-4xl">
          {title}
        </span>
        {tooltip && (
          <button
            type="button"
            aria-label="About this chart"
            aria-expanded={showTooltip}
            className="relative z-50 flex h-8 w-8 shrink-0 cursor-help items-center justify-center rounded-full bg-slate-300 text-sm font-bold md:h-7 md:w-7"
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setShowTooltip(true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === 'mouse') setShowTooltip(false);
            }}
            onTouchStart={() => setShowTooltip(true)}
          >
            ?
            {showTooltip && (
              <div className="absolute right-0 bottom-full mb-2 hidden w-65 rounded-lg border-2 border-slate-700 p-3 text-center text-sm font-normal md:left-1/2 md:right-auto md:block md:-translate-x-1/2">
                {tooltip}
              </div>
            )}
          </button>
        )}
        {tooltip && showTooltip && (
          <div className="absolute bottom-full left-0 z-50 mb-2 w-full max-w-full rounded-lg border-2 border-slate-700 p-2 text-center text-xs font-normal md:hidden">
            {tooltip}
          </div>
        )}
      </div>
      <div className="min-h-0 w-full flex-1 md:h-svh md:flex-none">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              activeShape={(props: PieSectorDataItem) => renderActiveShape(props, isMobile)}
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={isMobile ? '40%' : '30%'}
              outerRadius={isMobile ? '75%' : '65%'}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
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
    <div className="relative flex min-h-0 flex-col items-center justify-center bg-white px-4 py-8 md:min-h-svh md:px-6 md:py-0">
      <span className="px-2 text-center text-2xl font-medium md:text-4xl">
        {title}
      </span>
      <ol className="mt-4 flex w-full max-w-2xl flex-col gap-3 md:hidden">
        {data.map((item, index) => {
          const medalColors = ['bg-amber-400', 'bg-slate-400', 'bg-amber-700'];
          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 p-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${medalColors[index] ?? 'bg-red-300'}`}>
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 break-words text-sm font-medium text-slate-700">
                {item.label}
              </span>
              <span className="shrink-0 text-right text-sm font-semibold text-slate-800">
                {item.value}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-4 hidden h-[70vh] w-full max-w-8xl md:block">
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
  const isMobile = useIsMobile();

  const getCyclicColor = (index: number) => {
    return CLOUD_COLORS[(index + startOffset) % CLOUD_COLORS.length];
  };

  const fontScale = useMemo(() => {
    if (data.length === 0) return () => isMobile ? 14 : 20;
    const values = data.map((word) => word.value);
    const min = Math.min(...values);
    const max = Math.max(...values);

    if (min === max || !isFinite(min) || !isFinite(max)) {
      return () => isMobile ? 14 : 20;
    }

    return scalePower({
      domain: [min, max],
      range: isMobile ? [14, 48] : [20, 80],
      exponent: 0.5,
    });
  }, [data, isMobile]);

  return (
    <div className="relative mt-8 mb-8 flex w-full flex-col items-center p-4 sm:p-8">
      {title && (
        <span className="mb-2 px-2 text-center text-2xl font-medium text-slate-700 md:text-4xl">
          {title}
        </span>
      )}
      <p className="mb-5 text-center text-base font-medium text-slate-700 sm:text-xl md:mb-8">(2-3 Word Phrases)</p>
      <div className="relative h-[600px] w-full max-w-8xl bg-white p-2 sm:p-6 md:h-[1000px]">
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
