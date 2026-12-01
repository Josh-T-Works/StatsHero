export type TimeFilter = 'By Day' | 'By Week' | 'By Month' | 'By Year';

export type BarGraphDatum = { label: string; x: number };
export type PieGraphDatum = { name: string; value: number; fill: string };
export type LeaderboardDatum = { label: string; value: number; startDate?: string };
export type WordCloudDatum = { text: string; value: number };

export interface YouTubeActivity {
  title?: string;
  titleUrl?: string;
  time?: string;
  parsedTime?: number;
  channelName?: string;
  details?: any;
  duration?: number;
  publish_date?: string;
  category_id?: number;
}

export interface VideoMetadata extends YouTubeActivity {
  id: string;
}
