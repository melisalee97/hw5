const API = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export async function downloadChannelData(channelUrl, maxVideos, onProgress) {
  const base = API.replace(/\/$/, '');
  const url = `${base}/api/youtube/channel`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ channelUrl, maxVideos }),
  });
  if (!res.ok) throw new Error(await res.text());
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result = null;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        if (obj.type === 'progress' && onProgress) onProgress(obj);
        if (obj.type === 'done') result = obj.data;
        if (obj.type === 'error') throw new Error(obj.error);
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }
  return result;
}
