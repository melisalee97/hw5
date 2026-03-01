import { useState } from 'react';
import { downloadChannelData } from '../services/youtubeApi';
import './YouTubeDownload.css';

export default function YouTubeDownload({ user, onLogout }) {
  const [channelUrl, setChannelUrl] = useState('https://www.youtube.com/@veritasium');
  const [maxVideos, setMaxVideos] = useState(10);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.username || '';

  const handleDownload = async () => {
    setError('');
    setResult(null);
    setProgress(0);
    setLoading(true);
    try {
      const data = await downloadChannelData(channelUrl, maxVideos, (e) => {
        setProgress(e.progress || 0);
      });
      setResult(data);
      setProgress(100);
    } catch (err) {
      setError(err.message || 'Download failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `youtube-channel-data-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="youtube-download-layout">
      <aside className="youtube-sidebar">
        <div className="sidebar-top">
          <h1 className="sidebar-title">YouTube Channel Download</h1>
        </div>
        <div className="sidebar-footer">
          <span className="sidebar-username">{displayName}</span>
          <button onClick={onLogout} className="sidebar-logout">
            Log out
          </button>
        </div>
      </aside>

      <main className="youtube-main">
        <div className="youtube-card">
          <h2>Download Channel Data</h2>
          <p className="youtube-description">
            Enter a YouTube channel URL to download metadata for its videos (title, description, transcript, duration, views, likes, comments, URL).
          </p>

          <div className="youtube-form">
            <label>
              Channel URL
              <input
                type="url"
                placeholder="https://www.youtube.com/@channelname"
                value={channelUrl}
                onChange={(e) => setChannelUrl(e.target.value)}
                disabled={loading}
              />
            </label>

            <label>
              Max videos
              <input
                type="number"
                min={1}
                max={100}
                value={maxVideos}
                onChange={(e) => setMaxVideos(Math.min(100, Math.max(1, parseInt(e.target.value, 10) || 10)))}
                disabled={loading}
              />
            </label>

            <button
              className="youtube-download-btn"
              onClick={handleDownload}
              disabled={loading}
            >
              {loading ? `Downloading... ${progress}%` : 'Download Channel Data'}
            </button>

            {loading && (
              <div className="youtube-progress-container">
                <div className="youtube-progress-bar" style={{ width: `${progress}%` }} />
              </div>
            )}

            {error && <p className="youtube-error">{error}</p>}

            {result && !loading && (
              <div className="youtube-result">
                <p className="youtube-success">
                  Downloaded {result.videoCount} videos from channel.
                </p>
                <button className="youtube-save-btn" onClick={handleSaveJson}>
                  Download JSON file
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
