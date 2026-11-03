import { useEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Sector, type PieSectorDataItem, Cell, LabelList } from 'recharts'
import { Wordcloud as VisxWordCloud } from '@visx/wordcloud'
import { scaleLog } from '@visx/scale'
import { ParentSize } from '@visx/responsive'
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import './style.css'
import heroImg from './assets/hero.png'
import LogoL from './assets/Logo_L.svg'

type BarGraphDatum = { label: string; x: number };


const videoLengthData = [
  { name: '<2 minutes', value: 320, fill: '#16a34a' },
  { name: '2-5 minutes', value: 850, fill: '#22c55e' },
  { name: '5-10 minutes', value: 1420, fill: '#84cc16' },
  { name: '10-30 minutes', value: 1890, fill: '#eab308' },
  { name: '30-60 minutes', value: 740, fill: '#f97316' },
  { name: '1-2 hours', value: 310, fill: '#ef4444' },
  { name: '2-3 hours', value: 115, fill: '#b91c1c' },
  { name: '3+ hours', value: 45, fill: '#7f1d1d' },
];

const publishDateData = [
  { name: '<1 day ago', value: 210, fill: '#10b981' },
  { name: '1-7 days ago', value: 980, fill: '#06b6d4' },
  { name: '1-4 weeks ago', value: 1650, fill: '#0ea5e9' },
  { name: '1-6 months ago', value: 1410, fill: '#3b82f6' },
  { name: '6-12 months ago', value: 820, fill: '#6366f1' },
  { name: '1-5 years ago', value: 540, fill: '#8b5cf6' },
  { name: '5-10 years ago', value: 230, fill: '#64748b' },
  { name: '10+ years ago', value: 85, fill: '#334155' },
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
            margin={{ top: 10, right: 200, left: 100, bottom: 0 }}
          >
            <XAxis type="number" />
            <YAxis 
              type="category"
              dataKey="label"
              axisLine={true} 
              tickLine={false} 
              width={180} // Gives labels enough room to breathe
              tick={{ fill: '#475569', fontSize: 12, fontWeight: 500 }} 
            />
            <Tooltip 
              cursor={{ fill: '#f1f5f9' }}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={128}>
              <LabelList 
                dataKey="label" 
                position="insideLeft" 
                fill="#ffffff" 
                offset={16} 
                fontSize={10} 
                fontWeight={500} 
              />
              {sortedData.map((entry, index) => {
                const medalColors = [
                  '#fbbf24', 
                  '#94a3b8', 
                  '#d97706'  
                ];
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

const TITLE_STOP_WORDS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'each', 'every', 'all', 'both', 
  'some', 'any', 'few', 'more', 'most', 'other', 'another', 'such', 'no', 'nor',
  'and', 'or', 'but', 'if', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 
  'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 
  'again', 'further', 'then', 'once', 'so', 'than', 'too', 'very',
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 
  'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 
  'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which', 
  'who', 'whom', 'whose',
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 
  'do', 'does', 'did', 'doing', 'would', 'should', 'could', 'ought', 'can', 'will', 'shall',
  'may', 'might', 'must',
  'im', 'youre', 'hes', 'shes', 'its', 'were', 'theyre', 'ive', 'youve', 'weve', 'theyve',
  'id', 'youd', 'hed', 'shed', 'wed', 'theyd', 'ill', 'youll', 'hell', 'shell', 'well', 'theyll',
  'isnt', 'arent', 'wasnt', 'werent', 'hasnt', 'havent', 'hadnt', 'doesnt', 'dont', 'didnt', 
  'wont', 'wouldnt', 'shant', 'shouldnt', 'cant', 'cannot', 'couldnt', 'mustnt', 'lets', 'thats', 
  'whos', 'whats', 'heres', 'theres', 'whens', 'wheres', 'whys', 'hows',
  'here', 'there', 'when', 'where', 'why', 'how', 'just', 'now', 'also', 'really', 'even', 
  'much', 'still', 'never', 'always', 'ever', 'get', 'got', 'getting', 'make', 'made', 'making',
  'go', 'goes', 'going', 'gone', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'take', 'took', 
  'taken', 'come', 'came', 'say', 'said', 'like', 'good', 'bad', 'new', 'one', 'two',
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
];

const CLOUD_COLORS = [
  '#8b5cf6', '#38bdf8', '#f43f5e', '#fbbf24', '#a855f7', '#6366f1',
  '#14b8a6', '#10b981', '#22c55e', '#84cc16', '#eab308', '#f97316', 
  '#ef4444', '#ec4899', '#d946ef', '#06b6d4', '#3b82f6', '#0ea5e9', 
  '#4f46e5', '#7c3aed', '#fb7185', '#fb923c', '#2dd4bf', '#a3e635', 
  '#f472b6', '#22d3ee'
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
      range: [18, 72],
    });
  }, [data]);

  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center p-8">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      <div className="w-full max-w-7xl h-[70vh] mt-12 bg-white p-6 rounded-xl flex items-center justify-center">
        <ParentSize>
          {({ width, height }) => (
            <VisxWordCloud
              words={data}
              width={width}
              height={height}
              fontSize={(w) => fontScale(w.value)}
              font="Playfair Display, serif" 
              padding={4}
              spiral="archimedean"
              rotate={0}
              random={() => 0.5}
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
  // --- New Metadata Fields ---
  duration?: number;
  publish_date?: string;
  category_id?: number;
  topic_categories?: string[];
}

interface VideoMetadata extends YouTubeActivity {
  id: string;
}

const isVideoMetadata = (item: unknown): item is VideoMetadata =>
  typeof item === 'object'
  && item !== null
  && 'id' in item
  && typeof item.id === 'string';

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
      if (message.type === 'error') {
        reject(new Error(message.message));
      } else {
        resolve(message.data);
      }
    }
  };
  worker.onerror = (event) => {
    worker.terminate();
    reject(new Error(event.message || 'The background parser stopped unexpectedly.'));
  };
  worker.postMessage({ file });
});

