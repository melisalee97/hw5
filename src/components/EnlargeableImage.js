import { useState } from 'react';

export default function EnlargeableImage({ src, alt = 'Generated image', prompt }) {
  const [enlarged, setEnlarged] = useState(false);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = src;
    a.download = `generated-${Date.now()}.png`;
    a.click();
  };

  return (
    <div className={`enlargeable-image-wrap ${enlarged ? 'enlarged' : ''}`}>
      <img
        src={src}
        alt={alt}
        className="enlargeable-image-thumb"
        onClick={() => setEnlarged(true)}
        role="button"
        tabIndex={0}
      />
      <div className="enlargeable-image-actions">
        <button
          type="button"
          className="enlargeable-image-btn"
          onClick={() => setEnlarged(!enlarged)}
        >
          {enlarged ? 'Shrink' : 'Enlarge'}
        </button>
        <button
          type="button"
          className="enlargeable-image-btn"
          onClick={handleDownload}
        >
          Download
        </button>
      </div>
      {enlarged && (
        <>
          <div
            className="enlargeable-image-overlay"
            onClick={() => setEnlarged(false)}
            role="button"
            tabIndex={0}
          />
          <div className="enlargeable-image-modal">
            <img src={src} alt={alt} />
            {prompt && <p className="enlargeable-image-prompt">{prompt}</p>}
            <button
              type="button"
              className="enlargeable-image-download-modal"
              onClick={handleDownload}
            >
              Download
            </button>
          </div>
        </>
      )}
    </div>
  );
}
