import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { MusicMood, StoryScene } from '../types/studio';
import { scheduleSfxOnContext, type StudioAudioEngine } from '../audio/cartoonMusicSynth';

export interface VideoExportCapabilities {
  supported: boolean;
  formatLabel: string;
  extension: 'mp4' | 'webm';
  canUseWebCodecsMp4: boolean;
  mediaRecorderMime: string | null;
}

export interface VideoExportProgress {
  percent: number;
  sceneIndex: number;
  totalScenes: number;
  statusText: string;
}

export interface VideoExportResult {
  blob: Blob;
  extension: 'mp4' | 'webm';
  mimeType: string;
  durationSec: number;
}

export async function detectVideoExportCapabilities(): Promise<VideoExportCapabilities> {
  // Only select WebCodecs H.264/AAC MP4 if hardware-accelerated VideoEncoder AND AAC AudioEncoder are supported,
  // avoiding slow software OpenH264 flush hangs on Linux/mobile GPUs.
  let canUseWebCodecsMp4 = false;
  if (
    typeof VideoEncoder !== 'undefined' &&
    typeof VideoFrame !== 'undefined' &&
    typeof AudioEncoder !== 'undefined'
  ) {
    try {
      const [vCheck, aCheck] = await Promise.all([
        VideoEncoder.isConfigSupported({
          codec: 'avc1.42001f',
          width: 1280,
          height: 720,
          bitrate: 2_400_000,
          framerate: 24,
          hardwareAcceleration: 'prefer-hardware',
        }),
        AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          sampleRate: 44100,
          numberOfChannels: 1,
          bitrate: 96000,
        }),
      ]);
      canUseWebCodecsMp4 = Boolean(vCheck.supported && aCheck.supported);
    } catch {
      canUseWebCodecsMp4 = false;
    }
  }

  let mediaRecorderMime: string | null = null;
  if (typeof MediaRecorder !== 'undefined') {
    const candidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) {
        mediaRecorderMime = mime;
        break;
      }
    }
  }

  if (canUseWebCodecsMp4 || (mediaRecorderMime && mediaRecorderMime.startsWith('video/mp4'))) {
    return {
      supported: true,
      formatLabel: 'MP4 (H.264)',
      extension: 'mp4',
      canUseWebCodecsMp4,
      mediaRecorderMime,
    };
  }

  if (mediaRecorderMime) {
    return {
      supported: true,
      formatLabel: 'WebM Video (Fast Browser Export)',
      extension: 'webm',
      canUseWebCodecsMp4: false,
      mediaRecorderMime,
    };
  }

  return {
    supported: false,
    formatLabel: 'Unsupported in this browser',
    extension: 'webm',
    canUseWebCodecsMp4: false,
    mediaRecorderMime: null,
  };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, 3);
}

export function drawExportFrame(
  sourceCanvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  subtitleText: string,
  sceneTitle: string,
) {
  ctx.fillStyle = '#070B14';
  ctx.fillRect(0, 0, width, height);

  const srcW = sourceCanvas.width || width;
  const srcH = sourceCanvas.height || height;
  const srcAspect = srcW / srcH;
  const dstAspect = width / height;

  let drawW = width;
  let drawH = height;
  let drawX = 0;
  let drawY = 0;
  if (srcAspect > dstAspect) {
    drawH = height;
    drawW = height * srcAspect;
    drawX = (width - drawW) / 2;
  } else {
    drawW = width;
    drawH = width / srcAspect;
    drawY = (height - drawH) / 2;
  }
  ctx.drawImage(sourceCanvas, drawX, drawY, drawW, drawH);

  if (sceneTitle) {
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const titleW = Math.min(width - 48, ctx.measureText(sceneTitle).width + 28);
    ctx.fillStyle = 'rgba(7, 11, 20, 0.72)';
    ctx.beginPath();
    ctx.roundRect(24, 20, titleW, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#93C5FD';
    ctx.fillText(sceneTitle, 38, 37);
  }

  if (subtitleText.trim()) {
    const fontSize = width >= 1400 ? 34 : width >= 1000 ? 28 : 24;
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const maxTextWidth = width - 100;
    const lines = wrapTextLines(ctx, subtitleText, maxTextWidth);
    const lineHeight = fontSize * 1.32;
    const boxH = lines.length * lineHeight + 28;
    const boxY = height - boxH - 28;
    const boxW = Math.min(width - 48, maxTextWidth + 48);
    const boxX = (width - boxW) / 2;

    ctx.fillStyle = 'rgba(5, 9, 18, 0.84)';
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 16);
    ctx.fill();

    ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((line, idx) => {
      const ly = boxY + 14 + lineHeight * (idx + 0.5);
      ctx.fillText(line, width / 2, ly);
    });
  }
}

