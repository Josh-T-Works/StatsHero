// Necessary Packages
import { useEffect, useRef, useState, useDeferredValue, useMemo, memo } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Sector, type PieSectorDataItem, Cell, LabelList } from 'recharts'
import { Wordcloud as VisxWordCloud } from '@visx/wordcloud'
import { scalePower } from '@visx/scale'
import { ParentSize } from '@visx/responsive'
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import './style.css'
import chartImg from './assets/Chart.png'
import pie1Img from './assets/Pie1.png'
import pie2Img from './assets/Pie2.png'
import wordCloudImg from './assets/WordCloud.png'
import LogoL from './assets/Logo_L.svg'

// Necessary Data Type Declarations
type BarGraphDatum = { label: string; x: number };
type PieGraphDatum = { name: string; value: number; fill: string };
type LeaderboardDatum = { label: string; value: number; startDate?: string };
type WordCloudDatum = { text: string; value: number };

interface YouTubeActivity {
  title?: string;
  titleUrl?: string;
  time?: string;
  parsedTime?: number; // Pre-parsed timestamp for faster filtering
  channelName?: string; 
  details?: any; 
  duration?: number;
  publish_date?: string;
  category_id?: number;
}

interface VideoMetadata extends YouTubeActivity {
  id: string;
}

// Stop words to exclude from the word cloud (except for trigrams)
const TITLE_STOP_WORDS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'each', 'every', 'all', 'both', 
  'some', 'any', 'few', 'more', 'most', 'other', 'another', 'such', 'no', 'nor',
  'and', 'or', 'but', 'if', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 
  'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 
  'again', 'further', 'then', 'once', 'so', 'than', 'too', 'very', 'i', 'me', 'my', 'myself', 
  'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'yourself', 'yourselves', 'he', 
  'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 
  'their', 'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'whose', 'am', 'is', 'are', 'was', 
  'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'would', 
  'should', 'could', 'ought', 'can', 'will', 'shall', 'may', 'might', 'must', 'im', 'youre', 'hes', 
  'shes', 'its', 'were', 'theyre', 'ive', 'youve', 'weve', 'theyve', 'id', 'youd', 'hed', 'shed', 'wed', 
  'theyd', 'ill', 'youll', 'hell', 'shell', 'well', 'theyll', 'isnt', 'arent', 'wasnt', 'werent', 
  'hasnt', 'havent', 'hadnt', 'doesnt', 'dont', 'didnt', 'wont', 'wouldnt', 'shant', 'shouldnt', 
  'cant', 'cannot', 'couldnt', 'mustnt', 'lets', 'thats', 'whos', 'whats', 'heres', 'theres', 'whens', 
  'wheres', 'whys', 'hows', 'here', 'there', 'when', 'where', 'why', 'how', 'just', 'now', 'also', 
  'really', 'even', 'much', 'still', 'never', 'always', 'ever', 'get', 'got', 'getting', 'make', 'made', 
  'making', 'go', 'goes', 'going', 'gone', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'take', 'took', 
  'taken', 'come', 'came', 'say', 'said', 'like', 'new', 'one', 'two', 'play', 'video', 'videos', 'official', 
  'episode', 'episodes', 'ep', 'part', 'pt', 'full', 'hd', 'live', 'stream', 'streamed', 'vs', 'versus', 'ft', 
  'feat', 'featuring', 'shorts', 'short', 'clip', 'clips', 'season', 'vol', 'volume', 'remix', 'edition', 
  'audio', 'lyric', 'lyrics', 'visualizer', 'extended', 'uncut', 'reupload', 'premiere', 'special', 'preview', 
  'youtube', 'watch', 'watched', 'deleted', 'removed', '4k', '1080p', '1080', 'hdr', 'fyp', 'day', 'foryou',
  'try', 'not', 'year', 'first'
]);

// Only errors of this type will be shown directly to the user
class UserFriendlyError extends Error {}

// Takeout Worker File Processing
type TakeoutWorkerMessage =
  | { type: 'progress'; message: string }
  | { type: 'result'; data: YouTubeActivity[] }
  | { type: 'error'; message: string };

const parseTakeoutInWorker = (
  file: File,
  onProgress: (message: string) => void,
): Promise<YouTubeActivity[]> => new Promise((resolve, reject) => {
  const worker = new Worker(new URL('./takeout-parser.worker.ts', import.meta.url), { type: 'module' });

  worker.onmessage = (event: MessageEvent<TakeoutWorkerMessage>) => {
    const message = event.data;
    if (message.type === 'progress') {
      onProgress(message.message);
    } else {
      worker.terminate();
      if (message.type === 'error') reject(new UserFriendlyError(message.message));
      else resolve(message.data);
    }
  };
  worker.onerror = (event) => {
    console.error('Worker error:', event);
    worker.terminate();
    reject(new UserFriendlyError('Something went wrong while reading your file. Please refresh the page and try again.'));
  };
  worker.postMessage({ file });
});

// Delay to prevent malicious overloads
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Quick Filter Labels & Function
const quickFilters = [
  { label: 'All Data (Default)' },
  { label: 'Last Week', amount: 1, unit: 'week' },
  { label: 'Last 2 Weeks', amount: 2, unit: 'week' },
  { label: 'Last Month', amount: 1, unit: 'month' },
  { label: 'Last 3 Months', amount: 3, unit: 'month' },
  { label: 'Last 6 Months', amount: 6, unit: 'month' },
  { label: 'Last Year', amount: 1, unit: 'year' },
  { label: 'Last 2 Years', amount: 2, unit: 'year' },
  { label: 'Last 3 Years', amount: 3, unit: 'year' },
] as const;

type QuickFilter = (typeof quickFilters)[number];
const rangeDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

const getQuickFilterRange = (filter: QuickFilter): DateRange | undefined => {
  if (!('amount' in filter)) return undefined;

  const to = new Date();
  to.setHours(0, 0, 0, 0);
  const from = new Date(to);

  if (filter.unit === 'week') {
    const days = filter.amount * 7;
    from.setDate(from.getDate() - days);
  } else {
    const dayOfMonth = from.getDate();
    from.setDate(1);
    if (filter.unit === 'month') {
      from.setMonth(from.getMonth() - filter.amount);
    } else {
      from.setFullYear(from.getFullYear() - filter.amount);
    }
    const lastDayOfMonth = new Date(from.getFullYear(), from.getMonth() + 1, 0).getDate();
    from.setDate(Math.min(dayOfMonth, lastDayOfMonth));
  }

  return { from, to };
};

