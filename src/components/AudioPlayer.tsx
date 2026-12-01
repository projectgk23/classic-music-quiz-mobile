import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Track } from '../shared/types';

interface Props {
  src: string;
  track: Track;
  startSec: number;
  phraseLimitSec: number | null;
  autoPlay: boolean;
  volume: number;
  onVolumeChange: (v: number) => void;
  revealed: boolean;
  durationRevealed: boolean;
  onRevealDuration: () => void;
  canExtend: boolean;
  onExtend?: () => void;
  replaySignal: number;
  pauseSignal?: number;
}

const BAR_COUNT = 24;

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const AudioPlayer: React.FC<Props> = ({
  src,
  track,
  startSec,
  phraseLimitSec,
  autoPlay,
  volume,
  onVolumeChange,
  revealed,
  durationRevealed,
  onRevealDuration,
  canExtend,
  onExtend,
  replaySignal,
  pauseSignal = 0,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const analyserFailedRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);

  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [durationSec, setDurationSec] = useState(track.totalDurationSec ?? 0);
  const [tapHint, setTapHint] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showVolume, setShowVolume] = useState(false);

  const ensureAnalyser = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || analyserFailedRef.current) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          analyserFailedRef.current = true;
          return;
        }
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        const source = ctx.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(ctx.destination);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
        sourceRef.current = source;
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => undefined);
      }
    } catch {
      analyserFailedRef.current = true;
    }
  }, []);

  const drawVisualizer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width <= 0 || height <= 0) return;
    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const style = getComputedStyle(document.documentElement);
    const accent = style.getPropertyValue('--accent').trim() || '#005fb8';
    const subtle = style.getPropertyValue('--border-strong').trim() || '#d1d1d6';

    const analyser = analyserRef.current;
    const data = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;
    let hasSignal = false;
    if (analyser && data && playing) {
      analyser.getByteFrequencyData(data);
      for (let i = 0; i < data.length; i++) {
        if (data[i] > 0) {
          hasSignal = true;
          break;
        }
      }
    }

    const gap = 3;
    const barW = Math.max(3, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);
    const midY = height / 2;
    const nowSec = performance.now() / 1000;

    for (let i = 0; i < BAR_COUNT; i++) {
      let norm = 0.09;
      if (playing) {
        if (data && hasSignal) {
          const binIndex = Math.min(data.length - 1, Math.floor((i / BAR_COUNT) * (data.length * 0.7)));
          norm = Math.max(0.09, data[binIndex] / 255);
        } else {
          // Gentle fallback wave if analyser cannot read audio samples
          norm = 0.22 + 0.35 * Math.abs(Math.sin(nowSec * 3.8 + i * 0.45));
        }
      }
      const barH = Math.max(4, norm * (height - 8));
      const x = i * (barW + gap);
      const y = midY - barH / 2;

      ctx.fillStyle = playing ? accent : subtle;
      ctx.globalAlpha = playing ? 0.38 + norm * 0.62 : 0.45;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (playing) {
      rafRef.current = requestAnimationFrame(drawVisualizer);
    }
  }, [playing]);

  useEffect(() => {
    drawVisualizer();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [drawVisualizer, playing]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
  }, [volume]);

  // Prevent spoiler in Android notification bar / lock screen while answering
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: revealed ? track.titleJa : '出題中…（曲名は非表示）',
        artist: revealed ? track.composerJa : 'クラシック名曲フレーズクイズ',
        album: 'クラシック名曲フレーズクイズ',
      });
    } catch {
      // Ignore if MediaMetadata is unsupported
    }
  }, [revealed, track.composerJa, track.titleJa]);

  const playFromStart = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setErrorMsg(null);
    setTapHint(false);
    ensureAnalyser();
    try {
      audio.currentTime = startSec;
      setCurrentSec(startSec);
      await audio.play();
      setPlaying(true);
    } catch (err) {
      setPlaying(false);
      if (err instanceof Error && err.name === 'NotAllowedError') {
        setTapHint(true);
      } else if (err instanceof Error && err.name !== 'AbortError') {
        setErrorMsg('音声の再生を開始できませんでした。再生ボタンをタップしてください。');
      }
    }
  }, [ensureAnalyser, startSec]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    setTapHint(false);
    setErrorMsg(null);
    ensureAnalyser();
    const limitEnd = phraseLimitSec !== null ? startSec + phraseLimitSec : durationSec || Infinity;
    if (audio.currentTime < startSec || audio.currentTime >= limitEnd - 0.15) {
      audio.currentTime = startSec;
    }
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      setErrorMsg('音声の再生に失敗しました。通信状況を確認してもう一度お試しください。');
    }
  }, [durationSec, ensureAnalyser, phraseLimitSec, playing, startSec]);

  // Reset and optionally auto-play when track changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setErrorMsg(null);
    setTapHint(false);
    setPlaying(false);
    setLoading(true);
    setCurrentSec(startSec);
    setDurationSec(track.totalDurationSec ?? 0);
    audio.pause();
    audio.src = src;
    audio.load();

    const onLoaded = () => {
      setLoading(false);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDurationSec(audio.duration);
        audio.currentTime = Math.min(startSec, Math.max(0, audio.duration - 0.5));
      }
      if (autoPlay) {
        void playFromStart();
      }
    };
    const onCanPlay = () => setLoading(false);

    audio.addEventListener('loadedmetadata', onLoaded, { once: true });
    audio.addEventListener('canplay', onCanPlay, { once: true });
    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('canplay', onCanPlay);
      audio.pause();
    };
  }, [src, startSec, autoPlay, playFromStart, track.totalDurationSec]);

  useEffect(() => {
    if (replaySignal > 0) {
      void playFromStart();
    }
  }, [replaySignal, playFromStart]);

  useEffect(() => {
    if (pauseSignal > 0) {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        audio.pause();
        setPlaying(false);
      }
    }
  }, [pauseSignal]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      const t = audio.currentTime;
      setCurrentSec(t);
      if (!revealed && phraseLimitSec !== null) {
        const end = startSec + phraseLimitSec;
        if (t >= end) {
          audio.pause();
          setPlaying(false);
        }
      }
    };
    const onEnded = () => setPlaying(false);
    const onPause = () => setPlaying(false);
    const onPlay = () => {
      setPlaying(true);
      setTapHint(false);
      setLoading(false);
    };
    const onWaiting = () => setLoading(true);
    const onPlaying = () => setLoading(false);
    const onError = () => {
      setPlaying(false);
      setLoading(false);
      setErrorMsg('音源を読み込めませんでした。オンライン接続を確認して再試行してください。');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('error', onError);
    };
  }, [phraseLimitSec, revealed, startSec]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
        audioCtxRef.current = null;
      }
    };
  }, []);

  const effectiveStart = revealed ? 0 : startSec;
  const effectiveEnd =
    revealed || phraseLimitSec === null
      ? durationSec || 180
      : Math.min(durationSec || startSec + phraseLimitSec, startSec + phraseLimitSec);
  const span = Math.max(0.1, effectiveEnd - effectiveStart);
  const relPos = Math.max(0, Math.min(span, currentSec - effectiveStart));
  const pct = Math.max(0, Math.min(100, (relPos / span) * 100));
  const showDuration = revealed || durationRevealed;

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextTime = effectiveStart + (Number(e.target.value) / 100) * span;
    audio.currentTime = nextTime;
    setCurrentSec(nextTime);
  };

  const handleSkipBy = (deltaSec: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const upperBound = Math.max(effectiveStart, effectiveEnd - 0.5);
    const nextTime = Math.max(effectiveStart, Math.min(upperBound, audio.currentTime + deltaSec));
    audio.currentTime = nextTime;
    setCurrentSec(nextTime);
  };

  return (
    <div className="player-card">
      <audio ref={audioRef} preload="metadata" crossOrigin="anonymous" playsInline />

      <div className="player-top">
        <button
          type="button"
          className={`play-circle-btn ${playing ? 'playing' : ''} ${tapHint ? 'pulse-hint' : ''}`}
          onClick={() => void togglePlay()}
          aria-label={playing ? '一時停止' : '再生'}
        >
          {playing ? '❚❚' : '▶'}
        </button>

        <div className="player-viz-wrap">
          <canvas ref={canvasRef} className="viz-canvas" />
          <div className="seek-row">
            <span className="time-label">{formatTime(relPos)}</span>
            {showDuration ? (
              <>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.5}
                  value={pct}
                  onChange={handleSeek}
                  className="seek-slider"
                  aria-label="再生位置"
                />
                <span
                  className={`time-label time-total ${!revealed && durationRevealed ? 'hint-revealed' : ''}`}
                  title={!revealed && durationRevealed ? 'ヒントとして全体の長さを表示中' : '全体の長さ'}
                >
                  {formatTime(span)}
                </span>
              </>
            ) : (
              <>
                <div
                  className={`hidden-seek-track ${playing ? 'playing' : ''}`}
                  title="残り時間から曲を推測しないよう、全体の長さとシーク位置を非表示にしています"
                >
                  <div className="hidden-seek-bar" />
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  className="duration-hint-btn"
                  onClick={onRevealDuration}
                  title="ヒント：タップすると全体の秒数とシークバーを表示します"
                >
                  👁 ??:??
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {tapHint && (
        <div className="player-hint">
          ブラウザの制限により自動再生が保留されました。左の <strong>▶ ボタン</strong> をタップして聴いてください。
        </div>
      )}

      <div className="player-actions">
        <div className="player-actions-left">
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => void playFromStart()}
          >
            ↺ 最初から
          </button>
          {!showDuration && (
            <>
              <button
                type="button"
                tabIndex={-1}
                className="btn-secondary btn-sm"
                onClick={() => handleSkipBy(-10)}
                title="10秒戻る"
              >
                −10秒
              </button>
              <button
                type="button"
                tabIndex={-1}
                className="btn-secondary btn-sm"
                onClick={() => handleSkipBy(10)}
                title="10秒進める"
              >
                ＋10秒
              </button>
            </>
          )}
          {!revealed && canExtend && onExtend && (
            <button type="button" className="btn-secondary btn-sm" onClick={onExtend}>
              ＋10秒延長
            </button>
          )}
          <span className="badge-subtle">
            {loading && playing
              ? '読込中…'
              : phraseLimitSec === null
              ? showDuration
                ? 'フル再生'
                : 'フル再生（秒数非表示）'
              : `${phraseLimitSec}秒制限`}
          </span>
        </div>

        <button
          type="button"
          className="icon-btn icon-btn-sm"
          onClick={() => setShowVolume((v) => !v)}
          aria-label="音量調整"
          title="音量調整"
        >
          {volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
        </button>
      </div>

      {showVolume && (
        <div className="volume-drawer">
          <span className="muted-text">音量 {Math.round(volume * 100)}%</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="seek-slider"
            aria-label="音量"
          />
        </div>
      )}

      {errorMsg && <div className="player-error">{errorMsg}</div>}
    </div>
  );
};