const MOOD_FREQS: Record<Exclude<MusicMood, 'none'>, { notes: number[]; stepSec: number; wave: OscillatorType }> = {
  cheerful: { notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33], stepSec: 0.26, wave: 'triangle' },
  adventure: { notes: [392.0, 440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88], stepSec: 0.23, wave: 'sawtooth' },
  mystery: { notes: [293.66, 349.23, 329.63, 277.18, 293.66, 440.0, 392.0, 349.23], stepSec: 0.42, wave: 'sine' },
  calm: { notes: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 392.0], stepSec: 0.38, wave: 'sine' },
};

async function renderOfflineAudioTrack(
  scenes: StoryScene[],
  musicMood: MusicMood,
  customMusicRawBuffer: ArrayBuffer | null,
  totalSec: number,
  sampleRate = 44100,
): Promise<AudioBuffer | null> {
  const hasNarration = scenes.some((s) => Boolean(s.audioWavBase64));
  const hasSfx = scenes.some((s) => s.sfx && s.sfx !== 'none');
  if (musicMood === 'none' && !hasNarration && !hasSfx && !customMusicRawBuffer) return null;

  const length = Math.max(sampleRate, Math.ceil(totalSec * sampleRate));
  const offline = new OfflineAudioContext(1, length, sampleRate);

  if (customMusicRawBuffer && musicMood !== 'none') {
    try {
      const decoded = await offline.decodeAudioData(customMusicRawBuffer.slice(0));
      const musicGain = offline.createGain();
      musicGain.gain.value = 0.22;
      musicGain.connect(offline.destination);
      const src = offline.createBufferSource();
      src.buffer = decoded;
      src.loop = true;
      src.connect(musicGain);
      src.start(0);
    } catch {
      // Fallback below if decode fails
    }
  } else if (musicMood !== 'none') {
    const cfg = MOOD_FREQS[musicMood];
    const musicGain = offline.createGain();
    musicGain.gain.value = 0.14;
    musicGain.connect(offline.destination);

    let t = 0;
    let i = 0;
    while (t < totalSec) {
      const osc = offline.createOscillator();
      const env = offline.createGain();
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(cfg.notes[i % cfg.notes.length], t);
      const dur = cfg.stepSec * 0.85;
      env.gain.setValueAtTime(0.001, t);
      env.gain.exponentialRampToValueAtTime(cfg.wave === 'sawtooth' ? 0.18 : 0.3, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(env);
      env.connect(musicGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += cfg.stepSec;
      i += 1;
    }
  }

  let cursor = 0;
  for (const scene of scenes) {
    if (scene.sfx && scene.sfx !== 'none') {
      const sfxGain = offline.createGain();
      sfxGain.gain.value = 0.65;
      sfxGain.connect(offline.destination);
      scheduleSfxOnContext(offline, sfxGain, scene.sfx, cursor + 0.1);
    }
    if (scene.audioWavBase64) {
      try {
        const bin = atob(scene.audioWavBase64);
        const bytes = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
        const decoded = await offline.decodeAudioData(bytes.buffer.slice(0));
        const src = offline.createBufferSource();
        src.buffer = decoded;
        src.connect(offline.destination);
        src.start(cursor);
      } catch {
        // Skip invalid audio chunk gracefully
      }
    }
    cursor += scene.duration;
  }

  return await offline.startRendering();
}

export async function exportCartoonVideo(params: {
  scenes: StoryScene[];
  musicMood: MusicMood;
  width: number;
  height: number;
  fps?: number;
  getSourceCanvas: () => HTMLCanvasElement | null;
  prepareSceneForExport: (scene: StoryScene, sceneElapsedSec: number, dtSec: number) => void;
  audioEngine: StudioAudioEngine;
  signal: AbortSignal;
  onProgress: (p: VideoExportProgress) => void;
}): Promise<VideoExportResult> {
  const {
    scenes,
    musicMood,
    width,
    height,
    fps = 24,
    getSourceCanvas,
    prepareSceneForExport,
    audioEngine,
    signal,
    onProgress,
  } = params;

  if (scenes.length === 0) {
    throw new Error('Add at least one scene before exporting video.');
  }

  const caps = await detectVideoExportCapabilities();
  if (!caps.supported) {
    throw new Error('This browser does not support client-side video recording or WebCodecs.');
  }

  const totalSec = scenes.reduce((sum, s) => sum + Math.max(1, s.duration), 0);
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = width;
  exportCanvas.height = height;
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D compositing canvas for video export.');
  }

  const customMusicRawBuffer = audioEngine.getCustomMusicInfo().rawBuffer;

  // Path A: Hardware-accelerated WebCodecs H.264/AAC MP4 Exporter via mp4-muxer
  if (caps.canUseWebCodecsMp4) {
    onProgress({
      percent: 2,
      sceneIndex: 0,
      totalScenes: scenes.length,
      statusText: 'Mixing soundtrack & preparing MP4 encoder…',
    });

    const sampleRate = 44100;
    const audioBuffer = await renderOfflineAudioTrack(
      scenes,
      musicMood,
      customMusicRawBuffer,
      totalSec,
      sampleRate,
    );

    const muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: {
        codec: 'avc',
        width,
        height,
        frameRate: fps,
      },
      audio: audioBuffer
        ? {
            codec: 'aac',
            numberOfChannels: 1,
            sampleRate,
          }
        : undefined,
      fastStart: 'in-memory',
    });

    let encoderError: Error | null = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });
    videoEncoder.configure({
      codec: 'avc1.42001f',
      width,
      height,
      bitrate: width >= 1920 ? 4_000_000 : 2_400_000,
      framerate: fps,
      hardwareAcceleration: 'prefer-hardware',
    });

    let audioEncoder: AudioEncoder | null = null;
    if (audioBuffer) {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (err) => {
          encoderError = err instanceof Error ? err : new Error(String(err));
        },
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: 1,
        bitrate: 96000,
      });

      const channelData = audioBuffer.getChannelData(0);
      const chunkSamples = 4096;
      for (let offset = 0; offset < channelData.length; offset += chunkSamples) {
        if (signal.aborted) break;
        const slice = channelData.subarray(offset, Math.min(offset + chunkSamples, channelData.length));
        const audioData = new AudioData({
          format: 'f32',
          sampleRate,
          numberOfFrames: slice.length,
          numberOfChannels: 1,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: slice,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
    }

    const totalFrames = Math.ceil(totalSec * fps);
    const dt = 1 / fps;
    let globalFrame = 0;

    for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
      const scene = scenes[sIdx];
      const sceneFrames = Math.max(fps, Math.round(scene.duration * fps));
      for (let f = 0; f < sceneFrames; f++) {
        if (signal.aborted) {
          videoEncoder.close();
          audioEncoder?.close();
          throw new Error('Export cancelled by user.');
        }
        if (encoderError) throw encoderError;

        const sceneElapsed = f * dt;
        prepareSceneForExport(scene, sceneElapsed, dt);

        const src = getSourceCanvas();
        if (src) {
          drawExportFrame(src, ctx, width, height, scene.text, scene.title);
        }

        const timestampUs = Math.round((globalFrame / fps) * 1_000_000);
        const frame = new VideoFrame(exportCanvas, {
          timestamp: timestampUs,
          duration: Math.round(dt * 1_000_000),
        });
        videoEncoder.encode(frame, { keyFrame: f === 0 || globalFrame % (fps * 2) === 0 });
        frame.close();

        globalFrame += 1;
        if (globalFrame % 4 === 0 || f === sceneFrames - 1) {
          onProgress({
            percent: Math.min(96, Math.round((globalFrame / totalFrames) * 94) + 2),
            sceneIndex: sIdx + 1,
            totalScenes: scenes.length,
            statusText: `Rendering ${scene.title} (${globalFrame}/${totalFrames} frames)…`,
          });
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    }

    onProgress({
      percent: 98,
      sceneIndex: scenes.length,
      totalScenes: scenes.length,
      statusText: 'Finalizing MP4 file…',
    });

    await videoEncoder.flush();
    videoEncoder.close();
    if (audioEncoder) {
      await audioEncoder.flush();
      audioEncoder.close();
    }
    muxer.finalize();

    const buffer = (muxer.target as ArrayBufferTarget).buffer;
    return {
      blob: new Blob([buffer], { type: 'video/mp4' }),
      extension: 'mp4',
      mimeType: 'video/mp4',
      durationSec: totalSec,
    };
  }

  // Path B: Fast MediaRecorder Stream Export (MP4 or WebM depending on browser)
  const mimeType = caps.mediaRecorderMime!;
  const videoStream = exportCanvas.captureStream(fps);
  const audioStream = audioEngine.getOutputMediaStream();
  const combinedTracks = [...videoStream.getVideoTracks()];
  if (audioStream) {
    combinedTracks.push(...audioStream.getAudioTracks());
  }
  const combinedStream = new MediaStream(combinedTracks);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: width >= 1920 ? 3_600_000 : 2_200_000,
  });
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Browser MediaRecorder failed during video capture.'));
  });

  audioEngine.startMusic(musicMood);
  recorder.start(250);

  try {
    const dtMs = 1000 / fps;
    let elapsedTotal = 0;

    for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
      const scene = scenes[sIdx];
      if (scene.sfx && scene.sfx !== 'none') {
        audioEngine.playSfx(scene.sfx);
      }
      if (scene.audioWavBase64) {
        void audioEngine.playWavBase64(scene.audioWavBase64);
      }

      const sceneStart = performance.now();
      let prevTick = sceneStart;
      while (true) {
        if (signal.aborted) {
          throw new Error('Export cancelled by user.');
        }
        const now = performance.now();
        const sceneElapsed = (now - sceneStart) / 1000;
        if (sceneElapsed >= scene.duration) break;

        const dtSec = Math.min(0.1, (now - prevTick) / 1000);
        prevTick = now;

        prepareSceneForExport(scene, sceneElapsed, dtSec);
        const src = getSourceCanvas();
        if (src) {
          drawExportFrame(src, ctx, width, height, scene.text, scene.title);
        }

        const overallPct = Math.min(
          98,
          Math.round(((elapsedTotal + sceneElapsed) / totalSec) * 100),
        );
        onProgress({
          percent: overallPct,
          sceneIndex: sIdx + 1,
          totalScenes: scenes.length,
          statusText: `Recording ${scene.title} (${Math.round(elapsedTotal + sceneElapsed)}s / ${totalSec}s)…`,
        });

        await new Promise((r) => setTimeout(r, dtMs));
      }
      elapsedTotal += scene.duration;
    }
  } finally {
    audioEngine.stopAll();
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    videoStream.getTracks().forEach((t) => t.stop());
  }

  const blob = await stopPromise;
  return {
    blob,
    extension: caps.extension,
    mimeType,
    durationSec: totalSec,
  };
}
