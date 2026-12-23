import { useEffect, useRef, useState } from 'react';
import { DayPicker, type DateRange } from 'react-day-picker';
import 'react-day-picker/style.css';
import Logo from './assets/Logo.svg';
import chartImg from './assets/Chart.png';
import pie1Img from './assets/Pie1.png';
import pie2Img from './assets/Pie2.png';
import wordCloudImg from './assets/WordCloud.png';
import {
  IntroStickers,
  BarGraph,
  PieGraph,
  LeaderboardChart,
  WordCloudChart
} from './components/StatsCharts';
import { useAllStats } from './hooks/useAllStats';
import { useTakeoutUpload } from './hooks/useTakeoutUpload';
import type { TimeFilter } from './types';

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
  month: 'short',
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

//////////////////////////// Start of App ////////////////////////////
function App() {

  // Filename State
  const [selectedFilename, setSelectedFilename] = useState('');
  const { parsedData, isParsing, processingPercent, uploadError, handleFileUpload } = useTakeoutUpload();
  
  // Time Interval State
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

  // Gathers all data from hooks
  const {
    filteredData,
    weeksWithVideos,
    monthsWithVideos,
    startDate,
    endDate,
    uniqueChannels,
    totalHoursWatched,
    totalActiveDays,
    videoBarData,
    highestWatchDay,
    channelMetrics,
    channelPercent,
    pieTimeData,
    videoLengthData,
    publishDateData,
    categoryPieData,
    topVideosData,
    longestBingeData,
    wordCloudData,
  } = useAllStats({
    parsedData,
    selectedRange,
    excludeMusic,
    excludeShorts,
    excludeLong,
    excludeRepeats,
    timeFilter,
  });

  // Random Week & Random Month Button Functions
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

  // Frontend element layout
  return (
    <>
      <div className="min-h-svh overflow-x-hidden bg-white text-slate-700">
        {/* Logo */}
        <header className="px-4 py-4 sm:px-6">
          <div className="flex">
            <img src={Logo} alt="StatsHero Logo" className="w-8 mr-4"/>
            <p className="text-slate-500 text-sm"><span className="text-slate-800 text-2xl font-bold">StatsHero</span><br/ >© 2026 Josh-T-Works</p>
          </div>
        </header>
        <main className="mx-auto flex max-w-7xl flex-col px-4 pb-12 sm:px-6 md:pb-16">
          {/* Hero Section */}
          <h1 className="mb-8 text-center text-4xl font-semibold text-slate-800 sm:text-5xl md:mb-10 md:text-6xl">
            Welcome to StatsHero!
          </h1>

          <section className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
            {/* Text Left */}
            <div className="space-y-5 leading-relaxed md:space-y-6 md:text-lg">
              <p>
                Have you ever wanted a broad snapshot of your YouTube activity?
                Then you've come to the right place!
                <br /><br />
                <b>StatsHero</b> turns expansive YouTube activity into clear, engaging insights.
                These insights come in a variety of charts and illustrations,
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
                <b>StatsHero</b> processes your Takeout file locally in your browser. 
                Only public video IDs are sent to and retained by servers 
                to retrieve public video metadata. These IDs are not linked to your identity,
                and no other information from your Takeout file is stored or shared.
              </p>
            </div>

            {/* Images Right */}
            <div className="mx-auto flex h-64 w-full gap-2 sm:h-80 sm:gap-3 md:h-90">
              <div className="flex w-[30%] flex-col justify-between gap-3">
                <div className="h-[50%] w-full overflow-hidden">
                  <img 
                    src={pie1Img} 
                    alt="Left layout visual 1" 
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="h-[50%] w-full overflow-hidden">
                  <img 
                    src={pie2Img} 
                    alt="Left layout visual 2" 
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              <div className="flex w-[70%] flex-col gap-3">
                <div className="h-[40%] w-full overflow-hidden">
                  <img 
                    src={chartImg} 
                    alt="Top layout visual" 
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="h-[60%] w-full overflow-hidden">
                  <img 
                    src={wordCloudImg} 
                    alt="Right layout visual" 
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>
              
            </div>
          </section>

          {/* Upload Button & Text */}
          <div className="mt-16 flex flex-col items-center gap-3">
            <label htmlFor="takeout-upload" className="cursor-pointer rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white hover:bg-blue-400">
              Upload Takeout File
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
                void handleFileUpload(file);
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
              className="fixed top-3 right-3 z-40 min-h-11 cursor-pointer rounded-lg bg-blue-500 px-3 py-2 text-sm font-medium text-white hover:bg-blue-400 sm:top-4 sm:right-4 md:top-6 md:right-6 md:min-h-0 md:px-6 md:py-3"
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
                title="Number of Watched Videos" 
                data={videoBarData} 
                showIntervalTabs 
                timeFilter={timeFilter}
                setTimeFilter={setTimeFilter}
              />
              <p className="mx-auto mt-1 mb-16 max-w-6xl px-8 text-center text-base font-medium leading-relaxed sm:text-lg md:mb-40 md:text-xl">
                <b><u>Fun Fact</u>:</b> You watched <b className="text-red-500">{highestWatchDay?.count}</b> videos on <b>{highestWatchDay?.date}</b>, the most out of any day!
              </p>
              <BarGraph title="Most Watched Channels" data={channelMetrics.videoBarData} />
              <p className="mx-auto mt-1 mb-16 max-w-6xl px-8 text-center text-base font-medium leading-relaxed sm:text-lg md:mb-40 md:text-xl">
                <b><u>Fun Fact</u>:</b> Over half of your videos are from <b className="text-red-500">{channelMetrics.fiftyPercent}</b> channels (or <b className="text-red-500">{channelPercent}%</b> of your total identified channels)!
              </p>
              
              {/* Pie Charts */}
              <p className="mt-4 mb-16 px-4 text-center text-sm font-medium sm:text-base md:mt-10 md:mb-20 md:text-xl">(Tap or hover over the pie charts to see their data!)</p>
              <div className="grid grid-cols-1 gap-6 mb-6 md:grid-cols-2 md:gap-4 md:mb-20">
                <PieGraph title="When You Watched Videos" data={pieTimeData} tooltip="This is calculated using your device's current time zone, not the time zone where you watched from." />
                <PieGraph title="Length of Watched Videos" data={videoLengthData} />
              </div>
              <div className="grid grid-cols-1 gap-6 mb-6 md:grid-cols-2 md:gap-4">
                <PieGraph title="Age of Watched Videos" data={publishDateData} />
                <PieGraph title="YouTube Categories Watched" data={categoryPieData} />
              </div>

              {/* Leaderboards */}
              <LeaderboardChart title="Most Rewatched Videos" data={topVideosData} />
              <LeaderboardChart title="Longest Channel Binges" data={longestBingeData} />

              {/* Word Cloud */}
              <WordCloudChart title="Common Video Titles" data={wordCloudData} />

              {/* Final Message */}
              <div className="mx-auto w-full max-w-5xl rounded-lg bg-yellow-500 p-5 text-center sm:w-[90%] sm:p-6 md:w-[80%]">
                <h1 className="text-4xl font-semibold text-white sm:text-5xl md:text-6xl">And that's it!</h1>
                <p className="mt-4 text-base text-white font-medium sm:text-lg md:text-2xl">
                  <span className="font-bold text-xl md:text-3xl">Thank you</span>{' '}
                  for visiting my website. I hope you learned something new! :) <br /><br />
                  If you haven't already, I highly recommend applying some custom filters.
                  They can drastically change the visualized data and reveal more unique insights!<br /><br />
                  <span className="font-bold text-xl md:text-3xl">Have a nice day!</span><br />
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
      
      {/* Help Popup */}
      <div 
        className={`fixed inset-0 z-50 overflow-y-auto transition-opacity duration-200 ease-out ${
          isHelpOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-black/40" onClick={closeHelpModal}></div>
        <div className="relative flex min-h-full items-start justify-center p-3 sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="takeout-help-title" className="relative my-auto max-h-[calc(100svh-1.5rem)] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:max-h-[calc(100svh-2rem)] sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <h2 id="takeout-help-title" className="text-xl font-semibold text-slate-800 sm:text-2xl md:text-3xl">How to Get Your Google Takeout File</h2>
              <button ref={helpCloseRef} type="button" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-2xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800 md:h-auto md:w-auto px-4 py-4" aria-label="Close" onClick={closeHelpModal}>&times;</button>
            </div>
            <ol className="list-decimal space-y-3 pl-5 text-left text-sm leading-relaxed text-slate-700 sm:text-base md:text-lg">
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
              <li>Go to <code className="break-words rounded bg-slate-100 font-mono text-slate-800">Takeout &gt; My Activity &gt; YouTube &gt; <b><u>MyActivity.json</u></b></code>, and upload that file to the website!</li>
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
        <div className="relative flex min-h-full items-start justify-center p-3 sm:items-center sm:p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="settings-title" className="relative my-auto max-h-[calc(100svh-1.5rem)] w-full max-w-6xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:max-h-[calc(100svh-2rem)] sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="settings-title" className="text-2xl font-semibold text-slate-800 sm:text-3xl">Customize Filters</h2>
                <p className="text-sm text-slate-600">Large Takeout files may cause buttons to experience lag.</p>
              </div>
              <button ref={settingsCloseRef} type="button" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-2xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-800 md:h-auto md:w-auto px-4 py-4" aria-label="Close" onClick={closeSettingsModal}>&times;</button>
            </div>

            <div className="flex flex-col gap-3 md:gap-4">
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
                        className={`min-h-11 cursor-pointer rounded-lg border px-3 py-2 text-sm font-medium transition-colors md:min-h-0 ${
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
                <div className="mt-2 flex min-h-10 items-center text-sm font-medium text-slate-700 sm:text-base md:hidden" aria-live="polite">
                  {selectedRange?.from && selectedRange.to ? (
                    <p>
                      <b className="mr-1.5">Selected Date Range:</b>{' '}
                      {rangeDateFormatter.format(selectedRange.from)} – {rangeDateFormatter.format(selectedRange.to)}
                    </p>
                  ) : (
                    <span className="md:hidden" aria-hidden="true">&nbsp;</span>
                  )}
                </div>
              </div>

              <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-start md:gap-10">
                <div className="relative min-w-0 p-0 md:flex-shrink-0 md:p-4">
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
                    <p className="absolute -bottom-4 left-0 mt-2 hidden whitespace-nowrap text-md font-medium text-slate-700 md:block" aria-live="polite">
                      <b className="mr-1.5">Selected Date Range:</b> {rangeDateFormatter.format(selectedRange.from)} – {rangeDateFormatter.format(selectedRange.to)}
                    </p>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-4 pt-1">
                  <div className="relative">
                    <p className="mb-3 text-lg font-medium text-slate-700">Additional Settings</p>
                    <div className="flex flex-col gap-3">
                      <label className="flex min-h-11 w-full cursor-pointer touch-manipulation select-none items-center gap-3 rounded-lg px-3 py-2">
                        <input 
                          type="checkbox" 
                          checked={excludeMusic} 
                          onChange={(e) => setExcludeMusic(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">
                          Exclude Videos Labeled as Music <span className="text-slate-500">(Recommended)</span>
                        </span>
                      </label>
                      <label className="flex min-h-11 w-full cursor-pointer touch-manipulation select-none items-center gap-3 rounded-lg px-3 py-2">
                        <input type="checkbox" checked={excludeShorts} onChange={(e) => setExcludeShorts(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">Exclude Short Videos (&lt;3 minutes)</span>
                      </label>
                      <label className="flex min-h-11 w-full cursor-pointer touch-manipulation select-none items-center gap-3 rounded-lg px-3 py-2">
                        <input type="checkbox" checked={excludeLong} onChange={(e) => setExcludeLong(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded" />
                        <span className="text-md text-slate-700">Exclude Long Videos (&gt;60 minutes)</span>
                      </label>
                      <label className="flex min-h-11 w-full cursor-pointer touch-manipulation select-none items-center gap-3 rounded-lg px-3 py-2">
                        <input type="checkbox" checked={excludeRepeats} onChange={(e) => setExcludeRepeats(e.target.checked)} className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded" />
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
            <h2 className="mb-2 text-3xl font-semibold text-slate-800 text-center">Generating Your Stats</h2>
            <p className="text-xl text-slate-700 text-center mb-8">One Moment Please...</p>
            <img src={Logo} alt="StatsHero Logo Flashing" className="mb-10 w-28 animate-blink" />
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

export default App;