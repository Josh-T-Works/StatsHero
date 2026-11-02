import { useEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Sector, type PieSectorDataItem, Cell } from 'recharts'
import { Wordcloud as VisxWordCloud } from '@visx/wordcloud'
import { scaleLog } from '@visx/scale'
import { ParentSize } from '@visx/responsive'
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import loadWasmModule from './wasm/takeout_parser.js';
import './style.css'
import heroImg from './assets/hero.png'
import LogoL from './assets/Logo_L.svg'

type BarGraphDatum = { label: string; x: number };

const channelData = [
  { label: 'CarlSagan42', x: 1890},
  { label: 'Mark Rober', x: 2390},
  { label: 'Eragon', x: 4000},
  { label: 'Planet Peterson', x: 3000},
  { label: 'Mario PLayz', x: 2000},
  { label: 'ZackScottGames', x: 2780},
  { label: 'Arlo', x: 890},
  { label: 'Lofi Girl', x: 2390},
  { label: 'Jan', x: 2000},
  { label: 'Taylor Swift', x: 30},
  { label: 'Markiplier', x: 200},
  { label: 'CaseOh', x: 270},
  { label: 'Amy', x: 190},
  { label: 'Jubilee', x: 390},
  { label: 'CBS News', x: 400},
  { label: 'Ryley', x: 300},
];

const videoLengthData = [
  { name: '<2 minutes', value: 320, fill: '#16a34a' },   // Green
  { name: '2-5 minutes', value: 850, fill: '#22c55e' },  // Light Green
  { name: '5-10 minutes', value: 1420, fill: '#84cc16' }, // Lime Green
  { name: '10-30 minutes', value: 1890, fill: '#eab308' },// Yellow
  { name: '30-60 minutes', value: 740, fill: '#f97316' }, // Orange
  { name: '1-2 hours', value: 310, fill: '#ef4444' },    // Red
  { name: '2-3 hours', value: 115, fill: '#b91c1c' },    // Dark Red
  { name: '3+ hours', value: 45, fill: '#7f1d1d' },      // Very Dark Red
];

const publishDateData = [
  { name: '<1 day ago', value: 210, fill: '#10b981' },    // Fresh Emerald
  { name: '1-7 days ago', value: 980, fill: '#06b6d4' },  // Cyan
  { name: '1-4 weeks ago', value: 1650, fill: '#0ea5e9' }, // Sky Blue
  { name: '1-6 months ago', value: 1410, fill: '#3b82f6' },// Blue
  { name: '6-12 months ago', value: 820, fill: '#6366f1' },// Indigo
  { name: '1-5 years ago', value: 540, fill: '#8b5cf6' },  // Purple
  { name: '5-10 years ago', value: 230, fill: '#64748b' }, // Slate Gray
  { name: '10+ years ago', value: 85, fill: '#334155' },   // Dark Slate
];

const categoryData = [
  { text: 'Gaming', value: 485 },
  { text: 'Science & Technology', value: 410 },
  { text: 'Entertainment', value: 380 },
  { text: 'Music', value: 320 },
  { text: 'Education', value: 290 },
  { text: 'Howto & Style', value: 250 },
  { text: 'Comedy', value: 210 },
  { text: 'People & Blogs', value: 180 },
  { text: 'Film & Animation', value: 150 },
  { text: 'News & Politics', value: 120 },
  { text: 'Sports', value: 95 },
  { text: 'Travel & Events', value: 70 },
  { text: 'Pets & Animals', value: 50 },
  { text: 'Autos & Vehicles', value: 35 },
  { text: 'Nonprofits & Activism', value: 20 },
]

type PieGraphDatum = { name: string; value: number; fill: string };

