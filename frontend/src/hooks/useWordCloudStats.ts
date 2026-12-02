import { useMemo } from 'react';
import type { YouTubeActivity, WordCloudDatum } from '../types';

// Stop words that are not included in bigrams
const TITLE_STOP_WORDS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'each', 'every', 'all', 'both', 
  'some', 'any', 'few', 'more', 'most', 'other', 'another', 'such', 'no', 'nor',
  'and', 'or', 'but', 'if', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 
  'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before', 'after', 
  'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 
  'again', 'further', 'then', 'once', 'so', 'than', 'too', 'very', 'i', 'me', 'my', 'myself', 
  'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'yourself', 'yourselves', 'he', 
  'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 
  'their', 'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'whose', 'am', 'is', 'are', 'was', 
  'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'would', 
  'should', 'could', 'ought', 'can', 'will', 'shall', 'may', 'might', 'must', 'im', 'youre', 'hes', 
  'shes', 'its', 'were', 'theyre', 'ive', 'youve', 'weve', 'theyve', 'id', 'youd', 'hed', 'shed', 'wed', 
  'theyd', 'ill', 'youll', 'hell', 'shell', 'well', 'theyll', 'isnt', 'arent', 'wasnt', 'werent', 
  'hasnt', 'havent', 'hadnt', 'doesnt', 'dont', 'didnt', 'wont', 'wouldnt', 'shant', 'shouldnt', 
  'cant', 'cannot', 'couldnt', 'mustnt', 'lets', 'thats', 'whos', 'whats', 'heres', 'theres', 'whens', 
  'wheres', 'whys', 'hows', 'here', 'there', 'when', 'where', 'why', 'how', 'just', 'now', 'also', 
  'really', 'even', 'much', 'still', 'never', 'always', 'ever', 'get', 'got', 'getting', 'make', 'made', 
  'making', 'go', 'goes', 'going', 'gone', 'see', 'saw', 'seen', 'know', 'knew', 'known', 'take', 'took', 
  'taken', 'come', 'came', 'say', 'said', 'like', 'new', 'one', 'two', 'play', 'video', 'videos', 'official', 
  'episode', 'episodes', 'ep', 'part', 'pt', 'full', 'hd', 'live', 'stream', 'streamed', 'vs', 'versus', 'ft', 
  'feat', 'featuring', 'shorts', 'short', 'clip', 'clips', 'season', 'vol', 'volume', 'remix', 'edition', 
  'audio', 'lyric', 'lyrics', 'visualizer', 'extended', 'uncut', 'reupload', 'premiere', 'special', 'preview', 
  'youtube', 'watch', 'watched', 'deleted', 'removed', '4k', '1080p', '1080', 'hdr', 'fyp', 'day', 'foryou',
  'try', 'not', 'year', 'first'
]);

// Word Cloud Function
export function useWordCloudStats(filteredData: YouTubeActivity[]): WordCloudDatum[] {
  const wordCloudData = useMemo(() => {

    if (!filteredData || filteredData.length === 0) return [];

    const wordMap = new Map<string, { count: number; casingCounts: Map<string, number> }>();
    const tokenRegex = /[a-zA-Z0-9]+(?:['’.-][a-zA-Z0-9]+)*/g;

    // Filtering and counting word cloud candidates
    for (let i = 0; i < filteredData.length; i++) {
      const video = filteredData[i];
      if (!video.title) continue;

      let cleanTitle = video.title;
      if (cleanTitle.startsWith("Watched ")) {
        cleanTitle = cleanTitle.substring(8);
      } else continue;

      if (
        cleanTitle.startsWith("http://") ||
        cleanTitle.startsWith("https://")
      ) continue;

      const tokens = cleanTitle.match(tokenRegex);
      if (!tokens) continue;
      
      const seenInTitle = new Set<string>();
      const recordPhrase = (cleanKey: string, originalCasing: string) => {

        if (!/[a-zA-Z]/.test(cleanKey)) return;

        if (seenInTitle.has(cleanKey)) return;
        seenInTitle.add(cleanKey);
        
        const existing = wordMap.get(cleanKey);
        if (existing) {
          existing.count += 1;
          existing.casingCounts.set(originalCasing, (existing.casingCounts.get(originalCasing) || 0) + 1);
        } else {
          const casingCounts = new Map<string, number>();
          casingCounts.set(originalCasing, 1);
          wordMap.set(cleanKey, { count: 1, casingCounts });
        }
      };

      const processedTokens = tokens.map(token => {
        const lower = token.toLowerCase();
        const cleanLower = lower.replace(/['’]/g, '');
        
        const isWordLength = cleanLower.length >= 2 || cleanLower === 'a' || cleanLower === 'i';
        const isCleanFormat = isWordLength && !/^\d+$/.test(cleanLower); 
        
        const isValid = isCleanFormat && !TITLE_STOP_WORDS.has(cleanLower);
        
        return { original: token, cleanLower, isValid, isCleanFormat };
      });

      for (let j = 0; j < processedTokens.length - 1; j++) {
        const current = processedTokens[j];
        
        if (!current.isValid) continue;

        const next = processedTokens[j + 1];
        
        // Extract 2-Word Phrase if both words are not stop words
        if (next.isValid) {
          const bigramLower = `${current.cleanLower} ${next.cleanLower}`;
          const bigramOriginal = `${current.original} ${next.original}`;
          recordPhrase(bigramLower, bigramOriginal);
          continue;
        }

        // Extract 3-Word Phrase (Trigram) ONLY if the middle word is a stop word
        if (j + 2 < processedTokens.length) {
          const third = processedTokens[j + 2];
          
          const isMiddleStopWord = next.isCleanFormat && TITLE_STOP_WORDS.has(next.cleanLower);
          
          if (isMiddleStopWord && third.isValid) {
            const trigramLower = `${current.cleanLower} ${next.cleanLower} ${third.cleanLower}`;
            const trigramOriginal = `${current.original} ${next.original} ${third.original}`;
            recordPhrase(trigramLower, trigramOriginal);
          }
        }
      }
    }

    // Return sorted array of top 250 phrases
    const sortedWords = Array.from(wordMap.entries()).sort((a, b) => b[1].count - a[1].count).slice(0, 250);
    return sortedWords.map(([cleanLower, stats]) => {
      let bestCasing = cleanLower;
      let maxCasingCount = 0;
      for (const [casing, count] of stats.casingCounts.entries()) {
        if (count > maxCasingCount) {
          maxCasingCount = count;
          bestCasing = casing;
        }
      }
      let formattedText = bestCasing;
      if (bestCasing === bestCasing.toLowerCase()) {
        formattedText = bestCasing.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
      }
      return { text: formattedText, value: stats.count };
    });
  }, [filteredData]);

  return wordCloudData;
}
