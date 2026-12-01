import { useMemo } from 'react';
import type { YouTubeActivity } from '../types';

export function useLeaderboardAnalytics(filteredData: YouTubeActivity[]) {

  // Most Rewatched Videos Leaderboard
  const topVideosData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];
    const videoCounts = new Map<string, { count: number; title: string; channel: string }>();

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.title || !video.titleUrl) continue;
      let cleanTitle = video.title;
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      } else continue;

      if (
        cleanTitle.startsWith("http://") || 
        cleanTitle.startsWith("https://")
      ) continue;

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
        videoCounts.set(videoId, { count: 1, title: cleanTitle, channel: channelName });
      }
    }
    
    return Array.from(videoCounts.entries())
      .sort((a, b) => b[1].count - a[1].count) 
      .slice(0, 10)
      .map(([___, data]) => ({
        label: data.title,
        value: data.count,
        desc: `by ${data.channel}`
      }));
  }, [filteredData]);

  // Longest Channel Binges Leaderboard
  const longestBingeData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) return [];

    const channelStreaks = new Map<string, { maxStreak: number; desc: string; startTitle: string }>();

    let currentChannel: string | null = null;
    let currentStreak = 0;
    let currentStartDate: string | null = null;
    let currentStartTitle: string | null = null;

    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      const channelName = video.channelName;
      const isAd = !!video.details || !channelName || channelName === "Unknown Channel" || channelName.trim() === "";

      if (isAd) continue; 
      
      let cleanTitle = video.title || "Unknown Video";
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      }

      if (channelName === currentChannel) {
        currentStreak += 1;
      } else {
        if (currentChannel && currentStreak > 0) {
          const existing = channelStreaks.get(currentChannel);
          if (!existing || currentStreak > existing.maxStreak) {
            channelStreaks.set(currentChannel, { 
              maxStreak: currentStreak, 
              desc: currentStartDate || '',
              startTitle: currentStartTitle || ''
            });
          }
        }
        currentChannel = channelName;
        currentStreak = 1;
        currentStartDate = video.time || null; 
        currentStartTitle = cleanTitle;        
      }
    }

    if (currentChannel && currentStreak > 0) {
      const existing = channelStreaks.get(currentChannel);
      if (!existing || currentStreak > existing.maxStreak) {
        channelStreaks.set(currentChannel, { 
          maxStreak: currentStreak, 
          desc: currentStartDate || '',
          startTitle: currentStartTitle || ''
        });
      }
    }

    return Array.from(channelStreaks.entries())
    .sort((a, b) => b[1].maxStreak - a[1].maxStreak) 
    .slice(0, 10)
    .map(([channel, data]) => {
      let dateString = "";
      if (data.desc) {
        dateString = `on ${new Date(data.desc).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}`;
      }
      
      const finalLabel = data.startTitle 
        ? `${channel} (Started with: "${data.startTitle}")`
        : channel;

      return { 
        label: finalLabel, 
        value: data.maxStreak,
        desc: dateString 
      };
    });
  }, [filteredData]);
  
  return { topVideosData, longestBingeData };
}
