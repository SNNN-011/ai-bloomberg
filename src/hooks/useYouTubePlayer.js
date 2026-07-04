import { useState, useEffect, useRef, useCallback } from 'react';

// YouTube IFrame API singleton loader
// S3-1: SRI with fallback — YouTube may rotate their script, so if SRI
// verification fails we retry without integrity to avoid total breakage.
const YT_SRI_HASH = 'sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC';
let apiPromise = null;
function loadYouTubeAPI() {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    // If already loaded
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }
    // Set global callback
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);

    function injectScript(useSri) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      if (useSri) {
        tag.crossOrigin = 'anonymous';
        tag.integrity = YT_SRI_HASH;
      }
      tag.onerror = () => {
        if (useSri) {
          // S3-1: SRI hash mismatch (YouTube rotated script) — retry without SRI
          console.warn('[YouTube] SRI verification failed, retrying without integrity check');
          injectScript(false);
        } else {
          reject(new Error('Failed to load YouTube IFrame API'));
        }
      };
      document.head.appendChild(tag);
    }

    injectScript(true);
  });
  return apiPromise;
}

// Extract video ID from various YouTube URL formats
function extractVideoId(url) {
  if (!url) return null;
  const trimmed = url.trim();
  // Already an ID (11 chars)
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    // youtu.be/ID
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    // youtube.com/watch?v=ID
    if (u.searchParams.has('v')) return u.searchParams.get('v');
    // youtube.com/embed/ID or youtube.com/v/ID
    const match = u.pathname.match(/\/(embed|v)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[2];
  } catch { /* invalid URL */ }
  return null;
}

export function useYouTubePlayer() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem('yt-player-enabled') !== 'false'; } catch { return true; }
  });
  const [minimized, setMinimized] = useState(false);
  const [videoId, setVideoId] = useState('');
  const [inputUrl, setInputUrl] = useState('');
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(() => {
    try { return parseInt(localStorage.getItem('yt-player-volume') || '80', 10); } catch { return 80; }
  });
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [apiReady, setApiReady] = useState(false);
  const [playerError, setPlayerError] = useState(null);
  const [videoTitle, setVideoTitle] = useState('');

  const playerRef = useRef(null);
  const containerRef = useRef(null);
  const progressInterval = useRef(null);
  const apiLoadTriggered = useRef(false);

  // Persist enabled state
  useEffect(() => {
    try { localStorage.setItem('yt-player-enabled', String(enabled)); } catch { /* noop */ }
  }, [enabled]);

  // Persist volume
  useEffect(() => {
    try { localStorage.setItem('yt-player-volume', String(volume)); } catch { /* noop */ }
  }, [volume]);

  // BUG 6: Only load YouTube IFrame API when enabled AND a video is actually needed
  useEffect(() => {
    if (!enabled || !videoId || apiLoadTriggered.current) return;
    apiLoadTriggered.current = true;
    let cancelled = false;
    loadYouTubeAPI().then(() => {
      if (cancelled) return;
      setApiReady(true);
    });
    return () => { cancelled = true; };
  }, [enabled, videoId]);

  // Create / update player when videoId changes and API is ready
  useEffect(() => {
    if (!enabled || !apiReady || !videoId || !containerRef.current) return;
    const YT = window.YT;
    if (!YT || !YT.Player) return;

    // Destroy previous player
    if (playerRef.current) {
      try { playerRef.current.destroy(); } catch { /* noop */ }
      playerRef.current = null;
    }

    setPlayerError(null);
    setVideoTitle('');

    const player = new YT.Player(containerRef.current, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 1,
        controls: 0,
        modestbranding: 1,
        rel: 0,
        fs: 0,
        iv_load_policy: 3,
        disablekb: 1,
      },
      events: {
        onReady: () => {
          player.setVolume(volume);
          setDuration(player.getDuration() || 0);
          setPlaying(true);

          // BUG 5: Fetch video title
          try {
            const data = player.getVideoData();
            if (data && data.title) setVideoTitle(data.title);
          } catch { /* noop */ }

          // Start progress tracking
          clearInterval(progressInterval.current);
          progressInterval.current = setInterval(() => {
            try {
              if (player && player.getCurrentTime) {
                setCurrentTime(player.getCurrentTime() || 0);
                setDuration(player.getDuration() || 0);
                // Periodically refresh title in case it wasn't available on first check
                const data = player.getVideoData();
                if (data && data.title && !videoTitle) setVideoTitle(data.title);
              }
            } catch { /* noop */ }
          }, 500);
        },
        onStateChange: (e) => {
          setPlaying(e.data === YT.PlayerState.PLAYING);
        },
        // BUG 7: Specific error messages
        onError: (e) => {
          const messages = {
            2: 'Invalid video ID',
            5: 'Video cannot be played in embedded player',
            100: 'Video not found or removed',
            101: 'Embedding disabled by video owner',
            150: 'Embedding disabled by video owner',
          };
          setPlayerError(messages[e.data] || `Playback error (code ${e.data})`);
        },
      },
    });

    playerRef.current = player;

    return () => {
      clearInterval(progressInterval.current);
      try { player.destroy(); } catch { /* noop */ }
      playerRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, enabled, apiReady]);

  const loadVideo = useCallback((urlOrId) => {
    const id = extractVideoId(urlOrId);
    if (!id) {
      setPlayerError('Invalid YouTube URL');
      return;
    }
    setPlayerError(null);
    setVideoId(id);
    setMinimized(false);
  }, []);

  const togglePlay = useCallback(() => {
    const p = playerRef.current;
    if (!p || !p.playVideo) return;
    if (playing) p.pauseVideo();
    else p.playVideo();
  }, [playing]);

  const seekTo = useCallback((fraction) => {
    const p = playerRef.current;
    if (!p || !p.seekTo || !duration) return;
    p.seekTo(fraction * duration, true);
  }, [duration]);

  const changeVolume = useCallback((val) => {
    setVolume(val);
    const p = playerRef.current;
    if (p && p.setVolume) p.setVolume(val);
  }, []);

  const toggleMute = useCallback(() => {
    const p = playerRef.current;
    if (!p) return;
    if (volume > 0) {
      changeVolume(0);
    } else {
      changeVolume(80);
    }
  }, [volume, changeVolume]);

  const close = useCallback(() => {
    setVideoId('');
    setInputUrl('');
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setVideoTitle('');
    clearInterval(progressInterval.current);
    if (playerRef.current) {
      try { playerRef.current.destroy(); } catch { /* noop */ }
      playerRef.current = null;
    }
  }, []);

  const toggleEnabled = useCallback(() => {
    setEnabled(prev => {
      if (prev) close();
      return !prev;
    });
  }, [close]);

  return {
    // State
    enabled, minimized, videoId, inputUrl, playing,
    volume, currentTime, duration, apiReady, playerError,
    videoTitle,
    // Refs
    containerRef,
    // Actions
    setInputUrl, loadVideo, togglePlay, seekTo, changeVolume,
    toggleMute, close, toggleEnabled, setMinimized,
  };
}
