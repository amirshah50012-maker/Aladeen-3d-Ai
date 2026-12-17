import type { GraphicsQuality } from '../types/studio';

export interface GraphicsProfileConfig {
  id: GraphicsQuality;
  label: string;
  shortLabel: string;
  description: string;
  maxPixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: 256 | 512 | 1024;
  softShadows: boolean;
  rimLightEnabled: boolean;
  envIntensity: number;
  facialUpdateIntervalMs: number;
  maxUploadedShadowCasters: number;
}

export const GRAPHICS_PROFILES: Record<GraphicsQuality, GraphicsProfileConfig> = {
  low: {
    id: 'low',
    label: 'Low (Battery Saver)',
    shortLabel: 'Low',
    description: 'Best FPS & battery on budget Android devices. Uses fast contact shadows.',
    maxPixelRatio: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 256,
    softShadows: false,
    rimLightEnabled: false,
    envIntensity: 0.5,
    facialUpdateIntervalMs: 120,
    maxUploadedShadowCasters: 0,
  },
  medium: {
    id: 'medium',
    label: 'Medium (Mobile Smooth)',
    shortLabel: 'Med',
    description: 'Balanced 3D shadows, crisp shading, and smooth character motion for Android.',
    maxPixelRatio: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 512,
    softShadows: false,
    rimLightEnabled: true,
    envIntensity: 0.78,
    facialUpdateIntervalMs: 65,
    maxUploadedShadowCasters: 3,
  },
  high: {
    id: 'high',
    label: 'High (Studio)',
    shortLabel: 'High',
    description: 'Full soft shadows, crisp high-DPI rendering, and maximum PBR highlights.',
    maxPixelRatio: 2.0,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    softShadows: true,
    rimLightEnabled: true,
    envIntensity: 1.0,
    facialUpdateIntervalMs: 32,
    maxUploadedShadowCasters: 16,
  },
};

export const GRAPHICS_QUALITY_ORDER: GraphicsQuality[] = ['low', 'medium', 'high'];

export function getNextGraphicsQuality(current: GraphicsQuality): GraphicsQuality {
  const idx = GRAPHICS_QUALITY_ORDER.indexOf(current);
  return GRAPHICS_QUALITY_ORDER[(idx + 1) % GRAPHICS_QUALITY_ORDER.length];
}

export function detectDefaultGraphicsQuality(): GraphicsQuality {
  if (typeof navigator === 'undefined') return 'medium';
  const ua = navigator.userAgent || '';
  const isAndroidOrMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (isAndroidOrMobile && typeof mem === 'number' && mem <= 4) {
    return 'low';
  }
  return 'medium';
}

/**
 * Clamp simulation delta time so GC pauses or app resume never teleport characters.
 */
export function clampDeltaTime(rawDeltaSec: number, maxStepSec = 0.05): number {
  if (!Number.isFinite(rawDeltaSec) || rawDeltaSec <= 0) return 0;
  return Math.min(rawDeltaSec, maxStepSec);
}

/**
 * Computes shortest signed angular distance in [-PI, PI].
 */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Frame-rate-independent exponential angle damping for smooth character turning.
 */
export function dampAngle(
  currentRad: number,
  targetRad: number,
  lambda: number,
  dt: number,
): number {
  if (dt <= 0) return currentRad;
  const delta = shortestAngleDelta(currentRad, targetRad);
  const factor = 1 - Math.exp(-lambda * dt);
  return currentRad + delta * factor;
}

/**
 * Frame-rate-independent scalar exponential damping.
 */
export function dampScalar(
  current: number,
  target: number,
  lambda: number,
  dt: number,
): number {
  if (dt <= 0) return current;
  const factor = 1 - Math.exp(-lambda * dt);
  return current + (target - current) * factor;
}
