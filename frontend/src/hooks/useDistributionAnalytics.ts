import { useMemo } from 'react';
import type { PieGraphDatum, YouTubeActivity } from '../types';

export function useDistributionAnalytics(filteredData: YouTubeActivity[]) {
  const pieTimeData = useMemo(() => {
    const timeSlots = [
      { name: '12:00am - 3:00am', fill: '#111827', value: 0 }, 
      { name: '3:00am - 6:00am',  fill: '#3b0764', value: 0 }, 
      { name: '6:00am - 9:00am',  fill: '#f97316', value: 0 }, 
      { name: '9:00am - 12:00pm', fill: '#7dd3fc', value: 0 }, 
      { name: '12:00pm - 3:00pm', fill: '#0ea5e9', value: 0 }, 
      { name: '3:00pm - 6:00pm',  fill: '#fbbf24', value: 0 }, 
      { name: '6:00pm - 9:00pm',  fill: '#ff1956', value: 0 }, 
      { name: '9:00pm - 12:00am', fill: '#252568', value: 0 }, 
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

  // Video Length Pie Chart
  const videoLengthData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const buckets = {
      '<2 minutes': 0, '2-5 minutes': 0, '5-10 minutes': 0, '10-20 minutes': 0,
      '20-40 minutes': 0, '40-60 minutes': 0, '1-2 hours': 0, '2+ hours': 0,
    };
    filteredData.forEach(video => {
      if (video.duration == null) return;
      const minutes = video.duration / 60; 
      if (minutes < 2) buckets['<2 minutes']++;
      else if (minutes < 5) buckets['2-5 minutes']++;
      else if (minutes < 10) buckets['5-10 minutes']++;
      else if (minutes < 20) buckets['10-20 minutes']++;
      else if (minutes < 40) buckets['20-40 minutes']++;
      else if (minutes < 60) buckets['40-60 minutes']++;
      else if (minutes < 120) buckets['1-2 hours']++;
      else buckets['2+ hours']++;
    });
    
    const labels = ['<2 minutes', '2-5 minutes', '5-10 minutes', '10-20 minutes', '20-40 minutes', '40-60 minutes', '1-2 hours', '2+ hours'];
    const colors = ['#16a34a', '#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444', '#b91c1c', '#7f1d1d'];
    
    return labels
      .map((name, i) => ({ name, value: buckets[name as keyof typeof buckets], fill: colors[i] }))
      .filter(d => d.value > 0);
  }, [filteredData]);

  // Video Publish Date Pie Chart
  const publishDateData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const buckets = {
      '<1 day old': 0, '1-7 days old': 0, '1-4 weeks old': 0, '1-6 months old': 0,
      '6-12 months old': 0, '1-5 years old': 0, '5-10 years old': 0, '10+ years old': 0,
    };
    
    filteredData.forEach(video => {
      if (!video.publish_date || !video.time) return;
      const pubDate = new Date(video.publish_date).getTime();
      const watchDate = new Date(video.time).getTime();
      if (isNaN(pubDate) || isNaN(watchDate) || watchDate < pubDate) return;
      
      const diffDays = (watchDate - pubDate) / (1000 * 60 * 60 * 24);
      if (diffDays < 1) buckets['<1 day old']++;
      else if (diffDays < 7) buckets['1-7 days old']++;
      else if (diffDays < 28) buckets['1-4 weeks old']++;
      else if (diffDays < 182) buckets['1-6 months old']++;
      else if (diffDays < 365) buckets['6-12 months old']++;
      else if (diffDays < 1825) buckets['1-5 years old']++;
      else if (diffDays < 3650) buckets['5-10 years old']++;
      else buckets['10+ years old']++;
    });
    
    const labels = ['<1 day old', '1-7 days old', '1-4 weeks old', '1-6 months old', '6-12 months old', '1-5 years old', '5-10 years old', '10+ years old'];
    const colors = ['#fd0000', '#fd5900', '#ff9100', '#00d2d2', '#00a5d2', '#0074d2', '#003cd2', '#0013a6'];

    return labels
      .map((name, i) => ({ name, value: buckets[name as keyof typeof buckets], fill: colors[i] }))
      .filter(d => d.value > 0);
  }, [filteredData]);

  // YouTube Category Pie Chart
  const categoryPieData: PieGraphDatum[] = useMemo(() => {
    const YOUTUBE_CATEGORY_MAP: Record<number, string> = {
      1: 'Film & Animation', 2: 'Autos & Vehicles', 10: 'Music', 15: 'Pets & Animals',
      17: 'Sports', 19: 'Travel & Events', 20: 'Gaming', 22: 'People & Blogs',
      23: 'Comedy', 24: 'Entertainment', 25: 'News & Politics', 26: 'Howto & Style',
      27: 'Education', 28: 'Science & Technology', 29: 'Nonprofits & Activism'
    };
    const RAINBOW_COLORS = [
      '#a200ff', '#3300ff', '#009dff', '#20c100', '#FFD600', '#ff7300', '#ff0000', '#ff00ea'
    ];

    if (!filteredData || filteredData.length === 0) return [];
    const counts = new Map<string, number>();
    filteredData.forEach(video => {
      if (video.category_id == null) return;

      const catName = YOUTUBE_CATEGORY_MAP[video.category_id];
      if (!catName) return; 

      counts.set(catName, (counts.get(catName) || 0) + 1);
    });
    
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value], index) => ({
        name,
        value,
        fill: RAINBOW_COLORS[index % RAINBOW_COLORS.length],
      }));
  }, [filteredData]);

  // Leaderboard Functions
  // Most Watched Videos Leaderboard

  return { pieTimeData, videoLengthData, publishDateData, categoryPieData };
}
