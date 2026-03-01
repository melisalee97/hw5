// ── Channel/YouTube JSON tools (for chat when JSON channel data is loaded) ─────

const resolveField = (videos, name) => {
  if (!videos?.length) return name;
  const keys = Object.keys(videos[0] || {});
  const n = String(name || '').trim();
  if (keys.includes(n)) return n;
  const norm = (s) => s.toLowerCase().replace(/[\s_-]+/g, '');
  const target = norm(n);
  const alias = {
    views: 'viewCount',
    likes: 'likeCount',
    comments: 'commentCount',
    view_count: 'viewCount',
    like_count: 'likeCount',
    comment_count: 'commentCount',
  };
  return alias[target] || keys.find((k) => norm(k) === target) || n;
};

const parseDuration = (v) => {
  if (typeof v === 'number' && !isNaN(v)) return v;
  if (!v) return NaN;
  const s = String(v);
  const m = s.match(/(\d+)m/);
  const h = s.match(/(\d+)h/);
  const sec = s.match(/(\d+)s/);
  let total = 0;
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (sec) total += parseInt(sec[1], 10);
  return total || NaN;
};

const getNumericValues = (videos, field) => {
  const key = resolveField(videos, field);
  if (key === 'duration') {
    return videos.map((v) => parseDuration(v[key])).filter((x) => !isNaN(x));
  }
  return videos.map((v) => parseFloat(v[key])).filter((x) => !isNaN(x));
};

const median = (sorted) =>
  sorted.length === 0
    ? NaN
    : sorted.length % 2 === 0
      ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
      : sorted[Math.floor(sorted.length / 2)];

const fmt = (n) => (Number.isFinite(n) ? +n.toFixed(4) : null);

export const CHANNEL_TOOL_DECLARATIONS = [
  {
    name: 'compute_stats_json',
    description:
      'Compute mean, median, std, min, and max for a numeric field in the channel JSON (viewCount, likeCount, commentCount, duration). Use when the user asks for statistics, average, or distribution of a numeric column.',
    parameters: {
      type: 'OBJECT',
      properties: {
        field: {
          type: 'STRING',
          description:
            'Numeric field name: viewCount, likeCount, commentCount. Use exact names.',
        },
      },
      required: ['field'],
    },
  },
  {
    name: 'plot_metric_vs_time',
    description:
      'Plot any numeric field (viewCount, likeCount, commentCount) vs release date/time for channel videos. Use when the user wants to see how a metric changes over time.',
    parameters: {
      type: 'OBJECT',
      properties: {
        metric: {
          type: 'STRING',
          description: 'Metric to plot: viewCount, likeCount, commentCount',
        },
      },
      required: ['metric'],
    },
  },
  {
    name: 'play_video',
    description:
      'Get a clickable video card for a video from the channel data. User may specify by: title (e.g. "play the asbestos video"), ordinal (e.g. "first", "3rd", "video 5"), or "most viewed". Returns videoId, title, thumbnailUrl, videoUrl for display.',
    parameters: {
      type: 'OBJECT',
      properties: {
        selection: {
          type: 'STRING',
          description:
            "How to pick the video: 'first', 'second', '1', '2', 'most viewed', or a partial title match (e.g. 'asbestos').",
        },
      },
      required: ['selection'],
    },
  },
  {
    name: 'generateImage',
    description:
      'Generate an image from a text prompt and an optional anchor/reference image. Use when the user asks to create, visualize, or modify an image. If they provide an image, use it as the anchor.',
    parameters: {
      type: 'OBJECT',
      properties: {
        prompt: {
          type: 'STRING',
          description: 'Text description of the image to generate.',
        },
        anchorImageBase64: {
          type: 'STRING',
          description:
            'Optional base64-encoded image to use as reference/anchor. Omit if no image provided.',
        },
        anchorMimeType: {
          type: 'STRING',
          description: 'MIME type of anchor image, e.g. image/png. Only if anchorImageBase64 is set.',
        },
      },
      required: ['prompt'],
    },
  },
];

