import { useState } from 'react';

export default function PlayVideoCard({ videoId, title, thumbnailUrl, videoUrl }) {
  const [enlarged, setEnlarged] = useState(false);
  const url = videoUrl || `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className={`play-video-card ${enlarged ? 'enlarged' : ''}`}>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="play-video-link"
      >
        <div className="play-video-thumb-wrap">
          <img
            src={thumbnailUrl || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
            alt={title}
          />
          <div className="play-video-play-icon">▶</div>
        </div>
        <span className="play-video-title">{title}</span>
      </a>
      <div className="play-video-actions">
        <button
          type="button"
          className="play-video-btn"
          onClick={() => setEnlarged(!enlarged)}
        >
          {enlarged ? 'Shrink' : 'Enlarge'}
        </button>
      </div>
      {enlarged && (
        <div
          className="play-video-overlay"
          onClick={() => setEnlarged(false)}
          role="button"
          tabIndex={0}
        />
      )}
    </div>
  );
}
