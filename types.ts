export enum AppView {
  TIKTOK_CREATOR = 'TIKTOK_CREATOR',
  IMAGE_STUDIO = 'IMAGE_STUDIO',
  VEO_ANIMATOR = 'VEO_ANIMATOR'
}

export enum ImageSize {
  S_1K = '1K',
  S_2K = '2K',
  S_4K = '4K'
}

export interface GeneratedVideo {
  uri: string;
  prompt: string;
}

export interface GeneratedImage {
  url: string;
  prompt: string;
}

export interface TextStyle {
  fontFamily: string;
  color: string;
  fontSize: number; // relative scale 1-5
  textAlign: 'left' | 'center' | 'right';
}

export interface AudioTrack {
  id: string;
  name: string;
  url: string;
  isCustom?: boolean;
}

export interface TikTokState {
  sentiment: string;
  phrases: string[];
  selectedPhrase: string;
  videoUrl: string | null;
  loading: boolean;
  statusMessage: string;
  textStyle: TextStyle;
  audioTrack: AudioTrack | null;
}