function App() {
  const [selectedFilename, setSelectedFilename] = useState('No file selected')
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const helpButtonRef = useRef<HTMLButtonElement>(null)
  const helpCloseRef = useRef<HTMLButtonElement>(null)
  
  // Custom Filter States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>()
  const [activeQuickFilter, setActiveQuickFilter] = useState<QuickFilter['label'] | undefined>('All Data')
  const [excludeRepeats, setExcludeRepeats] = useState<boolean>(true);
  const [excludeMusic, setExcludeMusic] = useState<boolean>(false);
  
  const settingsButtonRef = useRef<HTMLButtonElement>(null)
  const settingsCloseRef = useRef<HTMLButtonElement>(null)
  const [parsedData, setParsedData] = useState<YouTubeActivity[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
  if (parsedData.length === 0) return;

  const videosWithMetadata = parsedData.filter(v => v.duration !== undefined);
  const totalSeconds = videosWithMetadata.reduce((acc, v) => acc + (v.duration || 0), 0);
  
  console.group("🚀 StatsHero Data Pipeline Test");
  console.log(`Total Videos Parsed (Wasm):`, parsedData.length);
  console.log(`Videos with Merged Metadata (Python/API):`, videosWithMetadata.length);
  console.log(`Total Watch Time: ${(totalSeconds / 3600).toFixed(2)} hours`);
  
  const sampleCategories = new Set(videosWithMetadata.map(v => v.category_id).filter(c => c !== undefined));
  console.log(`Unique Category IDs Found:`, Array.from(sampleCategories));
  
  console.log("🔍 Sample of 3 fully merged video objects:");
  console.log(videosWithMetadata.slice(0, 3));
  console.groupEnd();
  }, [parsedData]);

  useEffect(() => {
    if (isHelpOpen) {
      helpCloseRef.current?.focus()
    }
  }, [isHelpOpen])

  useEffect(() => {
    if (!isHelpOpen) return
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

  useEffect(() => {
    if (isSettingsOpen) {
      settingsCloseRef.current?.focus()
    }
  }, [isSettingsOpen])

  useEffect(() => {
    if (!isSettingsOpen) return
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
    setProcessingStage('Preparing your file...');
    setUploadError(null);
    setParsedData([]);

    try {
      if (file.size === 0) {
        throw new Error('The selected file is empty.');
      }

      const extractedData = await parseTakeoutInWorker(file, setProcessingStage);
      if (extractedData.length === 0) {
        throw new Error('No YouTube activity was found. Please select your MyActivity.json file from Google Takeout.');
      }

      const uniqueIds = new Set<string>();
      extractedData.forEach(video => {
        if (video.titleUrl && video.titleUrl.includes('watch?v=')) {
          const id = video.titleUrl.split('watch?v=')[1].substring(0, 11);
          uniqueIds.add(id);
        }
      });

      let metadata: VideoMetadata[] = [];
      if (uniqueIds.size > 0) {
        setProcessingStage(`Looking up metadata for ${uniqueIds.size.toLocaleString()} videos...`);
        const apiBaseUrl = (import.meta.env.VITE_API_URL
          || (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin)).replace(/\/+$/, '');
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 5 * 60 * 1000);
        let response: Response;
        try {
          response = await fetch(`${apiBaseUrl}/api/metadata`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ video_ids: Array.from(uniqueIds) }),
            signal: controller.signal,
          });
        } catch (error) {
          if (controller.signal.aborted) {
            throw new Error('The metadata request timed out. Please try again later.');
          }
          throw new Error(`Could not reach the metadata service: ${error instanceof Error ? error.message : 'network error'}`);
        } finally {
          window.clearTimeout(timeoutId);
        }

        if (!response.ok) {
          const responseText = await response.text();
          let detail = responseText;
          try {
            const body = JSON.parse(responseText) as { detail?: unknown };
            if (typeof body.detail === 'string') detail = body.detail;
          } catch {
            // Keep the response text so the server error is still visible.
          }
          throw new Error(`Metadata service returned ${response.status}${detail ? `: ${detail}` : ''}`);
        }

        const body = await response.json() as { metadata?: unknown };
        if (!Array.isArray(body.metadata) || !body.metadata.every(isVideoMetadata)) {
          throw new Error('The metadata service returned an invalid response.');
        }
        metadata = body.metadata;
      }

      // 4. Create a quick lookup map for the metadata
      const metadataMap = new Map(metadata.map((item) => [item.id, item]));

      // 5. Merge the Wasm watch history with the Python metadata
      const mergedData = extractedData.map(video => {
        let id = null;
        if (video.titleUrl && video.titleUrl.includes('watch?v=')) {
          id = video.titleUrl.split('watch?v=')[1].substring(0, 11);
        }
        
        const meta = id ? metadataMap.get(id) : null;
        
        return {
          ...video,
          duration: meta?.duration,
          publish_date: meta?.publish_date,
          category_id: meta?.category_id,
          topic_categories: meta?.topic_categories,
        };
      });

      setParsedData(mergedData);
      
    } catch (error) {
      console.error("Error processing file:", error);
      setUploadError(error instanceof Error ? error.message : 'An unexpected error occurred while processing the file.');
    } finally {
      setIsParsing(false);
      setProcessingStage(null);
    }
  };


  // --- CORE DATA FILTER PIPELINE --- //
  const filteredData = useMemo(() => {
    let data = parsedData;

    // 1. Filter by Date Range
    if (selectedRange?.from && selectedRange?.to) {
      const start = selectedRange.from.getTime();
      const end = new Date(selectedRange.to).setHours(23, 59, 59, 999);
      data = data.filter(video => {
        if (!video.time) return false;
        const time = Date.parse(video.time);
        return !isNaN(time) && time >= start && time <= end;
      });
    }

    // 2. Exclude Music
    if (excludeMusic) {

    }

    // 3. Exclude Repeats within One Week
    if (excludeRepeats) {
      // Sort chronologically (oldest first) to safely evaluate trailing 7-day watch history
      const chronologicalData = [...data].sort((a, b) => {
        const timeA = a.time ? Date.parse(a.time) : 0;
        const timeB = b.time ? Date.parse(b.time) : 0;
        return timeA - timeB;
      });

      const seenVideos = new Map<string, number>(); 
      const validSet = new Set<YouTubeActivity>();

      for (let i = 0; i < chronologicalData.length; i++) {
        const video = chronologicalData[i];
        if (!video.titleUrl || !video.time) {
          validSet.add(video);
          continue;
        }

        const time = Date.parse(video.time);
        if (isNaN(time)) {
          validSet.add(video);
          continue;
        }

        const lastSeen = seenVideos.get(video.titleUrl);
        // 604,800,000 ms = exactly 7 days
        if (lastSeen && (time - lastSeen) < 604800000) {
          continue; 
        }

        seenVideos.set(video.titleUrl, time);
        validSet.add(video);
      }

      // Restore original sorting order
      data = data.filter(video => validSet.has(video));
    }

    return data;
  }, [parsedData, selectedRange, excludeMusic, excludeRepeats]);


  const uniqueChannels = useMemo(() => {
    const channels = new Set<string>();
    for (const video of filteredData) {
      if (video.channelName) {
        channels.add(video.channelName);
      }
    }
    return channels;
  }, [filteredData]);

  const intervals: TimeFilter[] = ['By Day', 'By Week', 'By Month', 'By Year'];
  type TimeFilter = 'By Day' | 'By Week' | 'By Month' | 'By Year';
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('By Day');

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
  }, [filteredData, timeFilter]);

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

    const winningDate = new Date(maxTimestamp);
    const formattedDate = winningDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });

    return { count: maxCount, date: formattedDate };
  }, [filteredData]); 

  const channelMetrics = useMemo(() => {
    if (!filteredData || filteredData.length === 0) {
      return { chartData: [], fiftyPercent: 0 };
    }

    const channelCounts = new Map<string, number>();
    let totalVideosWithChannels = 0;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.channelName) continue; 

      channelCounts.set(
        video.channelName, 
        (channelCounts.get(video.channelName) || 0) + 1
      );
      totalVideosWithChannels++;
    }

    const sortedChannels = Array.from(channelCounts.entries())
      .sort((a, b) => b[1] - a[1]); 

    const fiftyPercentThreshold = totalVideosWithChannels / 2;
    let runningSum = 0;
    let fiftyPercent = 0;

    for (let i = 0; i < sortedChannels.length; i++) {
      runningSum += sortedChannels[i][1];
      fiftyPercent++;
      
      if (runningSum >= fiftyPercentThreshold) break;
    }

    const chartData = sortedChannels
      .slice(0, 16)
      .map(([channelName, count]) => ({
        label: channelName,
        x: count,
      }));

    return { chartData, fiftyPercent };
  }, [filteredData]);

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
    const timeSlots = [
      { name: '12:00am - 3:00am', fill: '#111827', value: 0 }, 
      { name: '3:00am - 6:00am',  fill: '#3b0764', value: 0 }, 
      { name: '6:00am - 9:00am',  fill: '#f97316', value: 0 }, 
      { name: '9:00am - 12:00pm', fill: '#7dd3fc', value: 0 }, 
      { name: '12:00pm - 3:00pm', fill: '#0ea5e9', value: 0 }, 
      { name: '3:00pm - 6:00pm',  fill: '#fbbf24', value: 0 }, 
      { name: '6:00pm - 9:00pm',  fill: '#be185d', value: 0 }, 
      { name: '9:00pm - 12:00am', fill: '#1e1e3f', value: 0 }, 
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

  const topVideosData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];

    const videoCounts = new Map<string, { count: number; title: string; channel: string }>();

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      
      if (!video.title || !video.titleUrl) continue;

      let cleanTitle = video.title;
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      } else {
        continue;
      }

      if (
        cleanTitle === "a video that has been removed" || 
        cleanTitle === "Deleted video" ||
        cleanTitle.startsWith("http://") || 
        cleanTitle.startsWith("https://")
      ) {
        continue;
      }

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
        videoCounts.set(videoId, { 
          count: 1, 
          title: cleanTitle, 
          channel: channelName 
        });
      }
    }

    return Array.from(videoCounts.entries())
      .sort((a, b) => b[1].count - a[1].count) 
      .slice(0, 10)
      .map(([id, data]) => ({
        label: data.title,
        channel: data.channel,
        value: data.count,
        url: `https://www.youtube.com/watch?v=${id}`, 
      }));
  }, [filteredData]);

  const longestBingeData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];

    const channelStreaks = new Map<string, number>();

    let currentChannel: string | null = null;
    let currentStreak = 0;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];

      const isAd = 
        !video.channelName ||
        video.channelName === "Unknown Channel" ||
        video.channelName.trim() === "" ||
        video.title === "Watched an ad" ||
        video.title?.startsWith("Watched an ad") ||
        video.titleUrl?.includes("googleads") ||
        video.titleUrl?.includes("doubleclick") ||
        video.titleUrl?.includes("/pagead/");

      if (isAd) continue; 

      const channelName = video.channelName;

      if (channelName === currentChannel) {
        currentStreak += 1;
      } else {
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

    if (currentChannel && currentStreak > 0) {
      channelStreaks.set(
        currentChannel, 
        Math.max(channelStreaks.get(currentChannel) || 0, currentStreak)
      );
    }

    return Array.from(channelStreaks.entries())
      .sort((a, b) => b[1] - a[1]) 
      .slice(0, 10)
      .map(([channel, streak]) => ({
        label: channel,
        value: streak,
      }));
  }, [filteredData]);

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

      const tokens = cleanTitle.match(tokenRegex);
      if (!tokens) continue;

      const seenInTitle = new Set<string>();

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

      const processedTokens = tokens.map(token => {
        const lower = token.toLowerCase();
        const cleanLower = lower.replace(/['’]/g, '');
        const isValid = 
          cleanLower.length >= 2 && 
          !/^\d+$/.test(cleanLower) && 
          !TITLE_STOP_WORDS.has(cleanLower);
          
        return { original: token, cleanLower, isValid };
      });

      for (let j = 0; j < processedTokens.length - 1; j++) {
        const current = processedTokens[j];
        const next = processedTokens[j + 1];
        
        if (current.isValid && next.isValid) {
          const bigramLower = `${current.cleanLower} ${next.cleanLower}`;
          const bigramOriginal = `${current.original} ${next.original}`;
          recordPhrase(bigramLower, bigramOriginal);
        }
      }
    }

    const sortedWords = Array.from(wordMap.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 100);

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
  }, [filteredData]);

  const IntroStickers = () => {
    const [watchPercentage, setWatchPercentage] = useState<number | string>(100);

    return (
      <div className="relative min-h-[80svh] bg-white flex flex-col justify-center items-center py-16 px-6 gap-6">
        <h2 className="text-4xl md:text-5xl font-bold text-slate-800 tracking-tight">
          Your results are ready!
        </h2>
        <h2 className="text-2xl">
          At any time, press "Customize Filters" to change the data displayed. (Highly Recommended)
        </h2>
        
        <div className="flex flex-wrap justify-center gap-6 w-full max-w-4xl">
          <div className="flex-1 min-w-[280px] bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-3xl p-8 shadow-sm flex flex-col items-center transform transition-all hover:-translate-y-1 hover:shadow-md">
            <span className="text-blue-600 font-semibold uppercase tracking-wider text-sm mb-3">
              Total Videos
            </span>
            <span className="text-6xl md:text-7xl font-extrabold text-blue-900">
              {filteredData.length}
            </span>
          </div>
          
          <div className="flex-1 min-w-[280px] bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-3xl p-8 shadow-sm flex flex-col items-center transform transition-all hover:-translate-y-1 hover:shadow-md">
            <span className="text-purple-600 font-semibold uppercase tracking-wider text-sm mb-3">
              Total Channels
            </span>
            <span className="text-6xl md:text-7xl font-extrabold text-purple-900">
              {uniqueChannels.size}
            </span>
          </div>
        </div>

        <div className="w-full max-w-4xl bg-gradient-to-br from-rose-50 to-rose-100 border border-rose-200 rounded-3xl p-10 shadow-sm flex flex-col items-center text-center transform transition-all hover:shadow-md">
          <span className="text-rose-600 font-semibold uppercase tracking-wider text-sm mb-3">
            Total Hours
          </span>
          <span className="text-7xl md:text-8xl font-extrabold text-rose-900 mb-10">
            30,456
          </span>
          
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 shadow-inner w-full flex flex-col sm:flex-row items-center justify-center gap-4 text-xl font-medium text-slate-700">
            <span>On average, I watch</span>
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
              disabled={isParsing}
              onChange={(event) => {
                const file = event.target.files?.[0];
                setSelectedFilename(file?.name ?? 'No file selected');
                handleFileUpload(event);
                event.currentTarget.value = '';
              }}
            />
            {processingStage && <p role="status" aria-live="polite">{processingStage}</p>}
            {uploadError && <p role="alert" className="text-sm text-red-600">{uploadError}</p>}
            {filteredData.length > 0 && (<p>Found {filteredData.length} videos. (Latest: {filteredData[0].title})</p>
      )}
            <p className="text-sm text-slate-500">{selectedFilename}</p>
          </div>

          {selectedFilename === 'MyActivity.json' && parsedData.length > 0 && (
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
              <IntroStickers />
                <BarGraph title="Number of Videos" data={chartData} showIntervalTabs />
                <span className="mt-1 mb-40 flex justify-center text-lg font-medium text-slate-600">Fun Fact: You watched {highestWatchDay?.count} videos on {highestWatchDay?.date}, the most out of any day!</span>
                <BarGraph title="Most Watched Channels" data={channelMetrics.chartData} />
                <span className="mt-1 mb-40 flex justify-center text-lg font-medium text-slate-600">Fun Fact: Over half of the videos you've watched are from {channelMetrics.fiftyPercent} different channels!</span>
                <div className="grid grid-cols-2 gap-2 md:gap-4">
                  <PieGraph title="Time When Videos are Watched" data={pieTimeData} />
                  <PieGraph title="Length of Videos" data={videoLengthData} />
                  <PieGraph title="Video Publish Date Relative to Your Watch Date" data={publishDateData} />
                  <PieGraph title="Videos by YouTube Category" data={categoryPieData} />
                </div>
                <LeaderboardChart title="Most Watched Videos" data={topVideosData} />
                <LeaderboardChart title="Longest Binges (Streak of Videos by the Same Channel)" data={longestBingeData} />
                <WordCloudChart title="Your Video Titles" data={titleWordCloudData} />
                <WordCloudChart title="Your Video Topics" data={videoTopicData} />
              </div>
            </section>
          )}
        </main>
      </div>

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
              <li>
                In <b>Step 1: Select data to include</b>, complete the following:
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
                <input 
                  type="checkbox" 
                  checked={excludeRepeats}
                  onChange={(e) => setExcludeRepeats(e.target.checked)}
                  className="w-4 h-4 cursor-pointer" 
                />
                <span>Exclude Repeat Videos Within One Week (Recommended)</span>
              </label>
              <label className="flex items-center gap-2">
                <input 
                  type="checkbox" 
                  checked={excludeMusic}
                  onChange={(e) => setExcludeMusic(e.target.checked)}
                  className="w-4 h-4 cursor-pointer" 
                />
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