const renderActiveShape = (props: PieSectorDataItem) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  
  const sin = Math.sin(-RADIAN * (midAngle ?? 0));
  const cos = Math.cos(-RADIAN * (midAngle ?? 0));
  const sx = (cx ?? 0) + ((outerRadius ?? 0) + 10) * cos;
  const sy = (cy ?? 0) + ((outerRadius ?? 0) + 10) * sin;
  const mx = (cx ?? 0) + ((outerRadius ?? 0) + 30) * cos;
  const my = (cy ?? 0) + ((outerRadius ?? 0) + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="font-semibold text-lg">
        {(payload as any).name}
      </text>
      <Sector
        cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius}
        startAngle={startAngle} endAngle={endAngle} fill={fill}
      />
      <Sector
        cx={cx} cy={cy} startAngle={startAngle} endAngle={endAngle}
        innerRadius={(outerRadius as number) + 6} outerRadius={(outerRadius as number) + 10} fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="#333" className="font-medium">
        {`${value} views`}
      </text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#64748b" className="text-sm">
        {`(Rate ${((percent ?? 0) * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};

const PieGraph = ({
  title = "Device Breakdown (Preview)",
  data,
}: {
  title?: string;
  data: PieGraphDatum[];
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center bg-white px-2">
      <span className="mb-2 text-center text-2xl font-medium text-slate-700">
        {title}
      </span>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            activeIndex={activeIndex}
            activeShape={renderActiveShape}
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="30%"
            outerRadius="60%"
            dataKey="value"
            startAngle={90}
            endAngle={-270}
            onMouseEnter={onPieEnter}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

type LeaderboardDatum = { label: string; value: number };

const LeaderboardChart = ({
  title = "Top Channels (Preview)",
  data,
}: {
  title?: string;
  data: LeaderboardDatum[];
}) => {
  const sortedData = [...data].sort((a, b) => b.value - a.value);

  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center p-8">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      <div className="w-full max-w-7xl h-[60vh] mt-12">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={sortedData}
            margin={{ top: 10, right: 10, left: 100, bottom: 0 }}
          >
            <XAxis type="number" />
            <YAxis 
              type="category" 
              dataKey="label"
              axisLine={true} 
              tickLine={false} 
              tick={{ fill: '#475569', fontSize: 28, fontWeight: 500 }} 
            />
            <Tooltip 
              cursor={{ fill: '#f1f5f9' }}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={128}>
              {sortedData.map((entry, index) => {
                // Define your medal colors and default color
                const medalColors = [
                  '#fbbf24', // Gold (Tailwind amber-400)
                  '#94a3b8', // Silver (Tailwind slate-400)
                  '#d97706'  // Bronze (Tailwind amber-600)
                ];
                
                // If index is 0, 1, or 2, it uses the medal color. Otherwise, it uses light blue.
                const barColor = medalColors[index] || '#93c5fd';

                return (
                  <Cell
                    key={`cell-${index}`} 
                    fill={barColor} 
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

{/* Word Cloud Data & Component */}
const TITLE_STOP_WORDS = new Set([
  // Articles & Determiners
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'each', 'every', 'all', 'both', 
  'some', 'any', 'few', 'more', 'most', 'other', 'another', 'such', 'no', 'nor',

  // Conjunctions & Prepositions
  'and', 'or', 'but', 'if', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 
  'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 
  'again', 'further', 'then', 'once', 'so', 'than', 'too', 'very',

  // Pronouns
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 
  'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 
  'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which', 
  'who', 'whom', 'whose',

  // Verbs & Auxiliaries
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 
  'do', 'does', 'did', 'doing', 'would', 'should', 'could', 'ought', 'can', 'will', 'shall',
  'may', 'might', 'must',

  // Contractions (normalized without apostrophes)
  'im', 'youre', 'hes', 'shes', 'its', 'were', 'theyre', 'ive', 'youve', 'weve', 'theyve',
  'id', 'youd', 'hed', 'shed', 'wed', 'theyd', 'ill', 'youll', 'hell', 'shell', 'well', 'theyll',
  'isnt', 'arent', 'wasnt', 'werent', 'hasnt', 'havent', 'hadnt', 'doesnt', 'dont', 'didnt', 
  'wont', 'wouldnt', 'shant', 'shouldnt', 'cant', 'cannot', 'couldnt', 'mustnt', 'lets', 'thats', 
  'whos', 'whats', 'heres', 'theres', 'whens', 'wheres', 'whys', 'hows',

  // Common qualifiers & conversational filler
  'here', 'there', 'when', 'where', 'why', 'how', 'just', 'now', 'also', 'really', 'even', 
  'much', 'still', 'never', 'always', 'ever', 'get', 'got', 'getting', 'make', 'made', 'making',
  'go', 'goes', 'going', 'gone', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'take', 'took', 
  'taken', 'come', 'came', 'say', 'said', 'like', 'good', 'bad', 'new', 'one', 'two',

  // YouTube title noise & metadata artifacts
  'video', 'videos', 'official', 'episode', 'episodes', 'ep', 'part', 'pt', 'full', 'hd', 
  'live', 'stream', 'streamed', 'vs', 'versus', 'ft', 'feat', 'featuring', 'shorts', 'short', 
  'clip', 'clips', 'season', 'vol', 'volume', 'remix', 'edition', 'audio', 'lyric', 'lyrics', 
  'visualizer', 'extended', 'uncut', 'reupload', 'premiere', 'special', 'preview', 'youtube',
  'watch', 'watched', 'deleted', 'removed'
]);

const videoTopicData = [
  { text: 'How To', value: 495 },
  { text: 'Full Gameplay', value: 470 },
  { text: 'Best Moments', value: 440 },
  { text: 'Tier List', value: 415 },
  { text: 'Reaction', value: 395 },
  { text: 'Highlights', value: 375 },
  { text: 'Guide', value: 360 },
  { text: 'Explained', value: 335 },
  { text: 'Setup Tour', value: 320 },
  { text: 'Secrets', value: 305 },
  { text: 'Honest Review', value: 285 },
  { text: 'Comparison', value: 270 },
  { text: 'Tips & Tricks', value: 265 },
  { text: 'Full Album', value: 255 },
  { text: 'Challenge', value: 240 },
  { text: 'Breakdown', value: 230 },
  { text: 'Top 10', value: 225 },
  { text: 'Crash Course', value: 215 },
  { text: 'Deep Dive', value: 210 },
  { text: 'Interview', value: 202 },
  { text: 'Mistakes To Avoid', value: 198 },
  { text: '24 Hour Challenge', value: 192 },
  { text: 'First Look', value: 188 },
  { text: 'Live Q&A', value: 182 },
  { text: 'Beginner Guide', value: 178 },
  { text: 'Uncut', value: 172 },
  { text: 'Behind The Scenes', value: 168 },
  { text: 'Bloopers', value: 162 },
  { text: 'Remastered', value: 158 },
  { text: 'Official Trailer', value: 152 },
  { text: 'Is It Worth It?', value: 148 },
  { text: 'Build Log', value: 144 },
  { text: 'Step By Step', value: 140 },
  { text: 'Q&A', value: 136 },
  { text: 'Day In The Life', value: 132 },
  { text: 'Anatomy Of', value: 128 },
  { text: 'Retrospective', value: 124 },
  { text: 'Analysis', value: 121 },
  { text: 'Full Match', value: 117 },
  { text: 'Best Settings', value: 114 },
  { text: 'Longform', value: 111 },
  { text: 'Masterclass', value: 107 },
  { text: 'Case Study', value: 104 },
  { text: 'Benchmarks', value: 101 },
  { text: 'Road Trip', value: 99 },
  { text: 'Room Tour', value: 97 },
  { text: 'Teardown', value: 93 },
  { text: 'Vlogmas', value: 91 },
  { text: 'Speed Paint', value: 89 },
  { text: 'Timelapse', value: 87 },
  { text: 'Unboxed', value: 85 },
  { text: 'Restoration', value: 83 },
  { text: 'Transformation', value: 81 },
  { text: 'How I Built This', value: 79 },
  { text: 'First Impressions', value: 77 },
  { text: 'Experiments', value: 75 },
  { text: 'What Happened To', value: 73 },
  { text: 'The History Of', value: 71 },
  { text: 'Lore Explained', value: 69 },
  { text: 'Ending Explained', value: 67 },
  { text: 'Hidden Features', value: 65 },
  { text: 'Pro Vs Noob', value: 63 },
  { text: '100 Days', value: 61 },
  { text: 'No Damage', value: 59 },
  { text: 'World Record', value: 57 },
  { text: 'Compilation', value: 55 },
  { text: 'Try Not To Laugh', value: 53 },
  { text: 'Mythbusting', value: 51 },
  { text: 'Zero To Hero', value: 49 },
  { text: 'Ultimate Guide', value: 48 },
  { text: 'Road To Diamond', value: 47 },
  { text: 'Ranked', value: 46 },
  { text: 'Solo Run', value: 45 },
  { text: 'Speedrun Any%', value: 44 },
  { text: 'Co-Op', value: 43 },
  { text: 'Modded', value: 42 },
  { text: 'Hardcore Mode', value: 41 },
  { text: 'Blind Playthrough', value: 40 },
  { text: 'Walkthrough', value: 39 },
  { text: 'No Commentary', value: 38 },
  { text: 'Acoustic Cover', value: 37 },
  { text: 'Live Performance', value: 36 },
  { text: 'Remix', value: 35 },
  { text: 'Extended Cut', value: 34 },
  { text: 'Short Film', value: 33 },
  { text: 'Animation', value: 32 },
  { text: 'CGI Breakdown', value: 31 },
  { text: 'VFX Breakdown', value: 30 },
  { text: 'Soundtrack', value: 29 },
  { text: 'ASMR', value: 28 },
  { text: 'Ambience', value: 27 },
  { text: 'Guided Meditation', value: 26 },
  { text: 'Meal Prep', value: 25 },
  { text: 'What I Eat In A Day', value: 24 },
  { text: ' Haul', value: 23 },
  { text: 'Thrift Flip', value: 22 },
  { text: 'Makeover', value: 21 },
  { text: 'Clean With Me', value: 20 },
];

const CLOUD_COLORS = [
  // Your original 6 colors
  '#8b5cf6', '#38bdf8', '#f43f5e', '#fbbf24', '#a855f7', '#6366f1',
  
  // 20 new matching colors
  '#14b8a6', // Teal
  '#10b981', // Emerald
  '#22c55e', // Green
  '#84cc16', // Lime
  '#eab308', // Yellow
  '#f97316', // Orange
  '#ef4444', // Red
  '#ec4899', // Pink
  '#d946ef', // Fuchsia
  '#06b6d4', // Cyan
  '#3b82f6', // Blue
  '#0ea5e9', // Sky Blue
  '#4f46e5', // Deep Indigo
  '#7c3aed', // Deep Violet
  '#fb7185', // Soft Rose
  '#fb923c', // Soft Orange
  '#2dd4bf', // Soft Teal
  '#a3e635', // Soft Lime
  '#f472b6', // Soft Pink
  '#22d3ee'  // Soft Cyan
];

const categoryPieData: PieGraphDatum[] = categoryData.map(({ text, value }, index) => ({
  name: text,
  value,
  fill: CLOUD_COLORS[index % CLOUD_COLORS.length],
}));

type WordCloudDatum = { text: string; value: number };

const WordCloudChart = ({
  title = "Top Topics (Preview)",
  data,
}: {
  title?: string;
  data: WordCloudDatum[];
}) => {
  const fontScale = useMemo(() => {
    if (!data || data.length === 0) return () => 24;
    const values = data.map((word) => word.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    if (min === max || !isFinite(min) || !isFinite(max)) {
      return () => 36;
    }
    return scaleLog({
      domain: [min, max],
      range: [18, 72], // Min and max font sizes
    });
  }, [data]);

  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center p-8">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      <div className="w-full max-w-7xl h-[70vh] mt-12 bg-white p-6 rounded-xl flex items-center justify-center">
        {/* ParentSize dynamically passes width & height down to VisxWordCloud */}
        <ParentSize>
          {({ width, height }) => (
            <VisxWordCloud
              words={data}
              width={width}
              height={height}
              fontSize={(w) => fontScale(w.value)}
              font="Playfair Display, serif" //'Inter, sans-serif', 'Playfair Display, serif', 'Courier New, monospace', 'Comic Sans MS, sans-serif'
              padding={4}
              spiral="archimedean"
              rotate={0} // Keeps words horizontal
              random={() => 0.5} // Prevents shifting on re-renders
            >
              {(cloudWords) =>
                cloudWords.map((w, i) => (
                  <text
                    key={`${w.text}-${i}`}
                    fill={CLOUD_COLORS[i % CLOUD_COLORS.length]}
                    textAnchor="middle"
                    transform={`translate(${w.x}, ${w.y}) rotate(${w.rotate})`}
                    fontSize={w.size}
                    fontFamily={w.font}
                    className="font-semibold"
                  >
                    {w.text}
                  </text>
                ))
              }
            </VisxWordCloud>
          )}
        </ParentSize>
      </div>
    </div>
  );
};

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
  if (!('amount' in filter)) {
    return undefined;
  }

  const to = new Date();
  to.setHours(0, 0, 0, 0);
  const from = new Date(to);

  if (filter.unit === 'week') {
    const days = filter.amount * (filter.unit === 'week' ? 7 : 1);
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

interface YouTubeActivity {
  title?: string;
  titleUrl?: string;
  time?: string;
  channelName?: string;
}

////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////

function App() {
  const [selectedFilename, setSelectedFilename] = useState('No file selected')
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const helpButtonRef = useRef<HTMLButtonElement>(null)
  const helpCloseRef = useRef<HTMLButtonElement>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>()
  const [activeQuickFilter, setActiveQuickFilter] = useState<QuickFilter['label'] | undefined>('All Data')
  const settingsButtonRef = useRef<HTMLButtonElement>(null)
  const settingsCloseRef = useRef<HTMLButtonElement>(null)
  const [parsedData, setParsedData] = useState<YouTubeActivity[]>([]);
  const [isParsing, setIsParsing] = useState(false);

  // Help Use Effects
  useEffect(() => {
    if (isHelpOpen) {
      helpCloseRef.current?.focus()
    }
  }, [isHelpOpen])

  useEffect(() => {
    if (!isHelpOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsHelpOpen(false)
        helpButtonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isHelpOpen])

  const closeHelpModal = () => {
    setIsHelpOpen(false)
    helpButtonRef.current?.focus()
  }

  // Settings Use Effects
  useEffect(() => {
    if (isSettingsOpen) {
      settingsCloseRef.current?.focus()
    }
  }, [isSettingsOpen])

  useEffect(() => {
    if (!isSettingsOpen) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSettingsOpen(false)
        settingsButtonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isSettingsOpen])

  const closeSettingsModal = () => {
    setIsSettingsOpen(false)
    settingsButtonRef.current?.focus()
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsParsing(true);

    try {
      const WasmModule = await loadWasmModule();
      
      // 1. Read file as raw binary data
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const byteLength = uint8Array.length;

      // 2. Allocate memory inside the WebAssembly heap
      // SIMD parsers require a few extra bytes of padding at the end of a buffer
      const padding = 64; 
      const wasmBufferPtr = WasmModule._malloc(byteLength + padding);

      // 3. Copy the file data directly into Wasm memory
      WasmModule.HEAPU8.set(uint8Array, wasmBufferPtr);
      
      // Zero out the padding area to prevent SIMD overflow errors
      WasmModule.HEAPU8.fill(0, wasmBufferPtr + byteLength, wasmBufferPtr + byteLength + padding);

      // 4. Call the C++ function! It returns our perfectly typed JavaScript array
      const extractedData: YouTubeActivity[] = WasmModule.parseTakeout(wasmBufferPtr, byteLength);

      // 5. CRITICAL: Free the Wasm memory so the browser doesn't crash
      WasmModule._free(wasmBufferPtr);

      setParsedData(extractedData);
      console.log(`Successfully parsed ${extractedData.length} non-ad videos.`);
      
    } catch (error) {
      console.error("Error parsing file:", error);
    } finally {
      setIsParsing(false);
    }
  };

  const uniqueChannels = new Set<string>();
  for (const video of parsedData) {
    if (video.channelName) {
      uniqueChannels.add(video.channelName);
    }
  }

const intervals: TimeFilter[] = ['By Day', 'By Week', 'By Month', 'By Year'];
type TimeFilter = 'By Day' | 'By Week' | 'By Month' | 'By Year';
const [timeFilter, setTimeFilter] = useState<TimeFilter>('By Day');

const chartData = useMemo(() => {
  if (!parsedData || parsedData.length === 0) return [];

  // 1. Group using raw numbers (timestamp) instead of formatted strings
  const groupedData = new Map<number, number>(); // Map<Timestamp, Count>

  // Use a standard for-loop (slightly faster than .forEach for massive arrays)
  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];
    if (!video.time) continue;

    // Date.parse is highly optimized in JS engines
    const ms = Date.parse(video.time);
    if (isNaN(ms)) continue;

    const d = new Date(ms);
    let bucketTime = 0;

    // We only calculate the raw start time of the interval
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

    // Increment the counter for this raw timestamp
    groupedData.set(bucketTime, (groupedData.get(bucketTime) || 0) + 1);
  }

  // 2. Sort the raw buckets and slice down to 16 BEFORE formatting
  const sortedBuckets = Array.from(groupedData.entries())
    .sort((a, b) => a[0] - b[0]) // Sort by raw timestamp
    .slice(-16);                 // Grab the final 16

  // 3. HEAVY FORMATTING (This now runs exactly 16 times instead of 100,000+ times)
  return sortedBuckets.map(([timestamp, count]) => {
    const date = new Date(timestamp);
    let label = '';

    switch (timeFilter) {
      case 'By Day':
        label = date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });
        break;
      case 'By Week':
        label = `Week of ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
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
}, [parsedData, timeFilter]);

