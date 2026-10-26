import { useEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Sector, type PieSectorDataItem, Cell } from 'recharts'
import { Wordcloud as VisxWordCloud } from '@visx/wordcloud'
import { scaleLog } from '@visx/scale'
import { ParentSize } from '@visx/responsive'
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import './style.css'
import heroImg from './assets/hero.png'
import LogoL from './assets/Logo_L.svg'

{/* Bar Graph Data & Component */}
const chartData = [
  { label: 'Jan', x: 4000, y: 2400 },
  { label: 'Feb', x: 3000, y: 1398 },
  { label: 'Mar', x: 2000, y: 9800 },
  { label: 'Apr', x: 2780, y: 3908 },
  { label: 'May', x: 1890, y: 4800 },
  { label: 'Jun', x: 2390, y: 3800 },
];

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
            12,345
          </span>
        </div>
        
        {/* Total Channels Sticker */}
        <div className="flex-1 min-w-[280px] bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-3xl p-8 shadow-sm flex flex-col items-center transform transition-all hover:-translate-y-1 hover:shadow-md">
          <span className="text-purple-600 font-semibold uppercase tracking-wider text-sm mb-3">
            Total Channels
          </span>
          <span className="text-6xl md:text-7xl font-extrabold text-purple-900">
            456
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

const BarGraph = ({ title = "" }: { title?: string }) => {
  return (
    <div className="relative min-h-svh bg-white flex flex-col justify-center items-center">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      
      <div className="w-full max-w-4xl h-[500px] mx-auto my-auto bg-white p-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis dataKey="label" tick={{ fill: '#64748B' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fill: '#64748B' }} tickLine={false} axisLine={false} />
            <Tooltip 
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }}/>
            <Bar dataKey="x" name="Watch Time (Mins)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="y" name="Videos Clicked" fill="#38bdf8" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

{/* Pie Chart Data & Component */}
const pieData = [
  { name: 'Chrome', value: 400, fill: '#8b5cf6' },
  { name: 'Safari', value: 300, fill: '#38bdf8' },
  { name: 'Firefox', value: 100, fill: '#f43f5e' },
  { name: 'Edge', value: 200, fill: '#fbbf24' },
];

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

const PieGraph = ({ title = "Device Breakdown (Preview)" }: { title?: string }) => {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };
  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center">
      <span className="absolute top-1 text-2xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            activeIndex={activeIndex}
            activeShape={renderActiveShape}
            data={pieData}
            cx="50%"
            cy="50%"
            innerRadius="30%"
            outerRadius="60%"
            dataKey="value"
            onMouseEnter={onPieEnter}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

{/* Leaderboard Data & Component */}
const rawLeaderboardData = [
  { channel: 'Kurzgesagt', minutes: 420 },
  { channel: 'MrBeast', minutes: 1150 },
  { channel: 'Fireship', minutes: 640 },
  { channel: 'Marques Brownlee', minutes: 1420 },
  { channel: 'Veritasium', minutes: 890 },
];

const sortedData = [...rawLeaderboardData].sort((a, b) => b.minutes - a.minutes);

const LeaderboardChart = ({ title = "Top Channels (Preview)" }: { title?: string }) => {
  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center p-8">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      <div className="w-full max-w-4xl h-[400px] mt-12 bg-white p-6 rounded-xl shadow-sm">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={sortedData}
            margin={{ top: 10, right: 30, left: 40, bottom: 0 }}
          >
            <XAxis type="number" hide />
            <YAxis 
              type="category" 
              dataKey="channel" 
              axisLine={true} 
              tickLine={false} 
              tick={{ fill: '#475569', fontSize: 14, fontWeight: 500 }} 
            />
            <Tooltip 
              cursor={{ fill: '#f1f5f9' }}
              contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey="minutes" radius={[0, 4, 4, 0]} barSize={32}>
              {sortedData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`} 
                  fill={index === 0 ? '#8b5cf6' : '#93c5fd'} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

{/* Word Cloud Data & Component */}
const wordCloudData = [
  { text: 'Elden Ring', value: 120 },
  { text: 'React', value: 95 },
  { text: 'Tailwind', value: 80 },
  { text: 'Podcast', value: 65 },
  { text: 'Gaming', value: 55 },
  { text: 'Tutorial', value: 45 },
  { text: 'Tech', value: 40 },
  { text: 'Vite', value: 30 },
  { text: 'Python', value: 25 },
];

const CLOUD_COLORS = ['#8b5cf6', '#38bdf8', '#f43f5e', '#fbbf24', '#a855f7', '#6366f1'];

const WordCloudChart = ({ title = "Top Topics (Preview)" }: { title?: string }) => {
  const fontScale = useMemo(() => {
    const values = wordCloudData.map((w) => w.value);
    return scaleLog({
      domain: [Math.min(...values), Math.max(...values)],
      range: [18, 72], // Min and max font sizes
    });
  }, []);

  return (
    <div className="relative min-h-svh bg-white flex flex-col items-center justify-center p-8">
      <span className="top-1 text-4xl font-medium text-slate-700 flex justify-center">
        {title}
      </span>
      <div className="w-full max-w-4xl h-[400px] mt-12 bg-white p-6 rounded-xl shadow-sm flex items-center justify-center">
        {/* ParentSize dynamically passes width & height down to VisxWordCloud */}
        <ParentSize>
          {({ width, height }) => (
            <VisxWordCloud
              words={wordCloudData}
              width={width}
              height={height}
              fontSize={(w) => fontScale(w.value)}
              font="Inter, sans-serif"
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
              onChange={(event) => setSelectedFilename(event.target.files?.[0]?.name ?? 'No file selected')}
            />
            <p className="text-sm text-slate-500">{selectedFilename}</p>
          </div>


          {/* RESULTS PAGE */}
          {selectedFilename != 'MyActivity.json' && (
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
                <BarGraph title="Number of Videos" />
                <BarGraph title="Most Watched Channels" />
              {/* PIE CHARTS */}
                <div className="grid grid-cols-2">
                  <PieGraph title="Time When Videos are Watched" />
                  <PieGraph title="Length of Videos" />
                  <PieGraph title="Video Publish Date Relative to Your Watch Date" />
                  <PieGraph title="Videos by YouTube Category" />
                </div>
              {/* LEADERBOARD CHARTS */} 
                <LeaderboardChart title="Most Watched Videos" />
                <LeaderboardChart title="Longest Binges (Streak of Videos by the Same Channel)" />
              {/* WORD CLOUD CHARTS */}
                <WordCloudChart title="Your Video Titles" />
                <WordCloudChart title="Your Video Topics" />
              </div>
            </section>
          )}
        </main>
      </div>

      // Help Pop-Up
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