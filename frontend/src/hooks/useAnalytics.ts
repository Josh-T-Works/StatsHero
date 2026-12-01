import type { DateRange } from 'react-day-picker';
import type { TimeFilter, YouTubeActivity } from '../types';
import { useActivityFilters } from './useActivityFilters';
import { useDistributionAnalytics } from './useDistributionAnalytics';
import { useLeaderboardAnalytics } from './useLeaderboardAnalytics';
import { useSummaryAnalytics } from './useSummaryAnalytics';
import { useTitleWordCloud } from './useTitleWordCloud';

interface UseAnalyticsOptions {
  parsedData: YouTubeActivity[];
  selectedRange: DateRange | undefined;
  excludeMusic: boolean;
  excludeShorts: boolean;
  excludeLong: boolean;
  excludeRepeats: boolean;
  timeFilter: TimeFilter;
}

export function useAnalytics(options: UseAnalyticsOptions) {
  const { filteredData, weeksWithVideos, monthsWithVideos } = useActivityFilters(options);
  const summary = useSummaryAnalytics(filteredData, options.timeFilter);
  const distributions = useDistributionAnalytics(filteredData);
  const leaderboards = useLeaderboardAnalytics(filteredData);
  const titleWordCloudData = useTitleWordCloud(filteredData);

  return {
    filteredData,
    weeksWithVideos,
    monthsWithVideos,
    ...summary,
    ...distributions,
    ...leaderboards,
    titleWordCloudData,
  };
}