const highestWatchDay = useMemo(() => {
  if (!parsedData || parsedData.length === 0) return null;

  const dailyCounts = new Map<number, number>();
  
  // Keep track of the "high score" while we loop so we don't have to search for it later
  let maxCount = 0;
  let maxTimestamp = 0;

  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];
    if (!video.time) continue;

    const ms = Date.parse(video.time);
    if (isNaN(ms)) continue;

    const d = new Date(ms);
    // Snap to the exact start of the day
    const bucketTime = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    
    // Increment this specific day
    const currentCount = (dailyCounts.get(bucketTime) || 0) + 1;
    dailyCounts.set(bucketTime, currentCount);

    // If this day just beat the high score, update our record holder
    if (currentCount > maxCount) {
      maxCount = currentCount;
      maxTimestamp = bucketTime;
    }
  }

  if (maxCount === 0) return null;

  // We only run the heavy text formatter ONCE on the single winning date
  const winningDate = new Date(maxTimestamp);
  const formattedDate = winningDate.toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric', 
    year: 'numeric' 
  });

  return { count: maxCount, date: formattedDate };
}, [parsedData]); // Notice timeFilter is NOT in this array, so changing tabs won't recalculate it!

const channelMetrics = useMemo(() => {
  if (!parsedData || parsedData.length === 0) {
    return { chartData: [], fiftyPercent: 0 };
  }

  const channelCounts = new Map<string, number>();
  let totalVideosWithChannels = 0;

  // 1. Group by channel and keep a running total of all valid videos
  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];
    if (!video.channelName) continue; 

    channelCounts.set(
      video.channelName, 
      (channelCounts.get(video.channelName) || 0) + 1
    );
    totalVideosWithChannels++;
  }

  // 2. Sort all channels descending (Greatest to least)
  const sortedChannels = Array.from(channelCounts.entries())
    .sort((a, b) => b[1] - a[1]); 

  // 3. Find how many channels it takes to reach 50% of total views
  const fiftyPercentThreshold = totalVideosWithChannels / 2;
  let runningSum = 0;
  let fiftyPercent = 0;

  for (let i = 0; i < sortedChannels.length; i++) {
    runningSum += sortedChannels[i][1];
    fiftyPercent++;
    
    if (runningSum >= fiftyPercentThreshold) {
      break; // We hit the 50% mark, stop counting
    }
  }

  // 4. Slice the top 16 for the chart and format them
  const chartData = sortedChannels
    .slice(0, 16)
    .map(([channelName, count]) => ({
      label: channelName,
      x: count,
    }));

  // Return both pieces of data inside a single object
  return { chartData, fiftyPercent };
}, [parsedData]);

