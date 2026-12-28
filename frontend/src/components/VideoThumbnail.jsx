import React, { useEffect, useRef, useState } from 'react';
import { Dumbbell } from 'lucide-react';

const thumbnails = new Map();

const VideoThumbnail = ({ src, className = '' }) => {
  const container = useRef(null);
  const [visible, setVisible] = useState(false);
  const [frame, setFrame] = useState(() => thumbnails.get(src) || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFrame(thumbnails.get(src) || null);
    setFailed(false);
    if (!container.current || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '120px' });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [src]);

  const capture = video => {
    if (!video.videoWidth || !video.videoHeight || video.readyState < 2) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(200, video.videoWidth);
      canvas.height = Math.max(1, Math.round(canvas.width * video.videoHeight / video.videoWidth));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL('image/jpeg', 0.8);
      thumbnails.set(src, image);
      setFrame(image);
    } catch {
      // Leave the decoded video frame visible if canvas capture is unavailable.
    }
  };

  return (
    <span ref={container} aria-hidden="true" className={`relative flex overflow-hidden bg-[#172236] ${className}`}>
      {frame ? <img src={frame} alt="" className="h-full w-full object-cover" />
        : failed ? <Dumbbell size={20} className="m-auto text-blue-400" />
        : visible && src ? (
          <video src={src} muted playsInline preload="auto" className="h-full w-full object-cover"
            onLoadedMetadata={event => {
              const video = event.currentTarget;
              if (Number.isFinite(video.duration) && video.duration > 0.2) {
                video.currentTime = Math.min(0.7, video.duration / 3);
              }
            }}
            onLoadedData={event => {
              if (event.currentTarget.currentTime > 0 || event.currentTarget.duration <= 0.2) capture(event.currentTarget);
            }}
            onSeeked={event => capture(event.currentTarget)}
            onError={() => setFailed(true)}
          />
        ) : null}
    </span>
  );
};

export default VideoThumbnail;
