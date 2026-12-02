import { useDeferredValue, useMemo } from 'react';
import type { DateRange } from 'react-day-picker';
import type { YouTubeActivity } from '../types';

interface UseFiltersOptions {
  parsedData: YouTubeActivity[];
  selectedRange: DateRange | undefined;
  excludeMusic: boolean;
  excludeShorts: boolean;
  excludeLong: boolean;
  excludeRepeats: boolean;
}

export function useFilters(options: UseFiltersOptions) {

  // Deferred values used to keep the UI responsive amidst filter changes
  const { parsedData, selectedRange, excludeMusic, excludeShorts, excludeLong, excludeRepeats } = options;
  const deferredSelectedRange = useDeferredValue(selectedRange);
  const deferredExcludeMusic = useDeferredValue(excludeMusic);
  const deferredExcludeShorts = useDeferredValue(excludeShorts);
  const deferredExcludeLong = useDeferredValue(excludeLong);
  const deferredExcludeRepeats = useDeferredValue(excludeRepeats);

  const filteredData = useMemo(() => {
    let data = parsedData;
    
    if (deferredSelectedRange?.from && deferredSelectedRange?.to) {
      const start = new Date(deferredSelectedRange.from).setHours(0, 0, 0, 0);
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

  return { filteredData, weeksWithVideos, monthsWithVideos };
}