const BarGraph = ({
  title = "",
  data,
  showIntervalTabs = false,
}: {
  title?: string;
  data: BarGraphDatum[];
  showIntervalTabs?: boolean;
}) => {
  return (
    <div className="relative flex w-full flex-col items-center justify-center bg-white py-4">
      <span className="mb-2 text-4xl font-medium text-slate-700">
        {title}
      </span>
      {showIntervalTabs && (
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
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-blue-500 bg-transparent text-blue-600 hover:bg-blue-50'
                }`}
                onClick={() => setTimeFilter(interval)}
              >
                {interval}
              </button>
            );
          })}
        </div>
      )}
      <div className="h-[420px] w-full max-w-7xl bg-white px-4 pb-2 pt-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis dataKey="label" tick={{ fill: '#64748B' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#64748B' }} tickLine={false} axisLine={false} />
            <Tooltip 
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }}/>
            <Bar dataKey="x" name="Videos Watched" fill="#ff4141" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const pieTimeData = useMemo(() => {
  // 1. Define your static template with all the colors and labels
  const timeSlots = [
    { name: '12:00am - 3:00am', fill: '#111827', value: 0 }, // Index 0
    { name: '3:00am - 6:00am',  fill: '#3b0764', value: 0 }, // Index 1
    { name: '6:00am - 9:00am',  fill: '#f97316', value: 0 }, // Index 2
    { name: '9:00am - 12:00pm', fill: '#7dd3fc', value: 0 }, // Index 3
    { name: '12:00pm - 3:00pm', fill: '#0ea5e9', value: 0 }, // Index 4
    { name: '3:00pm - 6:00pm',  fill: '#fbbf24', value: 0 }, // Index 5
    { name: '6:00pm - 9:00pm',  fill: '#be185d', value: 0 }, // Index 6
    { name: '9:00pm - 12:00am', fill: '#1e1e3f', value: 0 }, // Index 7
  ];

  if (!parsedData || parsedData.length === 0) return timeSlots;

  // 2. Loop through the raw data once
  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];
    if (!video.time) continue;

    const ms = Date.parse(video.time);
    if (isNaN(ms)) continue;

    // Get the hour (returns a number from 0 to 23 in the user's local timezone)
    const hour = new Date(ms).getHours(); 

    // Math trick: Divide by 3 and round down to get the exact array index (0-7)
    const bucketIndex = Math.floor(hour / 3);

    // Increment the value for that specific time block
    timeSlots[bucketIndex].value += 1;
  }

  // Filter out any blocks with 0 views so the pie chart doesn't render empty slivers
  return timeSlots.filter(slot => slot.value > 0);
}, [parsedData]);

const topVideosData = useMemo(() => {
  if (!parsedData || parsedData.length === 0) return [];

  // Map<VideoID, { count, title, channel }>
  const videoCounts = new Map<string, { count: number; title: string; channel: string }>();

  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];
    
    if (!video.title || !video.titleUrl) continue;

    // 1. Clean the title
    let cleanTitle = video.title;
    if (cleanTitle.startsWith("Watched ")) {
      cleanTitle = cleanTitle.substring(8);
    } else {
      continue;
    }

    // 2. Filter out noisy data
    if (
      cleanTitle === "a video that has been removed" || 
      cleanTitle === "Deleted video" ||
      cleanTitle.startsWith("http://") || 
      cleanTitle.startsWith("https://")
    ) {
      continue;
    }

    // 3. Extract the clean Video ID
    let videoId = video.titleUrl;
    const vIndex = video.titleUrl.indexOf('v=');
    
    if (vIndex !== -1) {
      // Grabs the ID and stops if it hits an '&' (like &t=5s)
      const end = video.titleUrl.indexOf('&', vIndex);
      videoId = end !== -1 
        ? video.titleUrl.substring(vIndex + 2, end) 
        : video.titleUrl.substring(vIndex + 2);
    } else if (video.titleUrl.includes('/shorts/')) {
      // Handles YouTube Shorts formatting
      const shortsIndex = video.titleUrl.indexOf('/shorts/') + 8;
      const end = video.titleUrl.indexOf('?', shortsIndex);
      videoId = end !== -1 
        ? video.titleUrl.substring(shortsIndex, end) 
        : video.titleUrl.substring(shortsIndex);
    }

    const channelName = video.channelName || "Unknown Channel";

    // 4. Group by the exact Video ID
    const existing = videoCounts.get(videoId);
    if (existing) {
      existing.count += 1;
    } else {
      videoCounts.set(videoId, { 
        count: 1, 
        title: cleanTitle, 
        channel: channelName 
      });
    }
  }

  // 5. Sort, slice, and reconstruct a perfectly clean URL for the UI
  return Array.from(videoCounts.entries())
    .sort((a, b) => b[1].count - a[1].count) 
    .slice(0, 10)
    .map(([id, data]) => ({
      label: data.title,
      channel: data.channel,
      value: data.count,
      url: `https://www.youtube.com/watch?v=${id}`, // Creates a pristine, clickable link
    }));
}, [parsedData]);

