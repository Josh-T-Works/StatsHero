import type { DateRange } from 'react-day-picker';
import type { TimeFilter, YouTubeActivity } from '../types';
import { useFilters } from './useFilters';
import { useIntroStats } from './useIntroStats';
import { useBarStats } from './useBarStats';
import { usePieStats } from './usePieStats';
import { useLeaderboardStats } from './useLeaderboardStats';
import { useWordCloudStats } from './useWordCloudStats';

interface UseStatsOptions {
  parsedData: YouTubeActivity[];
  selectedRange: DateRange | undefined;
  excludeMusic: boolean;
  excludeShorts: boolean;
  excludeLong: boolean;
  excludeRepeats: boolean;
  timeFilter: TimeFilter;
}

export function useAllStats(options: UseStatsOptions) {
  const { filteredData, weeksWithVideos, monthsWithVideos } = useFilters(options);
  const introStats = useIntroStats(filteredData);
  const barStats = useBarStats(filteredData, options.timeFilter);
  const pieStats = usePieStats(filteredData);
  const leaderboardStats = useLeaderboardStats(filteredData);
  const wordCloudStats = useWordCloudStats(filteredData);

  return {
    filteredData,
    weeksWithVideos,
    monthsWithVideos,
    ...introStats,
    ...barStats,
    ...pieStats,
    ...leaderboardStats,
    wordCloudStats,
  };
}