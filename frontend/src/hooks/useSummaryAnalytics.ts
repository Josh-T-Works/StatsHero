import { useMemo } from 'react';
import type { TimeFilter, YouTubeActivity } from '../types';

export function useSummaryAnalytics(filteredData: YouTubeActivity[], timeFilter: TimeFilter) {
  
  // Intro Sticker Functions
  // Found data from X to Y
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

  // Total Channels
  const uniqueChannels = useMemo(() => {
    const channels = new Set<string>();
    for (const video of filteredData) {
      if (video.channelName) channels.add(video.channelName);
    }
    return channels;
  }, [filteredData]);

  // Total Hours of Videos
  const totalHoursWatched = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return 0;
    const totalSeconds = filteredData.reduce((acc, video) => acc + (video.duration || 0), 0);
    return Math.round(totalSeconds / 3600);
  }, [filteredData]);

  // Days Active on YouTube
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

  return {
    startDate,
    endDate,
    uniqueChannels,
    totalHoursWatched,
    totalActiveDays,
    chartData,
    highestWatchDay,
    channelMetrics,
    channelPercent,
  };
}