const longestBingeData = useMemo(() => {
  if (!parsedData || parsedData.length === 0) return [];

  // Map<ChannelName, maxStreak>
  const channelStreaks = new Map<string, number>();

  let currentChannel: string | null = null;
  let currentStreak = 0;

  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];

    // 1. Identify and skip ads without breaking the streak
    const isAd = 
      !video.channelName ||
      video.channelName === "Unknown Channel" ||
      video.channelName.trim() === "" ||
      video.title === "Watched an ad" ||
      video.title?.startsWith("Watched an ad") ||
      video.titleUrl?.includes("googleads") ||
      video.titleUrl?.includes("doubleclick") ||
      video.titleUrl?.includes("/pagead/");

    if (isAd) {
      continue; // Ads should not break the streak
    }

    const channelName = video.channelName;

    // 2. Track consecutive videos on the same channel
    if (channelName === currentChannel) {
      currentStreak += 1;
    } else {
      // Channel switched: record streak for previous channel
      if (currentChannel && currentStreak > 0) {
        channelStreaks.set(
          currentChannel, 
          Math.max(channelStreaks.get(currentChannel) || 0, currentStreak)
        );
      }
      currentChannel = channelName;
      currentStreak = 1;
    }
  }

  // 3. Finalize the last active streak
  if (currentChannel && currentStreak > 0) {
    channelStreaks.set(
      currentChannel, 
      Math.max(channelStreaks.get(currentChannel) || 0, currentStreak)
    );
  }

  // 4. Sort, slice to top 10, and format for the leaderboard chart
  return Array.from(channelStreaks.entries())
    .sort((a, b) => b[1] - a[1]) 
    .slice(0, 10)
    .map(([channel, streak]) => ({
      label: channel,
      value: streak,
    }));
}, [parsedData]);