// Intro Stickers Section
const IntroStickers = ({ 
  totalVideos, 
  totalChannels, 
  totalHoursWatched,
  totalActiveDays,
  startDate,
  endDate
}: { 
  totalVideos: number; 
  totalChannels: number; 
  totalHoursWatched: number; 
  totalActiveDays: number;
  startDate: string;
  endDate: string;
}) => {
  return (
    <div className="relative min-h-[80svh] bg-white flex flex-col justify-center items-center py-16 px-6 gap-6 mb-24">
      <h2 className="text-5xl font-semibold text-slate-800">
        Your stats are ready! Take a look!
      </h2>      
      <p className="text-2xl mb-6" id="stats-ready-header">(Found data from <b>{startDate}</b> to <b>{endDate}</b>)</p>
      <div className="flex flex-wrap justify-center gap-6 w-full max-w-7xl">
        <div className="flex-1 min-w-[280px] bg-blue-200 rounded-3xl p-8 flex flex-col items-center">
          <span className="text-blue-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Total Videos
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-blue-900">
            {totalVideos}
          </span>
        </div>
        
        <div className="flex-1 min-w-[280px] bg-purple-200 rounded-3xl p-8 flex flex-col items-center">
          <span className="text-purple-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Total Channels
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-purple-900">
            {totalChannels}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-6 w-full max-w-7xl">
        <div className="flex-1 min-w-[280px] bg-red-200 rounded-3xl p-8 flex flex-col items-center">
          <span className="text-red-600 font-semibold uppercase tracking-wider text-2xl mb-3">
            Total Hours of Videos
          </span>
          <span className="text-6xl md:text-9xl font-extrabold text-red-900">
            {totalHoursWatched}
          </span>
        </div>
        
        <div className="flex-1 min-w-[280px] bg-green-200 rounded-3xl p-8 flex flex-col items-center">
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

// Bar Chart Object
const intervals: TimeFilter[] = ['By Day', 'By Week', 'By Month', 'By Year'];
type TimeFilter = 'By Day' | 'By Week' | 'By Month' | 'By Year';
const BarGraph = memo(({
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
    <div className="relative flex w-full flex-col items-center justify-center bg-white">
      <span className="mb-2 text-4xl font-medium text-slate-700">
        {title}
      </span>
      {showIntervalTabs && setTimeFilter && timeFilter && (
        <div className="my-2 flex flex-wrap justify-center gap-2 px-6" role="group" aria-label="Video chart interval">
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
      <div className="h-[70vh] w-full max-w-8xl bg-white px-4 pb-2 pt-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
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
              contentStyle={{ borderRadius: '8px', border: 'none', fontSize: 18, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
            <Bar dataKey="x" name="Videos Watched" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

// Pie Chart Shape & Label Rendering
const renderActiveShape = (props: PieSectorDataItem) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  
  const sin = Math.sin(-RADIAN * (midAngle ?? 0));
  const cos = Math.cos(-RADIAN * (midAngle ?? 0));
  const sx = (cx ?? 0) + ((outerRadius ?? 0) + 10) * cos;
  const sy = (cy ?? 0) + ((outerRadius ?? 0) + 10) * sin;
  const mx = (cx ?? 0) + ((outerRadius ?? 0) + 18) * cos;
  const my = (cy ?? 0) + ((outerRadius ?? 0) + 18) * sin;

  
  const isBottomHalf =  sin >= 0;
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
        <tspan className="text-sm">views</tspan>
      </text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 6} y={ey} dy={18} textAnchor={textAnchor} fill="#64748b" className="text-lg">
        {`(${((percent ?? 0) * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};

// Pie Chart Object
const PieGraph = memo(({
  title,
  data,
  tooltip,
}: {
  title?: string;
  data: PieGraphDatum[];
  tooltip?: string;
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-white px-2">
      <div className="flex items-center justify-center gap-3">
        <span className="text-center text-4xl font-medium text-slate-700">
          {title}
        </span>
        {tooltip && (
          <button
            type="button"
            className="relative z-50 flex cursor-help items-center justify-center rounded-full w-7 h-7 bg-slate-300 text-sm font-bold text-slate-600"
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            onClick={() => setShowTooltip(!showTooltip)}
          >
            ?
            {showTooltip && (
              <div className="pointer-events-none absolute bottom-full left-1/2 mb-2 w-60 -translate-x-1/2 rounded-lg bg-red-500 p-3 text-center text-sm font-normal leading-tight text-white shadow-lg">
                {tooltip}
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-red-500"></div>
              </div>
            )}
          </button>
        )}
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            activeIndex={activeIndex}
            activeShape={renderActiveShape}
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="30%"
            outerRadius="65%"
            dataKey="value"
            startAngle={90}
            endAngle={-270}
            onMouseEnter={onPieEnter}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
});

// Leaderboard Object
const LeaderboardChart = memo(({
  title,
  data,
}: {
  title?: string;
  data: LeaderboardDatum[];
}) => {
  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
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
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
              labelStyle={{
                color: '#475569', 
                fontWeight: 600,
                fontSize: 18
              }}
              itemStyle={{
                color: '#334155', 
                fontWeight: 600,
                fontSize: 18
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
              {data.map((entry, index) => {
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

// Word Cloud Object
const WordCloudChart = memo(({
  title,
  data,
}: {
  title?: string;
  data: WordCloudDatum[];
  maxWords?: number;
}) => {

  const CLOUD_COLORS = [
  '#FF1744', '#FF9100', '#e0cf13', '#00E676', '#00E5FF', '#2979FF', '#651FFF', '#ff04c5',
  '#D50000', '#FF6D00', '#FFD600', '#00C853', '#00B8D4', '#2962FF', '#6200EA', '#ea3bb8',
  '#F44336', '#FF9800', '#e9d837', '#4CAF50', '#00BCD4', '#2196F3', '#9C27B0', '#eb5cda',
  '#EF5350', '#FFA726', '#e9d736', '#66BB6A', '#26C6DA', '#42A5F5', '#AB47BC', '#d306be',
  '#E53935', '#FB8C00', '#FDD835', '#43A047', '#00ACC1', '#1E88E5', '#8E24AA', '#f83edf',
  '#FF0040', '#FF7F00', '#e4c309', '#33FF33', '#00c6c6', '#0000FF', '#8B00FF', '#d500d5'
  ];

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
      exponent: 0.5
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

//////////////////////////// Start of App ////////////////////////////
function App() {
  // File Name State
  const [selectedFilename, setSelectedFilename] = useState('');

  // Parsed Data State
  const [parsedData, setParsedData] = useState<YouTubeActivity[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [processingPercent, setProcessingPercent] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Interval Filter State
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('By Day');

  // Help Popup State
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const helpCloseRef = useRef<HTMLButtonElement>(null);

// Settings Popup States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const settingsCloseRef = useRef<HTMLButtonElement>(null);
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>();
  const [activeQuickFilter, setActiveQuickFilter] = useState<QuickFilter['label'] | undefined>('All Data (Default)');
  const [excludeMusic, setExcludeMusic] = useState<boolean>(true);
  const [excludeShorts, setExcludeShorts] = useState<boolean>(false);
  const [excludeLong, setExcludeLong] = useState<boolean>(false);
  const [excludeRepeats, setExcludeRepeats] = useState<boolean>(false);

  // Deferred Filter States for Performance
  const deferredSelectedRange = useDeferredValue(selectedRange);
  const deferredExcludeMusic = useDeferredValue(excludeMusic);
  const deferredExcludeShorts = useDeferredValue(excludeShorts);
  const deferredExcludeLong = useDeferredValue(excludeLong);
  const deferredExcludeRepeats = useDeferredValue(excludeRepeats);

  // Help Popup Use Effect
  useEffect(() => {
    if (isHelpOpen) helpCloseRef.current?.focus();
  }, [isHelpOpen]);

  const closeHelpModal = () => {
    setIsHelpOpen(false);
    helpButtonRef.current?.focus();
  };

  // Settings Popup Use Effect
  useEffect(() => {
    if (isSettingsOpen) settingsCloseRef.current?.focus();
  }, [isSettingsOpen]);

  const closeSettingsModal = () => {
    setIsSettingsOpen(false);
    settingsButtonRef.current?.focus();
  };

  // File Upload Function
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate File Size (250MB limit)
    if (file.size > 250 * 1024 * 1024) {
      setUploadError("File is too large. Please upload a file under 250MB.");
      return;
    }

    // Validate File Type
    if (file.type !== "application/json" && !file.name.endsWith(".json")) {
      setUploadError("Unsupported file type. Please upload a valid MyActivity.json file.");
      return; // Exit immediately
    }

    setIsParsing(true);
    setProcessingPercent(0);
    setUploadError(null);
    setParsedData([]);

    try {
      if (file.size === 0) {
        throw new UserFriendlyError('This file is empty. Please upload a valid MyActivity.json file.');
      }

      const rawData = await parseTakeoutInWorker(file, () => setProcessingPercent(0));

      // Filtering out non-watch history and invalid/malicious video IDs
      const validIdRegex = /^[a-zA-Z0-9_-]{11}$/;

      const extractedData = rawData.filter(item => {
        // Must start with "Watched "
        if (!item.title || !item.title.startsWith("Watched ")) return false;
        if (typeof item.titleUrl !== 'string') return false;

        // Extract ID
        let id = null;
        if (item.titleUrl.includes('watch?v=')) {
          id = item.titleUrl.split('watch?v=')[1].substring(0, 11);
        } else if (item.titleUrl.includes('/shorts/')) {
          const parts = item.titleUrl.split('/shorts/');
          id = parts[1] ? parts[1].substring(0, 11) : null;
        }

        // Only keep the item if it successfully produces an 11-character alphanumeric ID
        return id && validIdRegex.test(id);
      });

      if (extractedData.length === 0) {
        throw new UserFriendlyError(
          'No valid YouTube watch history was found. Please upload a valid MyActivity.json file.'
        );
      }

      const uniqueIds = new Set<string>();

      extractedData.forEach(video => {
        if (!video.titleUrl || !video.title || video.details) return;

        let id = null;
        if (video.titleUrl.includes('watch?v=')) {
          id = video.titleUrl.split('watch?v=')[1].substring(0, 11);
        } else if (video.titleUrl.includes('/shorts/')) {
          const parts = video.titleUrl.split('/shorts/');
          id = parts[1] ? parts[1].substring(0, 11) : null;
        }

        if (id && validIdRegex.test(id)) uniqueIds.add(id);
      });

      // Calls Supabase to find data for duplicate videos
      let metadata: VideoMetadata[] = [];
      if (uniqueIds.size > 0) {
        const apiBaseUrl = (import.meta.env.VITE_API_URL
          || (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin)).replace(/\/+$/, '');

        const idsArray = Array.from(uniqueIds);
        const CHUNK_SIZE = 2500;
        const chunks = [];

        for (let i = 0; i < idsArray.length; i += CHUNK_SIZE) chunks.push(idsArray.slice(i, i + CHUNK_SIZE));

        let processedCount = 0;

        for (let i = 0; i < chunks.length; i += 3) {
          const concurrentChunks = chunks.slice(i, i + 3);
          const chunkPromises = concurrentChunks.map(async (chunk) => {
            const controller = new AbortController();
            const timeoutId = window.setTimeout(() => controller.abort(), 5 * 60 * 1000); // 5 minutes before timeout

            try {
              const response = await fetch(`${apiBaseUrl}/api/metadata`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-App-Token': import.meta.env.VITE_APP_SECRET_TOKEN
                },
                body: JSON.stringify({ video_ids: chunk }),
                signal: controller.signal,
              });
              if (!response.ok) {
                if (response.status === 429) {
                  throw new UserFriendlyError('Too many requests right now. Please wait a moment and try again.');
                }
                if (response.status >= 500) {
                  throw new UserFriendlyError('Servers are temporarily unavailable. Please wait a moment and try again.');
                }
                throw new UserFriendlyError('Failed to load video details. Please wait a moment and try again.');
              }
              const body = await response.json() as { metadata?: unknown };
              return (Array.isArray(body.metadata) ? body.metadata : []) as VideoMetadata[];
            } catch (err) {
              if (err instanceof UserFriendlyError) throw err;
              if (err instanceof DOMException && err.name === 'AbortError') {
                throw new UserFriendlyError('Your session has timed out. Please check your connection and try again.');
              }
              throw new UserFriendlyError('Could not connect to servers. Please check your connection and try again.');
            } finally {
              window.clearTimeout(timeoutId);
            }
          });

          const results = await Promise.all(chunkPromises);
          results.forEach(res => metadata.push(...res));
          processedCount += concurrentChunks.reduce((acc, c) => acc + c.length, 0);
          setProcessingPercent(Math.floor((processedCount / idsArray.length) * 100));

          // Throttles the loop to a maximum of ~6 requests per second
          await delay(500);
        }
      }

      // Merge parser data with Supabase data
      const metadataMap = new Map(metadata.map((item) => [item.id, item]));
      const mergedData = extractedData.map(video => {
        let id = null;
        if (video.titleUrl && video.titleUrl.includes('watch?v=')) {
          id = video.titleUrl.split('watch?v=')[1].substring(0, 11);
        } else if (video.titleUrl && video.titleUrl.includes('/shorts/')) {
          const parts = video.titleUrl.split('/shorts/');
          id = parts[1] ? parts[1].substring(0, 11) : null;
        }

        const meta = id ? metadataMap.get(id) : null;
        return {
          ...video,
          parsedTime: video.time ? Date.parse(video.time) : undefined, // Calculate numerical timestamp once
          duration: meta?.duration,
          publish_date: meta?.publish_date,
          category_id: meta?.category_id,
        };
      });

      // Sort chronologically just once here
      mergedData.sort((a, b) => {
        const timeA = a.parsedTime ?? 0;
        const timeB = b.parsedTime ?? 0;
        return timeA - timeB;
      });

      setParsedData(mergedData);

    } catch (error) {
      console.error("Error processing file:", error);
      setUploadError(
        error instanceof UserFriendlyError
          ? error.message
          : 'Something went wrong while processing your file. Please refresh the page and try again.'
      );
    } finally {
      setTimeout(() => {
        setIsParsing(false);
        setTimeout(() => {
          document.getElementById('stats-ready-header')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    }
  };


  // Custom Settings Functionality
  const filteredData = useMemo(() => {
    let data = parsedData;
    
    if (deferredSelectedRange?.from && deferredSelectedRange?.to) {
      const start = deferredSelectedRange.from.getTime();
      const end = new Date(deferredSelectedRange.to).setHours(23, 59, 59, 999);
      data = data.filter(video => {
        if (video.parsedTime === undefined) return false;
        return !isNaN(video.parsedTime) && video.parsedTime >= start && video.parsedTime <= end;
      });
    }

    if (deferredExcludeMusic) {
      data = data.filter(video => {
        if (video.category_id === 10) return false;
        const titleLower = (video.title || "").normalize('NFKD').toLowerCase() || "";
        const isMusicTitle = /\b(audio|lyrics|mv|ost|soundtrack|music|theme|playlist|pop|song|album|cover|remix|concert|instrumental|acoustic|lofi|beats|karaoke|ep|vocal)\b/.test(titleLower);
        if (isMusicTitle) return false;
        return true;
      });
    }

    if (deferredExcludeShorts) {
      data = data.filter(video => {
        if (video.duration !== undefined && video.duration <= 180) return false;
        return true;
      });
    }

    if (deferredExcludeLong) {
      data = data.filter(video => {
        if (video.duration !== undefined && video.duration >= 3600) return false;
        else return true;
      });
    }

    if (deferredExcludeRepeats) {
      // Sort using the pre-calculated numerical timestamp
      const chronologicalData = [...data].sort((a, b) => {
        const timeA = a.parsedTime ?? 0;
        const timeB = b.parsedTime ?? 0;
        return timeA - timeB;
      });

      const seenVideos = new Map<string, number>(); 
      const validSet = new Set<YouTubeActivity>();

      for (let i = 0; i < chronologicalData.length; i++) {
        const video = chronologicalData[i];
        
        if (!video.titleUrl || video.parsedTime === undefined || isNaN(video.parsedTime)) {
          validSet.add(video);
          continue;
        }

        const time = video.parsedTime;
        const lastSeen = seenVideos.get(video.titleUrl);
        if (lastSeen && (time - lastSeen) < 604800000) continue; 

        seenVideos.set(video.titleUrl, time);
        validSet.add(video);
      }

      data = data.filter(video => validSet.has(video));
    }

    return data;
  }, [
    parsedData, 
    deferredSelectedRange, 
    deferredExcludeMusic, 
    deferredExcludeShorts, 
    deferredExcludeLong, 
    deferredExcludeRepeats
  ]);

  // Functions to only allow the random weeks and months selected to have videos
  const weeksWithVideos = useMemo(() => {
    const map = new Map<number, { from: Date; to: Date }>();
    for (let i = 0; i < parsedData.length; i++) {
      const video = parsedData[i];
      if (!video.time) continue;
      const ms = Date.parse(video.time);
      if (isNaN(ms)) continue;
      const d = new Date(ms);
      const from = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay(), 0, 0, 0, 0);
      const key = from.getTime();
      if (!map.has(key)) {
        const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6, 0, 0, 0, 0);
        map.set(key, { from, to });
      }
    }
    return Array.from(map.values());
  }, [parsedData]);

  const monthsWithVideos = useMemo(() => {
    const map = new Map<number, { from: Date; to: Date }>();
    for (let i = 0; i < parsedData.length; i++) {
      const video = parsedData[i];
      if (!video.time) continue;
      const ms = Date.parse(video.time);
      if (isNaN(ms)) continue;
      const d = new Date(ms);
      const from = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
      const key = from.getTime();
      if (!map.has(key)) {
        const to = new Date(d.getFullYear(), d.getMonth() + 1, 0, 0, 0, 0);
        map.set(key, { from, to });
      }
    }
    return Array.from(map.values());
  }, [parsedData]);

  // Random Week Function
  const handleRandomWeek = () => {
    if (weeksWithVideos.length === 0) return;
    let randomIndex = Math.floor(Math.random() * weeksWithVideos.length);
    if (weeksWithVideos.length > 1 && selectedRange?.from) {
      if (weeksWithVideos[randomIndex].from.getTime() === selectedRange.from.getTime()) {
        randomIndex = (randomIndex + 1) % weeksWithVideos.length;
      }
    }
    setSelectedRange(weeksWithVideos[randomIndex]);
    setActiveQuickFilter('Random Week' as any);
  };

  // Random Month Function
  const handleRandomMonth = () => {
    if (monthsWithVideos.length === 0) return;
    let randomIndex = Math.floor(Math.random() * monthsWithVideos.length);
    if (monthsWithVideos.length > 1 && selectedRange?.from) {
      if (monthsWithVideos[randomIndex].from.getTime() === selectedRange.from.getTime()) {
        randomIndex = (randomIndex + 1) % monthsWithVideos.length;
      }
    }
    setSelectedRange(monthsWithVideos[randomIndex]);
    setActiveQuickFilter('Random Month' as any);
  };

  // Intro Stickers Functions
  const { startDate, endDate } = useMemo(() => {
    const validDates = filteredData
      .map(d => d.parsedTime)
      .filter((t): t is number => t !== undefined && !isNaN(t));

    if (validDates.length === 0) return { startDate: 'N/A', endDate: 'N/A' };

    const formatOptions: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' };
    return { 
      startDate: new Date(validDates[0]).toLocaleDateString('en-US', formatOptions), 
      endDate: new Date(validDates[validDates.length - 1]).toLocaleDateString('en-US', formatOptions) 
    };
  }, [filteredData]);

  const uniqueChannels = useMemo(() => {
    const channels = new Set<string>();
    for (const video of filteredData) {
      if (video.channelName) channels.add(video.channelName);
    }
    return channels;
  }, [filteredData]);

  const totalHoursWatched = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return 0;
    const totalSeconds = filteredData.reduce((acc, video) => acc + (video.duration || 0), 0);
    return Math.round(totalSeconds / 3600);
  }, [filteredData]);

  const totalActiveDays = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return 0;
    
    const uniqueDays = new Set<string>();
    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.time) continue;

      const ms = Date.parse(video.time);
      if (isNaN(ms)) continue;

      const d = new Date(ms);
      const dateString = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      uniqueDays.add(dateString);
    }

    return uniqueDays.size;
  }, [filteredData]);

  // Bar Chart Functions
  const chartData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];

    const groupedData = new Map<number, number>(); 
    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.time) continue;

      const ms = Date.parse(video.time);
      if (isNaN(ms)) continue;

      const d = new Date(ms);
      let bucketTime = 0;

      switch (timeFilter) {
        case 'By Day':
          bucketTime = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
          break;
        case 'By Week':
          const dayOfWeek = d.getDay();
          bucketTime = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayOfWeek).getTime();
          break;
        case 'By Month':
          bucketTime = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
          break;
        case 'By Year':
          bucketTime = new Date(d.getFullYear(), 0, 1).getTime();
          break;
      }
      groupedData.set(bucketTime, (groupedData.get(bucketTime) || 0) + 1);
    }

    const sortedBuckets = Array.from(groupedData.entries())
      .sort((a, b) => a[0] - b[0]) 
      .slice(-16);                 

    return sortedBuckets.map(([timestamp, count]) => {
      const date = new Date(timestamp);
      let label = '';
      switch (timeFilter) {
        case 'By Day':
          label = date.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
          break;
        case 'By Week':
          label = `Week of ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
          break;
        case 'By Month':
          label = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
          break;
        case 'By Year':
          label = date.getFullYear().toString();
          break;
      }
      return { label, x: count };
    });
  }, [filteredData, timeFilter]);

  // Fun Fact #1
  const highestWatchDay = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return null;

    const dailyCounts = new Map<number, number>();
    let maxCount = 0;
    let maxTimestamp = 0;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.time) continue;

      const ms = Date.parse(video.time);
      if (isNaN(ms)) continue;

      const d = new Date(ms);
      const bucketTime = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const currentCount = (dailyCounts.get(bucketTime) || 0) + 1;
      
      dailyCounts.set(bucketTime, currentCount);
      if (currentCount > maxCount) {
        maxCount = currentCount;
        maxTimestamp = bucketTime;
      }
    }

    if (maxCount === 0) return null;
    const formattedDate = new Date(maxTimestamp).toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    });

    return { count: maxCount, date: formattedDate };
  }, [filteredData]); 

  // Fun Fact #2
  const channelMetrics = useMemo(() => {
    if (!filteredData || filteredData.length === 0) {
      return { chartData: [], fiftyPercent: 0 };
    }

    const channelCounts = new Map<string, number>();
    let totalVideosWithChannels = 0;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      const channelName = video.channelName;
      if (!channelName) continue; 
      channelCounts.set(channelName, (channelCounts.get(channelName) || 0) + 1);
      totalVideosWithChannels++;
    }

    const sortedChannels = Array.from(channelCounts.entries()).sort((a, b) => b[1] - a[1]); 
    const fiftyPercentThreshold = totalVideosWithChannels / 2;
    let runningSum = 0;
    let fiftyPercent = 0;

    for (let i = 0; i < sortedChannels.length; i++) {
      runningSum += sortedChannels[i][1];
      fiftyPercent++;
      if (runningSum >= fiftyPercentThreshold) break;
    }

    const chartData = sortedChannels.slice(0, 16).map(([channelName, count]) => ({
      label: channelName,
      x: count,
    }));

    return { chartData, fiftyPercent };
  }, [filteredData]);
    const channelPercent = ((channelMetrics.fiftyPercent / uniqueChannels.size) * 100).toFixed(1);

  // Pie Chart Functions
  // Time of Day Pie Chart
  const pieTimeData = useMemo(() => {
    const timeSlots = [
      { name: '12:00am - 3:00am', fill: '#111827', value: 0 }, 
      { name: '3:00am - 6:00am',  fill: '#3b0764', value: 0 }, 
      { name: '6:00am - 9:00am',  fill: '#f97316', value: 0 }, 
      { name: '9:00am - 12:00pm', fill: '#7dd3fc', value: 0 }, 
      { name: '12:00pm - 3:00pm', fill: '#0ea5e9', value: 0 }, 
      { name: '3:00pm - 6:00pm',  fill: '#fbbf24', value: 0 }, 
      { name: '6:00pm - 9:00pm',  fill: '#ff1956', value: 0 }, 
      { name: '9:00pm - 12:00am', fill: '#252568', value: 0 }, 
    ];

    if (!filteredData || filteredData.length === 0) return timeSlots;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.time) continue;

      const ms = Date.parse(video.time);
      if (isNaN(ms)) continue;

      const hour = new Date(ms).getHours(); 
      const bucketIndex = Math.floor(hour / 3);
      timeSlots[bucketIndex].value += 1;
    }

    return timeSlots.filter(slot => slot.value > 0);
  }, [filteredData]);

  // Video Length Pie Chart
  const videoLengthData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const buckets = {
      '<2 minutes': 0, '2-5 minutes': 0, '5-10 minutes': 0, '10-20 minutes': 0,
      '20-40 minutes': 0, '40-60 minutes': 0, '1-2 hours': 0, '2+ hours': 0,
    };
    filteredData.forEach(video => {
      if (video.duration == null) return;
      const minutes = video.duration / 60; 
      if (minutes < 2) buckets['<2 minutes']++;
      else if (minutes < 5) buckets['2-5 minutes']++;
      else if (minutes < 10) buckets['5-10 minutes']++;
      else if (minutes < 20) buckets['10-20 minutes']++;
      else if (minutes < 40) buckets['20-40 minutes']++;
      else if (minutes < 60) buckets['40-60 minutes']++;
      else if (minutes < 120) buckets['1-2 hours']++;
      else buckets['2+ hours']++;
    });
    
    const labels = ['<2 minutes', '2-5 minutes', '5-10 minutes', '10-20 minutes', '20-40 minutes', '40-60 minutes', '1-2 hours', '2+ hours'];
    const colors = ['#16a34a', '#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444', '#b91c1c', '#7f1d1d'];
    
    return labels
      .map((name, i) => ({ name, value: buckets[name as keyof typeof buckets], fill: colors[i] }))
      .filter(d => d.value > 0);
  }, [filteredData]);

  // Video Publish Date Pie Chart
  const publishDateData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const buckets = {
      '<1 day old': 0, '1-7 days old': 0, '1-4 weeks old': 0, '1-6 months old': 0,
      '6-12 months old': 0, '1-5 years old': 0, '5-10 years old': 0, '10+ years old': 0,
    };
    
    filteredData.forEach(video => {
      if (!video.publish_date || !video.time) return;
      const pubDate = new Date(video.publish_date).getTime();
      const watchDate = new Date(video.time).getTime();
      if (isNaN(pubDate) || isNaN(watchDate) || watchDate < pubDate) return;
      
      const diffDays = (watchDate - pubDate) / (1000 * 60 * 60 * 24);
      if (diffDays < 1) buckets['<1 day old']++;
      else if (diffDays < 7) buckets['1-7 days old']++;
      else if (diffDays < 28) buckets['1-4 weeks old']++;
      else if (diffDays < 182) buckets['1-6 months old']++;
      else if (diffDays < 365) buckets['6-12 months old']++;
      else if (diffDays < 1825) buckets['1-5 years old']++;
      else if (diffDays < 3650) buckets['5-10 years old']++;
      else buckets['10+ years old']++;
    });
    
    const labels = ['<1 day old', '1-7 days old', '1-4 weeks old', '1-6 months old', '6-12 months old', '1-5 years old', '5-10 years old', '10+ years old'];
    const colors = ['#fd0000', '#fd5900', '#ff9100', '#00d2d2', '#00a5d2', '#0074d2', '#003cd2', '#0013a6'];

    return labels
      .map((name, i) => ({ name, value: buckets[name as keyof typeof buckets], fill: colors[i] }))
      .filter(d => d.value > 0);
  }, [filteredData]);

  // YouTube Category Pie Chart
  const categoryPieData: PieGraphDatum[] = useMemo(() => {
    const YOUTUBE_CATEGORY_MAP: Record<number, string> = {
      1: 'Film & Animation', 2: 'Autos & Vehicles', 10: 'Music', 15: 'Pets & Animals',
      17: 'Sports', 19: 'Travel & Events', 20: 'Gaming', 22: 'People & Blogs',
      23: 'Comedy', 24: 'Entertainment', 25: 'News & Politics', 26: 'Howto & Style',
      27: 'Education', 28: 'Science & Technology', 29: 'Nonprofits & Activism'
    };
    const RAINBOW_COLORS = [
      '#a200ff', '#3300ff', '#009dff', '#20c100', '#FFD600', '#ff7300', '#ff0000', '#ff00ea'
    ];

    if (!filteredData || filteredData.length === 0) return [];
    const counts = new Map<string, number>();
    filteredData.forEach(video => {
      if (video.category_id == null) return;

      const catName = YOUTUBE_CATEGORY_MAP[video.category_id];
      if (!catName) return; 

      counts.set(catName, (counts.get(catName) || 0) + 1);
    });
    
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], index) => ({
        name,
        value,
        fill: RAINBOW_COLORS[index % RAINBOW_COLORS.length],
      }));
  }, [filteredData]);

  // Leaderboard Functions
  // Most Watched Videos Leaderboard 
  const topVideosData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const videoCounts = new Map<string, { count: number; title: string; channel: string }>();

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.title || !video.titleUrl) continue;
      let cleanTitle = video.title;
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      } else continue;

      if (
        cleanTitle.startsWith("http://") || 
        cleanTitle.startsWith("https://")
      ) continue;

      let videoId = video.titleUrl;
      const vIndex = video.titleUrl.indexOf('v=');
      
      if (vIndex !== -1) {
        const end = video.titleUrl.indexOf('&', vIndex);
        videoId = end !== -1 
          ? video.titleUrl.substring(vIndex + 2, end) 
          : video.titleUrl.substring(vIndex + 2);
      } else if (video.titleUrl.includes('/shorts/')) {
        const shortsIndex = video.titleUrl.indexOf('/shorts/') + 8;
        const end = video.titleUrl.indexOf('?', shortsIndex);
        videoId = end !== -1 
          ? video.titleUrl.substring(shortsIndex, end) 
          : video.titleUrl.substring(shortsIndex);
      }

      const channelName = video.channelName || "Unknown Channel";
      const existing = videoCounts.get(videoId);
      if (existing) {
        existing.count += 1;
      } else {
        videoCounts.set(videoId, { count: 1, title: cleanTitle, channel: channelName });
      }
    }
    
    return Array.from(videoCounts.entries())
      .sort((a, b) => b[1].count - a[1].count) 
      .slice(0, 10)
      .map(([id, data]) => ({
        label: data.title,
        value: data.count,
        desc: `by ${data.channel}`
      }));
  }, [filteredData]);

  // Longest Binges Leaderboard
  const longestBingeData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];

    const channelStreaks = new Map<string, { maxStreak: number; desc: string; startTitle: string }>();

    let currentChannel: string | null = null;
    let currentStreak = 0;
    let currentStartDate: string | null = null;
    let currentStartTitle: string | null = null;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      const channelName = video.channelName;
      const isAd = !!video.details || !channelName || channelName === "Unknown Channel" || channelName.trim() === "";

      if (isAd) continue; 
      
      let cleanTitle = video.title || "Unknown Video";
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      }

      if (channelName === currentChannel) {
        currentStreak += 1;
      } else {
        if (currentChannel && currentStreak > 0) {
          const existing = channelStreaks.get(currentChannel);
          if (!existing || currentStreak > existing.maxStreak) {
            channelStreaks.set(currentChannel, { 
              maxStreak: currentStreak, 
              desc: currentStartDate || '',
              startTitle: currentStartTitle || ''
            });
          }
        }
        currentChannel = channelName;
        currentStreak = 1;
        currentStartDate = video.time || null; 
        currentStartTitle = cleanTitle;        
      }
    }

    if (currentChannel && currentStreak > 0) {
      const existing = channelStreaks.get(currentChannel);
      if (!existing || currentStreak > existing.maxStreak) {
        channelStreaks.set(currentChannel, { 
          maxStreak: currentStreak, 
          desc: currentStartDate || '',
          startTitle: currentStartTitle || ''
        });
      }
    }

    return Array.from(channelStreaks.entries())
    .sort((a, b) => b[1].maxStreak - a[1].maxStreak) 
    .slice(0, 10)
    .map(([channel, data]) => {
      let dateString = "";
      if (data.desc) {
        dateString = `on ${new Date(data.desc).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}`;
      }
      
      const finalLabel = data.startTitle 
        ? `${channel} - Started with: "${data.startTitle}"`
        : channel;

      return { 
        label: finalLabel, 
        value: data.maxStreak,
        desc: dateString 
      };
    });
  }, [filteredData]);

  // Word Cloud Functions
  const titleWordCloudData = useMemo(() => {

    if (!filteredData || filteredData.length === 0) return [];

    const wordMap = new Map<string, { count: number; casingCounts: Map<string, number> }>();
    const tokenRegex = /[a-zA-Z0-9]+(?:['’.-][a-zA-Z0-9]+)*/g;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.title) continue;

      let cleanTitle = video.title;
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      } else continue;

      if (
        cleanTitle.startsWith("http://") ||
        cleanTitle.startsWith("https://")
      ) continue;

      const tokens = cleanTitle.match(tokenRegex);
      if (!tokens) continue;
      
      const seenInTitle = new Set<string>();
      const recordPhrase = (cleanKey: string, originalCasing: string) => {

        if (!/[a-zA-Z]/.test(cleanKey)) return;

        if (seenInTitle.has(cleanKey)) return;
        seenInTitle.add(cleanKey);
        
        const existing = wordMap.get(cleanKey);
        if (existing) {
          existing.count += 1;
          existing.casingCounts.set(originalCasing, (existing.casingCounts.get(originalCasing) || 0) + 1);
        } else {
          const casingCounts = new Map<string, number>();
          casingCounts.set(originalCasing, 1);
          wordMap.set(cleanKey, { count: 1, casingCounts });
        }
      };

      const processedTokens = tokens.map(token => {
        const lower = token.toLowerCase();
        const cleanLower = lower.replace(/['’]/g, '');
        
        const isWordLength = cleanLower.length >= 2 || cleanLower === 'a' || cleanLower === 'i';
        const isCleanFormat = isWordLength && !/^\d+$/.test(cleanLower); 
        
        const isValid = isCleanFormat && !TITLE_STOP_WORDS.has(cleanLower);
        
        return { original: token, cleanLower, isValid, isCleanFormat };
      });

      for (let j = 0; j < processedTokens.length - 1; j++) {
        const current = processedTokens[j];
        
        if (!current.isValid) continue;

        const next = processedTokens[j + 1];
        
        // Extract 2-Word Phrase if both words are not stop words
        if (next.isValid) {
          const bigramLower = `${current.cleanLower} ${next.cleanLower}`;
          const bigramOriginal = `${current.original} ${next.original}`;
          recordPhrase(bigramLower, bigramOriginal);
          continue;
        }

        // Extract 3-Word Phrase (Trigram) ONLY if the middle word is a stop word
        if (j + 2 < processedTokens.length) {
          const third = processedTokens[j + 2];
          
          const isMiddleStopWord = next.isCleanFormat && TITLE_STOP_WORDS.has(next.cleanLower);
          
          if (isMiddleStopWord && third.isValid) {
            const trigramLower = `${current.cleanLower} ${next.cleanLower} ${third.cleanLower}`;
            const trigramOriginal = `${current.original} ${next.original} ${third.original}`;
            recordPhrase(trigramLower, trigramOriginal);
          }
        }
      }
    }

    const sortedWords = Array.from(wordMap.entries()).sort((a, b) => b[1].count - a[1].count).slice(0, 250);

    return sortedWords.map(([cleanLower, stats]) => {
      let bestCasing = cleanLower;
      let maxCasingCount = 0;
      for (const [casing, count] of stats.casingCounts.entries()) {
        if (count > maxCasingCount) {
          maxCasingCount = count;
          bestCasing = casing;
        }
      }
      let formattedText = bestCasing;
      if (bestCasing === bestCasing.toLowerCase()) {
        formattedText = bestCasing.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
      }
      return { text: formattedText, value: stats.count };
    });
  }, [filteredData]);

  // Frontend element layout
  return (
    <>
      <div className="min-h-svh overflow-x-hidden bg-slate-50 text-slate-700">
        {/* Logo */}
        <header className="px-6 py-4">
          <div className="flex">
            <img src={LogoL} alt="StatsHero Logo" className="w-8 mr-4"/>
            <p className="text-slate-500 text-lg">@Josh-T-Works</p>
          </div>
        </header>
        <main className="mx-auto flex max-w-7xl flex-col px-6 pb-16">
          {/* Hero Section */}
          <h1 className="mb-10 text-center text-6xl font-semibold text-slate-900">
            Welcome to StatsHero!
          </h1>

          <section className="grid items-center gap-12 md:grid-cols-2">
            {/* Text Left */}
            <div className="space-y-6 text-top text-lg leading-relaxed">
              <p>
                Have you ever wanted a broad snapshot of your YouTube activity? <br />
                Then you've come to the right place!
                <br /><br />
                <b>StatsHero</b> turns expansive YouTube activity into clear, engaging insights.
                These insights are displayed in a variety of charts and illustrations,
                aiming to give you a simple and diverse viewing experience.
              </p>
              <p>
                To use <b>StatsHero</b>, you must first use Google Takeout to export your YouTube activity.
                Then, upload the file called "MyActivity.json" using the button below.{' '}
                <button
                  ref={helpButtonRef}
                  type="button"
                  className="cursor-pointer text-blue-500 underline underline-offset-2 hover:text-blue-400"
                  onClick={() => setIsHelpOpen(true)}
                >
                  How do I get my Google Takeout file?
                </button>
              </p>
              <p className="text-sm text-slate-500">
                Note: <b>StatsHero</b> does not collect your personal data. Your Takeout file
                is only used to gather YouTube video metadata. Personal data is never stored or shared with others.
              </p>
            </div>

            {/* Images Right */}
            <div className="mx-auto flex h-90 w-full gap-3">
              <div className="flex w-[30%] flex-col justify-between gap-3">
                <div className="h-[50%] w-full overflow-hidden">
                  <img 
                    src={pie1Img} 
                    alt="Left layout visual 1" 
                    className="h-full w-full object-cover" 
                  />
                </div>
                <div className="h-[50%] w-full overflow-hidden">
                  <img 
                    src={pie2Img} 
                    alt="Left layout visual 2" 
                    className="h-full w-full object-cover" 
                  />
                </div>
              </div>

              <div className="flex w-[70%] flex-col gap-3">
                <div className="h-[40%] w-full overflow-hidden">
                  <img 
                    src={chartImg} 
                    alt="Top layout visual" 
                    className="h-full w-full object-cover" 
                  />
                </div>
                <div className="h-[60%] w-full overflow-hidden">
                  <img 
                    src={wordCloudImg} 
                    alt="Right layout visual" 
                    className="h-full w-full object-cover" 
                  />
                </div>
              </div>
              
            </div>
          </section>

          {/* Upload Button & Text */}
          <div className="mt-16 flex flex-col items-center gap-3">
            <label htmlFor="takeout-upload" className="cursor-pointer rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white hover:bg-blue-400">
              Upload Takeout file
            </label>
            <input
              id="takeout-upload"
              type="file"
              accept=".json"
              className="sr-only"
              disabled={isParsing}
              onChange={(event) => {
                const file = event.target.files?.[0];
                setSelectedFilename(file?.name ?? 'No file selected');
                handleFileUpload(event);
                event.currentTarget.value = '';
              }}
            />
            {uploadError && <p role="alert" className="text-md font-semibold text-red-600">{uploadError}</p>}
            <p className="text-sm text-slate-500">{selectedFilename}</p>
          </div>

          {/* Results Section */}
          {parsedData.length > 0 && (
            <section aria-label="Results layout preview" className="mt-12">  
            <button
              ref={settingsButtonRef}
              type="button"
              className="fixed top-6 right-6 z-40 cursor-pointer rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white hover:bg-blue-400"
              onClick={() => setIsSettingsOpen(true)}
            >
              Customize Filters
            </button>
            <div className="relative left-1/2 w-screen -translate-x-1/2">
              {/* Intro Stickers */}
              <IntroStickers 
                totalVideos={filteredData.length}
                totalChannels={uniqueChannels.size}
                totalHoursWatched={totalHoursWatched}
                totalActiveDays={totalActiveDays}
                startDate={startDate}
                endDate={endDate}
              />

              {/* Bar Graphs & Fun Facts */}
              <BarGraph 
                title="Number of Videos Watched" 
                data={chartData} 
                showIntervalTabs 
                timeFilter={timeFilter}
                setTimeFilter={setTimeFilter}
              />
              <span className="mt-1 mb-40 flex justify-center text-xl font-medium"><b className="mr-1.5"><u>Fun Fact</u>:</b>You watched <b className="mr-1.5 ml-1.5 text-red-500">{highestWatchDay?.count}</b> videos on <b className="ml-1.5">{highestWatchDay?.date}</b>, the most out of any day!</span>
              <BarGraph title="Most Watched Channels" data={channelMetrics.chartData} />
              <span className="mt-1 mb-40 flex justify-center text-xl font-medium"><b className="mr-1.5"><u>Fun Fact</u>:</b>Over half of your watched videos are from <b className="mr-1.5 ml-1.5 text-red-500">{channelMetrics.fiftyPercent}</b> channels! (<b className="text-red-500 mr-1.5">{channelPercent}%</b> of total channels!)</span>
              
              {/* Pie Charts */}
              <div className="grid grid-cols-2 gap-2 md:gap-4">
                <PieGraph title="When You Watched Videos" data={pieTimeData} tooltip="Calculated using your device's current time zone, not the location where you watched the videos." />
                <PieGraph title="Length of Watched Videos" data={videoLengthData} />
              </div>
              <span className="mt-1 mb-10 flex justify-center text-xl font-medium">(Hover over the pie charts to see their data!)</span>
              <div className="grid grid-cols-2 gap-2 md:gap-4">
                <PieGraph title="Age of Videos Watched" data={publishDateData} />
                <PieGraph title="YouTube Categories Watched" data={categoryPieData} />
              </div>

              {/* Leaderboards */}
              <LeaderboardChart title="Most Rewatched Videos" data={topVideosData} />
              <LeaderboardChart title="Longest Channel Binges" data={longestBingeData} />

              {/* Word Cloud */}
              <WordCloudChart title="Common Video Titles" data={titleWordCloudData} />

              {/* Final Message */}
              <div className="bg-yellow-500 rounded-lg mx-auto max-w-5xl p-6 text-center">
                <h1 className="text-6xl text-white font-semibold">And that's it!</h1> <br />
                <p className="text-2xl text-white">
                  <span className="text-3xl"><b>Thank you</b></span> {' '} 
                  for visiting my website. I hope you learned something new! :) <br /><br />
                  If you haven't already, I highly recommend applying some custom filters (top right corner).<br />
                  They can drastically change the visualized data and reveal more unique insights!<br /><br />
                  <span className="text-3xl"><b>Have a nice day!</b></span><br />
                  - Josh Thomas
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
      
      {/* Help Popup */}
      <div 
        className={`fixed inset-0 z-50 transition-opacity duration-200 ease-out ${
          isHelpOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-black/40" onClick={closeHelpModal}></div>
        <div className="relative flex min-h-full items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="takeout-help-title" className="relative w-full max-w-4xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id="takeout-help-title" className="text-3xl font-semibold text-slate-900">How to Get Your Google Takeout File</h2>
              <button ref={helpCloseRef} type="button" className="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Close" onClick={closeHelpModal}>&times;</button>
            </div>
            <ol className="list-decimal space-y-3 pl-5 text-left text-lg leading-relaxed text-slate-700">
              <li>Go to <a href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer" className="cursor-pointer font-medium text-blue-500 underline hover:text-blue-400">Google Takeout</a> and sign in with the Google account you use for YouTube.</li>
              <li>In <b>Step 1: Select data to include</b>, complete the following:
                <ul className="mt-1.5 list-none space-y-1.5 pl-4 text-slate-600">
                  <li><span className="font-semibold text-slate-800">a.</span> Deselect all products, then scroll down and select "My Activity".</li>
                  <li><span className="font-semibold text-slate-800">b.</span> Click "Multiple formats", change "Activity records" from "HTML" to "JSON", and click "OK".</li>
                  <li><span className="font-semibold text-slate-800">c.</span> Click "All activity data included", then "Deselect All", select "YouTube", and click "OK".</li>
                </ul>
              </li>
              <li>In <b>Step 2: Choose file type, frequency & destination</b>, complete the following:
                <ul className="mt-1.5 list-none space-y-1.5 pl-4 text-slate-600">
                  <li><span className="font-semibold text-slate-800">a.</span> Select "Send download link via email" for the destination and "Export once" for the frequency.</li>
                  <li><span className="font-semibold text-slate-800">b.</span> Select ".zip" for the file type and "2 GB" for the file size. (The file will be much smaller than 2 GB)</li>
                  <li><span className="font-semibold text-slate-800">c.</span> Click "Create export" and wait for your export to be ready. (This can take a while, so feel free to come back once it's done.)</li>
                </ul>
              </li>
              <li>Once your export is ready, retrieve it from your destination and unzip it.</li>
              <li>Go to <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-base text-slate-800">Takeout &gt; My Activity &gt; YouTube &gt; <b><u>MyActivity.json</u></b></code>, and upload that file to the website!</li>
            </ol>
            <div className="mt-6 flex justify-end border-t pt-4">
              <button type="button" className="cursor-pointer rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-400" onClick={closeHelpModal}>Close</button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Settings Popup */}
      <div 
        className={`fixed inset-0 z-50 transition-opacity duration-200 ease-out ${
          isSettingsOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-black/40" onClick={closeSettingsModal}></div>
        <div className="relative flex min-h-full items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="settings-title" className="relative max-h-[calc(100svh-2rem)] w-full max-w-6xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id="settings-title" className="text-3xl font-semibold text-slate-900">Customize Filters</h2>
              <button ref={settingsCloseRef} type="button" className="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800" aria-label="Close" onClick={closeSettingsModal}>&times;</button>
            </div>

            <div className="flex flex-col gap-4">
              <div>
                <label className="mb-1 block text-lg font-medium text-slate-700">Custom Date Range</label>
                <label className="mb-3 block text-md text-slate-600">Select a quick filter button or a range of dates on the calendar to only visualize data from that range.</label>
                <div className="flex flex-wrap gap-2">
                  {quickFilters.map((filter) => {
                    const isActive = activeQuickFilter === filter.label;
                    return (
                      <button
                        key={filter.label}
                        type="button"
                        aria-pressed={isActive}
                        className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                          isActive ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50'
                        }`}
                        onClick={() => {
                          setSelectedRange(getQuickFilterRange(filter));
                          setActiveQuickFilter(filter.label);
                        }}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={activeQuickFilter === ('Random Week' as any)}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition-colors border-slate-600 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50`}
                    onClick={handleRandomWeek}
                  >
                    Random Week
                  </button>
                  <button
                    type="button"
                    aria-pressed={activeQuickFilter === ('Random Month' as any)}
                    className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition-colors border-slate-600 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50`}
                    onClick={handleRandomMonth}
                  >
                    Random Month
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
                <div className="relative flex-shrink-0 p-4">
                  <DayPicker
                    mode="range"
                    captionLayout="dropdown"
                    selected={selectedRange}
                    onSelect={(range) => {
                      setSelectedRange(range);
                      setActiveQuickFilter(undefined);
                    }}
                    fixedWeeks
                  />
                  {selectedRange?.from && selectedRange.to && (
                    <p className="absolute -bottom-4 left-0 whitespace-nowrap mt-2 text-md font-medium text-slate-700" aria-live="polite">
                      <b className="mr-1.5">Selected Date Range:</b> {rangeDateFormatter.format(selectedRange.from)} – {rangeDateFormatter.format(selectedRange.to)}
                    </p>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-4 pt-1">
                  <div className="fixed">
                    <p className="mb-3 text-lg font-medium text-slate-700">Additional Settings</p>
                    <div className="flex flex-col gap-3">
                      <label className="flex items-start gap-3">
                        <input 
                          type="checkbox" 
                          checked={excludeMusic} 
                          onChange={(e) => setExcludeMusic(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">
                          Exclude Videos Labeled as Music <span className="text-slate-500">(Recommended)</span>
                        </span>
                      </label>
                      <label className="flex items-start gap-3">
                        <input type="checkbox" checked={excludeShorts} onChange={(e) => setExcludeShorts(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">Exclude Short Videos (&lt;3 minutes)</span>
                      </label>
                      <label className="flex items-start gap-3">
                        <input type="checkbox" checked={excludeLong} onChange={(e) => setExcludeLong(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">Exclude Long Videos (&gt;60 minutes)</span>
                      </label>
                      <label className="flex items-start gap-3">
                        <input type="checkbox" checked={excludeRepeats} onChange={(e) => setExcludeRepeats(e.target.checked)} className="mt-0.5 h-4 w-4 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">Exclude Repeat Videos Within 1 Week</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t pt-4">
                <button type="button" className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500" onClick={closeSettingsModal}>Close</button>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Loading Screen */}
      <div className={`fixed inset-0 z-50 transition-opacity duration-200 ${isParsing ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
        <div className="absolute inset-0 bg-black/40"></div>
        <div className="relative flex min-h-full items-center justify-center p-4">
          <div role="dialog" aria-modal="true" className="relative flex w-full max-w-md flex-col items-center rounded-xl bg-white p-10 shadow-xl">
            <h2 className="mb-2 text-3xl font-semibold text-slate-900 text-center">Generating Your Stats</h2>
            <p className="text-xl text-slate-700 text-center mb-8">One Moment Please...</p>
            <img src={LogoL} alt="StatsHero Logo Flashing" className="mb-10 w-28 animate-blink" />
            <div className="w-full">
              <div className="h-4 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-red-500 transition-all duration-200 ease-out"
                  style={{ width: `${processingPercent}%` }}
                ></div>
              </div>
              <p className="mt-3 text-center text-2xl font-medium text-slate-700">
                {processingPercent}% Complete
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

createRoot(document.getElementById('app')!).render(<App />)