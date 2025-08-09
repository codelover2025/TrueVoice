import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { WaveFile } from 'wavefile';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function convertWebmToWav(blob: Blob): Promise<Blob> {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new AudioContext();
  const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

  const channelData = audioBuffer.getChannelData(0); // mono
  const samples = new Int16Array(channelData.length);

  for (let i = 0; i < channelData.length; i++) {
    samples[i] = Math.max(-1, Math.min(1, channelData[i])) * 0x7FFF;
  }

  const wav = new WaveFile();
  wav.fromScratch(1, audioBuffer.sampleRate, '16', samples);

  const wavBuffer = wav.toBuffer();
  return new Blob([wavBuffer], { type: 'audio/wav' });
}