const titleWordCloudData = useMemo(() => {
  if (!parsedData || parsedData.length === 0) return [];

  // Map<cleanLowerWordOrPhrase, { count: number, casingCounts: Map<string, number> }>
  const wordMap = new Map<string, { count: number; casingCounts: Map<string, number> }>();

  // Word extraction regex: match alphanumeric terms, allowing internal hyphens or dots
  const tokenRegex = /[a-zA-Z0-9]+(?:['’.-][a-zA-Z0-9]+)*/g;

  for (let i = 0; i < parsedData.length; i++) {
    const video = parsedData[i];
    if (!video.title) continue;

    // 1. Clean the title and filter out non-video / noisy entries
    let cleanTitle = video.title;
    if (cleanTitle.startsWith("Watched ")) {
      cleanTitle = cleanTitle.substring(8);
    } else {
      continue;
    }

    if (
      cleanTitle === "a video that has been removed" ||
      cleanTitle === "Deleted video" ||
      cleanTitle === "an ad" ||
      cleanTitle.startsWith("http://") ||
      cleanTitle.startsWith("https://")
    ) {
      continue;
    }

    // 2. Extract tokens from the title
    const tokens = cleanTitle.match(tokenRegex);
    if (!tokens) continue;

    const seenInTitle = new Set<string>();

    // Helper function to handle casing logic and keyword stuffing prevention
    const recordPhrase = (cleanKey: string, originalCasing: string) => {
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

    // 3. Pre-process tokens to determine validity (filters out stop words and numbers)
    const processedTokens = tokens.map(token => {
      const lower = token.toLowerCase();
      const cleanLower = lower.replace(/['’]/g, '');
      const isValid = 
        cleanLower.length >= 2 && 
        !/^\d+$/.test(cleanLower) && 
        !TITLE_STOP_WORDS.has(cleanLower);
        
      return { original: token, cleanLower, isValid };
    });

  // 4. ONLY Extract Bigrams (two-word phrases)
      // We stop the loop one item early because we are always looking ahead by 1
    for (let j = 0; j < processedTokens.length - 1; j++) {
      const current = processedTokens[j];
      const next = processedTokens[j + 1];
      
      // If BOTH the current word and the next word are valid non-stop-words, combine them
      if (current.isValid && next.isValid) {
        const bigramLower = `${current.cleanLower} ${next.cleanLower}`;
        const bigramOriginal = `${current.original} ${next.original}`;
        recordPhrase(bigramLower, bigramOriginal);
      }
    }
  }

  // 5. Sort descending by frequency and limit to top 100
  const sortedWords = Array.from(wordMap.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 100);

  // 6. Format display text preserving the most frequent authentic casing
  return sortedWords.map(([cleanLower, stats]) => {
    let bestCasing = cleanLower;
    let maxCasingCount = 0;

    for (const [casing, count] of stats.casingCounts.entries()) {
      if (count > maxCasingCount) {
        maxCasingCount = count;
        bestCasing = casing;
      }
    }

    // Capitalize the first letter of each word if the phrase was only seen in lowercase
    let formattedText = bestCasing;
    if (bestCasing === bestCasing.toLowerCase()) {
      formattedText = bestCasing
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }

    return {
      text: formattedText,
      value: stats.count,
    };
  });
}, [parsedData]);

  const IntroStickers = () => {
  // State for the interactive percentage text box
  const [watchPercentage, setWatchPercentage] = useState<number | string>(100);

  return (
    <div className="relative min-h-[80svh] bg-white flex flex-col justify-center items-center py-16 px-6 gap-6">
      <h2 className="text-4xl md:text-5xl font-bold text-slate-800 tracking-tight">
        Your results are ready!
      </h2>
      <h2 className="text-2xl">
        At any time, press "Customize Filters" to change the data displayed. (Highly Recommended)
      </h2>
      
      {/* Top Row: Total Videos and Total Channels */}
      <div className="flex flex-wrap justify-center gap-6 w-full max-w-4xl">
        {/* Total Videos Sticker */}
        <div className="flex-1 min-w-[280px] bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-3xl p-8 shadow-sm flex flex-col items-center transform transition-all hover:-translate-y-1 hover:shadow-md">
          <span className="text-blue-600 font-semibold uppercase tracking-wider text-sm mb-3">
            Total Videos
          </span>
          <span className="text-6xl md:text-7xl font-extrabold text-blue-900">
            {parsedData.length}
          </span>
        </div>
        
        {/* Total Channels Sticker */}
        <div className="flex-1 min-w-[280px] bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-3xl p-8 shadow-sm flex flex-col items-center transform transition-all hover:-translate-y-1 hover:shadow-md">
          <span className="text-purple-600 font-semibold uppercase tracking-wider text-sm mb-3">
            Total Channels
          </span>
          <span className="text-6xl md:text-7xl font-extrabold text-purple-900">
            {uniqueChannels.size}
          </span>
        </div>
      </div>

      {/* Bottom Row: Total Hours and Watch Average */}
      <div className="w-full max-w-4xl bg-gradient-to-br from-rose-50 to-rose-100 border border-rose-200 rounded-3xl p-10 shadow-sm flex flex-col items-center text-center transform transition-all hover:shadow-md">
        <span className="text-rose-600 font-semibold uppercase tracking-wider text-sm mb-3">
          Total Hours
        </span>
        <span className="text-7xl md:text-8xl font-extrabold text-rose-900 mb-10">
          30,456
        </span>
        
        {/* Interactive Average Bar */}
        <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 shadow-inner w-full flex flex-col sm:flex-row items-center justify-center gap-4 text-xl font-medium text-slate-700">
          <span>On average, I watch</span>
          
          {/* Interactive Text Box */}
          <div className="relative flex items-center">
            <input 
              type="number" 
              value={watchPercentage}
              onChange={(e) => setWatchPercentage(e.target.value)}
              className="w-24 h-14 px-2 text-center text-3xl font-bold text-rose-600 bg-white border-2 border-rose-300 rounded-xl shadow-sm focus:outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/20 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              min="0"
              max="100"
            />
            <span className="absolute right-3 text-2xl font-bold text-rose-400 pointer-events-none">
              %
            </span>
          </div>
          
          <span>of the videos I click on.</span>
        </div>
      </div>
    </div>
  );
};


  return (
    <>
      <div className="min-h-svh bg-slate-50 text-slate-700">
        <header className="px-6 py-4">
          <div>
            <img 
              src={LogoL}
              alt="StatsHero Logo"
              className="w-8"
            />
          </div>
        </header>

        <main className="mx-auto flex max-w-7xl flex-col px-6 pb-16">
          <h1 className="mb-10 text-center text-6xl font-semibold tracking-tight text-slate-900">
            Welcome to StatsHero!
          </h1>

          <section className="grid items-center gap-12 md:grid-cols-2">
            <div className="space-y-6 text-left text-lg leading-relaxed">
              <p>
                You may be surprised by how much time you spend watching YouTube videos.
                I sure was, and that's why I built <b>StatsHero</b>!
                <br />
                <br />
                <b>StatsHero</b> turns your YouTube activity into clear, engaging insights.
                These include time period comparisons, most watched channels, and much more data 
                that is tailorable to your own preferences with custom filters. Data is displayed 
                in a variety of charts and graphs for easy viewing and practical analysis.
                (Here are some example charts and graphs!)
              </p>
              <p>
                To use <b>StatsHero</b>, you must use Google Takeout to export your YouTube activity,
                and then you must upload the file called "MyActivity.json" using the button below.{' '}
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
                is only used to gather YouTube video metadata. Personal data is never stored or shared with third parties.
              </p>
            </div>

            <div className="relative mx-auto h-64 w-full max-w-sm">
              <div className="absolute top-8 left-0 z-0 h-40 w-52 rotate-[-8deg] rounded-xl bg-violet-200 shadow-lg"></div>
              <div className="absolute top-4 right-4 z-10 h-36 w-48 rotate-[6deg] rounded-xl bg-sky-200 shadow-lg"></div>
              <img
                src={heroImg}
                alt="Placeholder preview"
                className="absolute bottom-2 left-10 z-20 h-44 w-auto rotate-[3deg] rounded-xl object-cover shadow-xl"
              />
            </div>
          </section>

          <div className="mt-16 flex flex-col items-center gap-3">
            <label
              htmlFor="takeout-upload"
              className="cursor-pointer rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white hover:bg-blue-400"
            >
              Upload Takeout file
            </label>
            <input
              id="takeout-upload"
              type="file"
              accept=".json"
              className="sr-only"
              onChange={(event) => {
                setSelectedFilename(event.target.files?.[0]?.name ?? 'No file selected');
                handleFileUpload(event);
              }}
            />
            {isParsing && <p>Parsing gigabytes of data...</p>}
            {parsedData.length > 0 && (<p>Found {parsedData.length} videos. (Latest: {parsedData[0].title})</p>
      )}
            <p className="text-sm text-slate-500">{selectedFilename}</p>
          </div>


          {/* RESULTS PAGE */}
          {selectedFilename === 'MyActivity.json' && (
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
              {/* BAR GRAPHS */}
              <IntroStickers />
                <BarGraph title="Number of Videos" data={chartData} showIntervalTabs />
                <span className="mt-1 mb-40 flex justify-center text-lg font-medium text-slate-600">Fun Fact: You watched {highestWatchDay?.count} videos on {highestWatchDay?.date}, the most out of any day!</span>
                <BarGraph title="Most Watched Channels" data={channelMetrics.chartData} />
                <span className="mt-1 mb-40 flex justify-center text-lg font-medium text-slate-600">Fun Fact: Over half of the videos you've watched are from {channelMetrics.fiftyPercent} different channels!</span>
              {/* PIE CHARTS */}
                <div className="grid grid-cols-2 gap-2 md:gap-4">
                  <PieGraph title="Time When Videos are Watched" data={pieTimeData} />
                  <PieGraph title="Length of Videos" data={videoLengthData} />
                  <PieGraph title="Video Publish Date Relative to Your Watch Date" data={publishDateData} />
                  <PieGraph title="Videos by YouTube Category" data={categoryPieData} />
                </div>
              {/* LEADERBOARD CHARTS */} 
                <LeaderboardChart title="Most Watched Videos" data={topVideosData} />
                <LeaderboardChart title="Longest Binges (Streak of Videos by the Same Channel)" data={longestBingeData} />
              {/* WORD CLOUD CHARTS */}
                <WordCloudChart title="Your Video Titles" data={titleWordCloudData} />
                <WordCloudChart title="Your Video Topics" data={videoTopicData} />
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Help Pop-Up */}
      <div className={`fixed inset-0 z-50 ${isHelpOpen ? '' : 'hidden'}`}>
        <div className="absolute inset-0 bg-black/40" onClick={closeHelpModal}></div>
        <div className="relative flex min-h-full items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="takeout-help-title"
            className="relative w-full max-w-4xl rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id="takeout-help-title" className="text-3xl font-semibold text-slate-900">
                How to get your Google Takeout file
              </h2>
              <button
                ref={helpCloseRef}
                type="button"
                className="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                aria-label="Close"
                onClick={closeHelpModal}
              >
                &times;
              </button>
            </div>
            <ol className="list-decimal space-y-3 pl-5 text-left text-lg leading-relaxed text-slate-700">
              {/* Main Step 1 */}
              <li>
                Go to{" "}
                <a
                  href="https://takeout.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer font-medium text-blue-500 underline hover:text-blue-400"
                >
                  Google Takeout
                </a>{" "}
                and sign in with the Google account you use for YouTube.
              </li>
              
              {/* Main Step 2 */}
              <li>
                In <b>Step 1: Select data to include</b>, complete the following:
                {/* Sub-steps nested directly inside step 2 */}
                <ul className="mt-1.5 list-none space-y-1.5 pl-4 text-slate-600">
                  <li>
                    <span className="font-semibold text-slate-800">a.</span> Deselect all products, then scroll down and select "My Activity".
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">b.</span> Click "All activity data included", then "Deselect All", select "YouTube", and click "OK".
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">c.</span> Click "Multiple formats", change "Activity records" from "HTML" to "JSON", and click "OK".
                  </li>
                </ul>
              </li>
              
              {/* Main Step 3 */}
              <li>
                In <b>Step 2: Choose file type, frequency & destination</b>, complete the following:
                <ul className="mt-1.5 list-none space-y-1.5 pl-4 text-slate-600">
                  <li>
                    <span className="font-semibold text-slate-800">a.</span> Select your preferred destination, and select "Export once" for the frequency.
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">b.</span> Select ".zip" for the file type, and "2 GB" for the file size. (The file will be much smaller than 2 GB)
                  </li>
                  <li>
                    <span className="font-semibold text-slate-800">c.</span> Click "Create export" and wait for your Takeout data to be collected. (This can take a while, so feel free to come back once it's done.)
                  </li>
                </ul>
              </li>

              {/* Main Steps 4 & 5 */}
              <li>
                Once it's finished, retrieve the export from your preferred destination and unzip it.
              </li>

              <li>
                Go to{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-base text-slate-800">
                  Takeout &gt; My Activity &gt; YouTube &gt; MyActivity.json
                </code>
              , and upload that file to the website!
              </li>
            </ol>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                className="cursor-pointer rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-400"
                onClick={closeHelpModal}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className={`fixed inset-0 z-50 ${isSettingsOpen ? '' : 'hidden'}`}>
        <div className="absolute inset-0 bg-black/40" onClick={closeSettingsModal}></div>
        <div className="relative flex min-h-full items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            className="relative max-h-[calc(100svh-2rem)] w-full max-w-6xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id="settings-title" className="text-4xl">Custom Filters</h2>
              <button
                ref={settingsCloseRef}
                type="button"
                className="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                aria-label="Close"
                onClick={closeSettingsModal}
              >
                &times;
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="mt-4 min-h-[450px]">
                <label className="mb-1 block text-lg font-medium text-slate-700">
                  Custom Data Range
                </label>
                <label className="mb-3 block text-md text-slate-700">
                  Select a quick filter button or a range of dates on the calendar to only visualize data from that range.
                </label>
                <div className="mb-5 flex flex-wrap gap-2">
                  {quickFilters.map((filter) => {
                    const isActive = activeQuickFilter === filter.label

                    return (
                      <button
                        key={filter.label}
                        type="button"
                        aria-pressed={isActive}
                        className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50'
                        }`}
                        onClick={() => {
                          setSelectedRange(getQuickFilterRange(filter))
                          setActiveQuickFilter(filter.label)
                        }}
                      >
                        {filter.label}
                      </button>
                    )
                  })}
                </div>
                <DayPicker
                  mode="range"
                  captionLayout="dropdown"
                  selected={selectedRange}
                  onSelect={(range) => {
                    setSelectedRange(range)
                    setActiveQuickFilter(undefined)
                  }}
                />
                {selectedRange?.from && selectedRange.to && (
                  <p className="mt-3 text-sm font-medium text-slate-700" aria-live="polite">
                    Range Selected:{' '}
                    {rangeDateFormatter.format(selectedRange.from)}
                    {' - '}
                    {rangeDateFormatter.format(selectedRange.to)}
                  </p>
                )}
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked className="w-4 h-4 cursor-pointer" />
                <span>Exclude Repeat Videos Within One Week (Recommended)</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="w-4 h-4 cursor-pointer" />
                <span>Exclude Videos Labeled as Music</span>
              </label>
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
                  onClick={closeSettingsModal}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

createRoot(document.getElementById('app')!).render(<App />)