export async function executeChannelTool(toolName, args, context) {
  const { videos = [], anchorImage } = context;
  const API = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  switch (toolName) {
    case 'compute_stats_json': {
      const field = resolveField(videos, args.field);
      const vals = getNumericValues(videos, field);
      if (!vals.length) {
        return {
          error: `No numeric values for field "${field}". Available: viewCount, likeCount, commentCount.`,
        };
      }
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sorted = [...vals].sort((a, b) => a - b);
      const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
      return {
        field,
        count: vals.length,
        mean: fmt(mean),
        median: fmt(median(sorted)),
        std: fmt(Math.sqrt(variance)),
        min: Math.min(...vals),
        max: Math.max(...vals),
      };
    }

    case 'plot_metric_vs_time': {
      const metric = resolveField(videos, args.metric);
      const vals = getNumericValues(videos, metric);
      if (!vals.length) {
        return {
          error: `No numeric values for metric "${metric}". Use viewCount, likeCount, or commentCount.`,
        };
      }
      const dateKey = videos[0].releaseDate ? 'releaseDate' : 'publishedAt';
      const data = videos
        .map((v) => ({
          date: v[dateKey] || '',
          value: parseFloat(v[metric]) || 0,
          title: v.title || '',
        }))
        .filter((d) => d.date)
        .sort((a, b) => new Date(a.date) - new Date(b.date));
      if (!data.length) {
        return { error: 'No date values found in videos.' };
      }
      return {
        _chartType: 'metric_vs_time',
        data,
        metric,
      };
    }

    case 'play_video': {
      const sel = String(args.selection || '').toLowerCase().trim();
      let video = null;
      if (sel === 'most viewed' || sel === 'most viewed video') {
        video = [...videos].sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))[0];
      } else if (/^(first|1st|1)$/i.test(sel)) {
        video = videos[0];
      } else if (/^(second|2nd|2)$/i.test(sel)) {
        video = videos[1];
      } else if (/^(third|3rd|3)$/i.test(sel)) {
        video = videos[2];
      } else if (/^(\d+)(st|nd|rd|th)?$/i.test(sel)) {
        const n = parseInt(sel.match(/\d+/)[0], 10);
        video = videos[n - 1];
      } else if (sel) {
        const titleLower = sel.replace(/^(the|play)\s+/i, '').trim();
        video = videos.find((v) => (v.title || '').toLowerCase().includes(titleLower));
      }
      if (!video) {
        return {
          error: `Could not find video for selection "${args.selection}". Try "first", "most viewed", or a title keyword.`,
        };
      }
      return {
        _chartType: 'play_video',
        videoId: video.videoId,
        title: video.title,
        thumbnailUrl: video.thumbnailUrl,
        videoUrl: video.videoUrl || `https://www.youtube.com/watch?v=${video.videoId}`,
      };
    }

    case 'generateImage': {
      const prompt = args.prompt;
      if (!prompt) return { error: 'Prompt is required.' };
      // Use anchor from context (user-dropped image) or from args (if AI passes it)
      const anchorB64 = args.anchorImageBase64 || anchorImage?.data;
      const anchorMime = args.anchorMimeType || anchorImage?.mimeType || 'image/png';
      const body = {
        prompt,
        ...(anchorB64 && { anchorImageBase64: anchorB64, anchorMimeType: anchorMime }),
      };
      try {
        const res = await fetch(`${API}/api/generate-image`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const err = await res.text();
          throw new Error(err || res.statusText);
        }
        const json = await res.json();
        return {
          _chartType: 'generated_image',
          imageBase64: json.imageBase64,
          mimeType: json.mimeType || 'image/png',
          prompt: json.prompt || prompt,
        };
      } catch (err) {
        return { error: `Image generation failed: ${err.message}` };
      }
    }

    default:
      return { error: `Unknown channel tool: ${toolName}` };
  }
}
