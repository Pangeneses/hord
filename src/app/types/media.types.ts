export enum VideoCodecEnum {
  All = 'All',
  H264 = 'H.264',
  H265 = 'H.265 / HEVC',
  VP9 = 'VP9',
  AV1 = 'AV1',
  MPEG4 = 'MPEG-4',
  ProRes = 'Apple ProRes',
  DNxHD = 'Avid DNxHD',
}

export enum BitRate {
  All = 'All',

  // Low‑end streaming / mobile
  V500K = '500kbps',
  V1M = '1Mbps',
  V2M = '2Mbps',

  // Standard HD streaming
  V4M = '4Mbps',
  V6M = '6Mbps',
  V8M = '8Mbps',

  // High‑quality HD / entry‑level 4K
  V12M = '12Mbps',
  V16M = '16Mbps',
  V20M = '20Mbps',

  // Professional / mezzanine
  V35M = '35Mbps',
  V50M = '50Mbps',
  V100M = '100Mbps',

  // Mastering / visually lossless
  Lossless = 'Lossless',
}

export interface VideoCodec {
  vcodec: VideoCodecEnum;
  bitrate: BitRate;
  width: number;
  height: number;
  fps: number;
}

export enum AudioCodecEnum {
  All = 'All',

  // Uncompressed / PCM
  WAV = 'wav',
  PCM = 'pcm',

  // Lossless
  FLAC = 'flac',
  ALAC = 'alac',

  // Lossy (common streaming formats)
  MP3 = 'mp3',
  AAC = 'aac',
  OGG = 'ogg',
  OPUS = 'opus',

  // High‑resolution / studio formats
  DSD = 'dsd', // Direct Stream Digital (DSD64–DSD1024)
  MQA = 'mqa', // Master Quality Authenticated

  // Surround / cinema formats
  AC3 = 'ac3', // Dolby Digital
  EAC3 = 'eac3', // Dolby Digital Plus
  TRUEHD = 'truehd', // Dolby TrueHD (lossless)
  DTS = 'dts', // DTS Core
  DTSHD = 'dtshd', // DTS‑HD High Resolution / Master Audio
}

export enum SampleRate {
  All = 0,

  // Standard PCM
  SR8000 = 8000,
  SR11025 = 11025,
  SR12000 = 12000,
  SR16000 = 16000,
  SR22050 = 22050,
  SR24000 = 24000,
  SR32000 = 32000,
  SR44100 = 44100,
  SR48000 = 48000,

  // High‑Resolution PCM
  SR88200 = 88200,
  SR96000 = 96000,
  SR176400 = 176400,
  SR192000 = 192000,

  // DXD / Ultra‑High PCM
  SR352800 = 352800, // DXD
  SR384000 = 384000,

  // Extreme PCM (supported by some DACs/interfaces)
  SR705600 = 705600,
  SR768000 = 768000,

  // DSD sample rates (1‑bit sigma‑delta)
  DSD64 = 2822400,
  DSD128 = 5644800,
  DSD256 = 11289600,
  DSD512 = 22579200,
  DSD1024 = 45158400,
}

export enum BitDepth {
  All = 0,

  BD8 = 8,
  BD16 = 16,
  BD20 = 20,
  BD24 = 24,
  BD32 = 32, // 32‑bit float or int
  BD64 = 64, // 64‑bit float (DAW internal)
}

export interface AudioCodec {
  acodec: AudioCodecEnum;
  samplerate: SampleRate;
  bitDepth: BitDepth;
  channels: number;
}

export enum ImageCodecEnum {
  All = 'All',

  JPEG = 'jpeg',
  PNG = 'png',
  GIF = 'gif',
  WEBP = 'webp',
  AVIF = 'avif',
  HEIF = 'heif',
  BMP = 'bmp',
  TIFF = 'tiff',
  SVG = 'svg',
  ICO = 'ico',
}

export enum ColorModelEnum {
  All = 'All',

  RGB = 'RGB',
  RGBA = 'RGBA',
  CMYK = 'CMYK',
  YCbCr = 'YCbCr',
  Grayscale = 'Grayscale',
  Indexed = 'Indexed',
}

export enum ImageCompressionEnum {
  All = 'All',

  Lossy = 'Lossy', // JPEG, WebP (lossy), AVIF (lossy)
  Lossless = 'Lossless', // PNG, WebP (lossless), AVIF (lossless)
  None = 'None', // BMP, raw TIFF
}

export interface ImageCodec {
  icodec: ImageCodecEnum;
  width: number;
  height: number;

  bitDepth: BitDepth; // 8, 16, 24, 32, etc.
  colorModel: ColorModelEnum; // RGB, CMYK, YCbCr, etc.
  compression: ImageCompressionEnum;

  animated?: boolean; // GIF, WebP, APNG
  frameCount?: number; // if animated
  orientation?: number; // EXIF orientation (1–8)
}

export enum ContainerEnum {
  All = 'All',

  // Video containers
  MP4 = 'mp4',
  MKV = 'mkv',
  MOV = 'mov',
  AVI = 'avi',
  WEBM = 'webm',
}

export interface MultiMediaMetadata {
  video: VideoCodec;
  audio: AudioCodec;
  duration: string;
  container: ContainerEnum;
}

export interface ImageProps {
  type:   string;
  size:   number;
  width:  number;
  height: number;
  aspect: number;
  url:    string;
  file:   File;
}

export interface AudioProps {
  type:   string;
  size:   number;
  length:  number;
  url:    string;
  file:   File;
}

export interface VideoProps {
  type:   string;
  size:   number;
  width:  number;
  height: number;
  aspect: number;
  url:    string;
  file:   File;
}