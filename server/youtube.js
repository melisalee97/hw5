const { YoutubeTranscript } = require('youtube-transcript');

const API_KEY = process.env.YOUTUBE_API_KEY || process.env.REACT_APP_YOUTUBE_API_KEY;
const BASE = 'https://www.googleapis.com/youtube/v3';

function parseChannelUrl(url) {
  const str = String(url).trim();
  const handleMatch = str.match(/youtube\.com\/@([\w.-]+)/i);
  if (handleMatch) return { type: 'handle', value: handleMatch[1] };
  const channelMatch = str.match(/youtube\.com\/channel\/([\w-]+)/i);
  if (channelMatch) return { type: 'id', value: channelMatch[1] };
  const userMatch = str.match(/youtube\.com\/(?:c|user)\/([\w.-]+)/i);
  if (userMatch) return { type: 'username', value: userMatch[1] };
  return null;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube API: ${res.status} ${await res.text()}`);
  return res.json();
}

async function getChannelId(parsed) {
  let url;
  if (parsed.type === 'handle') {
    url = `${BASE}/channels?part=id,contentDetails&forHandle=${parsed.value}&key=${API_KEY}`;
  } else if (parsed.type === 'id') {
    return parsed.value;
  } else {
    url = `${BASE}/channels?part=id,contentDetails&forUsername=${parsed.value}&key=${API_KEY}`;
  }
  const data = await fetchJson(url);
  const channel = data.items?.[0];
  if (!channel) throw new Error('Channel not found');
  return channel.id;
}

async function getUploadsPlaylistId(channelId) {
  const url = `${BASE}/channels?part=contentDetails&id=${channelId}&key=${API_KEY}`;
  const data = await fetchJson(url);
  const uploads = data.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error('Could not get uploads playlist');
  return uploads;
}

async function getVideoIds(playlistId, maxVideos) {
  const ids = [];
  let nextPageToken = null;
  while (ids.length < maxVideos) {
    let url = `${BASE}/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=${Math.min(50, maxVideos - ids.length)}&key=${API_KEY}`;
    if (nextPageToken) url += `&pageToken=${nextPageToken}`;
    const data = await fetchJson(url);
    for (const item of data.items || []) {
      const vid = item.snippet?.resourceId?.videoId;
      if (vid) ids.push(vid);
    }
    nextPageToken = data.nextPageToken;
    if (!nextPageToken || ids.length >= maxVideos) break;
  }
  return ids.slice(0, maxVideos);
}

async function getVideoDetails(videoIds) {
  const chunks = [];
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const url = `${BASE}/videos?part=snippet,contentDetails,statistics&id=${chunk.join(',')}&key=${API_KEY}`;
    const data = await fetchJson(url);
    chunks.push(...(data.items || []));
  }
  return chunks;
}

function formatDuration(iso) {
  if (!iso || !iso.startsWith('PT')) return null;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return iso;
  const h = parseInt(match[1] || 0, 10);
  const m = parseInt(match[2] || 0, 10);
  const s = parseInt(match[3] || 0, 10);
  const parts = [];
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
}

async function getTranscript(videoId) {
  try {
    const transcript = await YoutubeTranscript.fetchTranscript(videoId);
    return transcript.map((t) => t.text).join(' ');
  } catch {
    return null;
  }
}

async function fetchChannelData(channelUrl, maxVideos, onProgress) {
  if (!API_KEY) throw new Error('YOUTUBE_API_KEY not configured. Add it to .env');
  const parsed = parseChannelUrl(channelUrl);
  if (!parsed) throw new Error('Invalid YouTube channel URL');

  onProgress?.({ stage: 'channel', progress: 5 });
  const channelId = await getChannelId(parsed);
  onProgress?.({ stage: 'uploads', progress: 10 });
  const playlistId = await getUploadsPlaylistId(channelId);
  onProgress?.({ stage: 'videos', progress: 15 });
  const videoIds = await getVideoIds(playlistId, maxVideos);
  if (!videoIds.length) throw new Error('No videos found');
  onProgress?.({ stage: 'details', progress: 20 });
  const items = await getVideoDetails(videoIds);

  const results = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const vid = item.id;
    const snippet = item.snippet || {};
    const stats = item.statistics || {};
    const content = item.contentDetails || {};
    const progress = 20 + Math.floor((i / items.length) * 70);
    onProgress?.({ stage: 'transcript', progress, current: i + 1, total: items.length });
    const transcript = await getTranscript(vid);
    results.push({
      videoId: vid,
      title: snippet.title || '',
      description: snippet.description || '',
      transcript: transcript,
      duration: formatDuration(content.duration),
      releaseDate: snippet.publishedAt || null,
      viewCount: parseInt(stats.viewCount || 0, 10),
      likeCount: parseInt(stats.likeCount || 0, 10),
      commentCount: parseInt(stats.commentCount || 0, 10),
      videoUrl: `https://www.youtube.com/watch?v=${vid}`,
      thumbnailUrl: snippet.thumbnails?.high?.url || snippet.thumbnails?.default?.url,
    });
  }
  onProgress?.({ stage: 'done', progress: 100 });
  return { channelId, channelUrl, videoCount: results.length, videos: results };
}

module.exports = { fetchChannelData };
