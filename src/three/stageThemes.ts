import type { CameraAngle, StageBackground } from '../types/studio';

export interface StageThemeConfig {
  id: StageBackground;
  label: string;
  skyHex: string;
  fogHex: string;
  fogDensity: number;
  floorHex: string;
  gridPrimaryHex: string;
  gridSecondaryHex: string;
  keyColor: string;
  keyIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
}

export const STAGE_THEMES: Record<StageBackground, StageThemeConfig> = {
  midnight: {
    id: 'midnight',
    label: 'Midnight Studio',
    skyHex: '#090F1D',
    fogHex: '#090F1D',
    fogDensity: 0.032,
    floorHex: '#0E1729',
    gridPrimaryHex: '#2563EB',
    gridSecondaryHex: '#1E293B',
    keyColor: '#FFF3E0',
    keyIntensity: 2.1,
    hemiSky: '#60A5FA',
    hemiGround: '#1E293B',
    hemiIntensity: 0.85,
    rimColor: '#38BDF8',
    rimIntensity: 1.5,
  },
  sunset: {
    id: 'sunset',
    label: 'Desert Sunset',
    skyHex: '#23141E',
    fogHex: '#23141E',
    fogDensity: 0.03,
    floorHex: '#2A191F',
    gridPrimaryHex: '#F59E0B',
    gridSecondaryHex: '#451A25',
    keyColor: '#FFBA7A',
    keyIntensity: 2.3,
    hemiSky: '#FDBA74',
    hemiGround: '#3B1F2B',
    hemiIntensity: 0.8,
    rimColor: '#FB7185',
    rimIntensity: 1.4,
  },
  cyber: {
    id: 'cyber',
    label: 'Blue Grid Stage',
    skyHex: '#061124',
    fogHex: '#061124',
    fogDensity: 0.028,
    floorHex: '#081830',
    gridPrimaryHex: '#06B6D4',
    gridSecondaryHex: '#164E63',
    keyColor: '#E0F2FE',
    keyIntensity: 1.9,
    hemiSky: '#22D3EE',
    hemiGround: '#0F172A',
    hemiIntensity: 0.9,
    rimColor: '#3B82F6',
    rimIntensity: 1.8,
  },
  daylight: {
    id: 'daylight',
    label: 'Daylight Set',
    skyHex: '#1E293B',
    fogHex: '#1E293B',
    fogDensity: 0.022,
    floorHex: '#283548',
    gridPrimaryHex: '#94A3B8',
    gridSecondaryHex: '#334155',
    keyColor: '#FFFBEB',
    keyIntensity: 2.4,
    hemiSky: '#E2E8F0',
    hemiGround: '#334155',
    hemiIntensity: 1.05,
    rimColor: '#93C5FD',
    rimIntensity: 1.1,
  },
  forest: {
    id: 'forest',
    label: 'Emerald Dusk',
    skyHex: '#091917',
    fogHex: '#091917',
    fogDensity: 0.032,
    floorHex: '#0D2420',
    gridPrimaryHex: '#10B981',
    gridSecondaryHex: '#134E4A',
    keyColor: '#FEF3C7',
    keyIntensity: 2.0,
    hemiSky: '#6EE7B7',
    hemiGround: '#064E3B',
    hemiIntensity: 0.85,
    rimColor: '#34D399',
    rimIntensity: 1.35,
  },
};

export interface CameraPresetConfig {
  id: CameraAngle;
  label: string;
  positionOffset: [number, number, number];
  targetYRatio: number;
}

export const CAMERA_PRESETS: Record<CameraAngle, CameraPresetConfig> = {
  hero: {
    id: 'hero',
    label: '3/4 Hero',
    positionOffset: [1.35, 1.72, 4.45],
    targetYRatio: 0.45,
  },
  front: {
    id: 'front',
    label: 'Front',
    positionOffset: [0, 1.45, 3.95],
    targetYRatio: 0.45,
  },
  closeup: {
    id: 'closeup',
    label: 'Close-Up',
    positionOffset: [0.6, 1.45, 1.75],
    targetYRatio: 0.7,
  },
  wide: {
    id: 'wide',
    label: 'Wide Shot',
    positionOffset: [3.1, 2.25, 5.2],
    targetYRatio: 0.43,
  },
  low: {
    id: 'low',
    label: 'Low Angle',
    positionOffset: [1.65, 0.58, 3.1],
    targetYRatio: 0.48,
  },
};
