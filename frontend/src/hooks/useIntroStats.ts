import { useMemo } from 'react';
import type { YouTubeActivity } from '../types';

export function useIntroStats(filteredData: YouTubeActivity[]) {
  
  // Intro Stickers Functions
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

  return {
    startDate,
    endDate,
    uniqueChannels,
    totalHoursWatched,
    totalActiveDays
  };
}
