import { useState } from 'react';
import type { YouTubeActivity, VideoMetadata } from '../types';

class UserFriendlyError extends Error {}

type TakeoutWorkerMessage =
  | { type: 'progress'; message: string }
  | { type: 'result'; data: YouTubeActivity[] }
  | { type: 'error'; message: string };

// Parse Takeout data off the main thread so large files do not block the UI.
const parseTakeoutInWorker = (
  file: File,
  onProgress: (message: string) => void,
): Promise<YouTubeActivity[]> => new Promise((resolve, reject) => {
  const worker = new Worker(new URL('../takeout-parser.worker.ts', import.meta.url), { type: 'module' });

  worker.onmessage = (event: MessageEvent<TakeoutWorkerMessage>) => {
    const message = event.data;
    if (message.type === 'progress') {
      onProgress(message.message);
    } else {
      worker.terminate();
      if (message.type === 'error') reject(new UserFriendlyError(message.message));
      else resolve(message.data);
    }
  };
  worker.onerror = (event) => {
    console.error('Worker error:', event);
    worker.terminate();
    reject(new UserFriendlyError('Something went wrong while reading your file. Please refresh the page and try again.'));
  };
  worker.postMessage({ file });
});

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

// Extract IDs from supported YouTube URL formats; callers validate the ID shape.
const getVideoId = (titleUrl: string): string | null => {
  if (titleUrl.includes('watch?v=')) {
    return titleUrl.split('watch?v=')[1].substring(0, 11);
  }
  if (titleUrl.includes('/shorts/')) {
    const parts = titleUrl.split('/shorts/');
    return parts[1] ? parts[1].substring(0, 11) : null;
  }
  return null;
};

export function useTakeoutUpload() {
  const [parsedData, setParsedData] = useState<YouTubeActivity[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [processingPercent, setProcessingPercent] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileUpload = async (file?: File) => {

    // Nothing to process if the file picker was cleared.
    if (!file) return;

    // Reject oversized files before sending them to the parser worker.
    if (file.size > 250 * 1024 * 1024) {
      setUploadError('File is too large. Please upload a file under 250MB.');
      return;
    }

    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      setUploadError('Unsupported file type. Please upload a valid MyActivity.json file.');
      return;
    }

    setIsParsing(true);
    setProcessingPercent(0);
    setUploadError(null);
    setParsedData([]);

    try {
      if (file.size === 0) {
        throw new UserFriendlyError('Uploaded file is empty. Please upload a valid MyActivity.json file.');
      }

      const rawData = await parseTakeoutInWorker(file, () => setProcessingPercent(0));
      // Keep watch events with supported video URLs and valid YouTube IDs.
      const extractedData = rawData.filter(item => {
        if (!item.title || !item.title.startsWith('Watched ') || item.details) return false;
        if (typeof item.titleUrl !== 'string') return false;

        const id = getVideoId(item.titleUrl);
        return id !== null && YOUTUBE_ID_REGEX.test(id);
      });

      if (extractedData.length === 0) {
        throw new UserFriendlyError(
          'No YouTube watch history was found. Please upload a valid MyActivity.json file.',
        );
      }

      // Fetch metadata once per video while preserving every watch event below.
      const uniqueIds = new Set<string>();

      // "Details" always contains "From Google Ads" if present
      extractedData.forEach(video => {
        if (!video.titleUrl || !video.title || video.details) return;
        const id = getVideoId(video.titleUrl);
        if (id && YOUTUBE_ID_REGEX.test(id)) uniqueIds.add(id);
      });

      let metadata: VideoMetadata[] = [];
      if (uniqueIds.size > 0) {
        const apiBaseUrl = (import.meta.env.VITE_API_URL
          || (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin)).replace(/\/+$/, '');

        const idsArray = Array.from(uniqueIds);
        const CHUNK_SIZE = 2500;
        const chunks = [];

        // Bound each request size and run no more than three metadata requests at once.
        for (let i = 0; i < idsArray.length; i += CHUNK_SIZE) chunks.push(idsArray.slice(i, i + CHUNK_SIZE));

        let processedCount = 0;

        for (let i = 0; i < chunks.length; i += 3) {
          const concurrentChunks = chunks.slice(i, i + 3);
          const chunkPromises = concurrentChunks.map(async (chunk) => {
            const controller = new AbortController();
            const timeoutId = window.setTimeout(() => controller.abort(), 5 * 60 * 1000);

            try {
              const response = await fetch(`${apiBaseUrl}/api/metadata`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ video_ids: chunk }),
                signal: controller.signal,
              });
              if (!response.ok) {
                if (response.status === 429) {
                  throw new UserFriendlyError('Too many requests right now. Please wait a moment and try again.');
                }
                if (response.status === 503) {
                  let body: unknown;
                  try {
                    body = await response.json();
                  } catch {
                    throw new UserFriendlyError('Servers are temporarily unavailable. Please wait a moment and try again.');
                  }
                  if (
                    typeof body === 'object'
                    && body !== null
                    && 'detail' in body
                    && typeof body.detail === 'object'
                    && body.detail !== null
                    && 'code' in body.detail
                    && body.detail.code === 'youtube_daily_quota_exceeded'
                  ) {
                    throw new UserFriendlyError(
                      'The daily YouTube data quota has been exceeded. Please try again tomorrow.',
                    );
                  }
                }
                if (response.status >= 500) {
                  throw new UserFriendlyError('Servers are temporarily unavailable. Please wait a moment and try again.');
                }
                throw new UserFriendlyError('Failed to load video details. Please wait a moment and try again.');
              }
              const body = await response.json() as { metadata?: unknown };
              return (Array.isArray(body.metadata) ? body.metadata : []) as VideoMetadata[];
            } catch (err) {
              if (err instanceof UserFriendlyError) throw err;
              if (err instanceof DOMException && err.name === 'AbortError') {
                throw new UserFriendlyError('Your session has timed out. Please check your internet connection and try again.');
              }
              throw new UserFriendlyError('Could not connect to servers. Please check your internet connection and try again.');
            } finally {
              window.clearTimeout(timeoutId);
            }
          });

          const results = await Promise.all(chunkPromises);
          results.forEach(result => metadata.push(...result));
          processedCount += concurrentChunks.reduce((acc, chunk) => acc + chunk.length, 0);
          setProcessingPercent(Math.floor((processedCount / idsArray.length) * 100));

          await delay(500);
        }
      }

      const metadataMap = new Map(metadata.map(item => [item.id, item]));
      // Keep activity even when metadata is unavailable; metadata fields stay undefined.
      const mergedData = extractedData.map(video => {
        const id = video.titleUrl ? getVideoId(video.titleUrl) : null;
        const meta = id ? metadataMap.get(id) : null;
        return {
          ...video,
          parsedTime: video.time ? Date.parse(video.time) : undefined,
          duration: meta?.duration,
          publish_date: meta?.publish_date,
          category_id: meta?.category_id,
        };
      });

      mergedData.sort((a, b) => {
        const timeA = a.parsedTime ?? 0;
        const timeB = b.parsedTime ?? 0;
        return timeA - timeB;
      });

      // Consumers receive the completed activity list in chronological order.
      setParsedData(mergedData);
    } catch (error) {
      console.error('Error processing file:', error);
      setUploadError(
        error instanceof UserFriendlyError
          ? error.message
          : 'Something went wrong while processing your file. Please refresh the page and try again.',
      );
    } finally {
      setTimeout(() => {
        setIsParsing(false);
        setTimeout(() => {
          document.getElementById('stats-ready-header')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });
    }
  };

  return { parsedData, isParsing, processingPercent, uploadError, handleFileUpload };
}
