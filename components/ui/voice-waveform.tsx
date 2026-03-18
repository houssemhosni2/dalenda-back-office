"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface VoiceWaveformProps {
  analyser: AnalyserNode | null;
  className?: string;
  barCount?: number;
}

export function VoiceWaveform({ analyser, className, barCount = 5 }: VoiceWaveformProps) {
  const [bars, setBars] = useState<number[]>(() => Array(barCount).fill(3));
  const animRef = useRef<number>(0);

  useEffect(() => {
    if (!analyser) return;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let cancelled = false;

    function tick() {
      if (cancelled) return;
      analyser!.getByteFrequencyData(dataArray);

      const step = Math.max(1, Math.floor(dataArray.length / barCount));
      const heights: number[] = [];
      for (let i = 0; i < barCount; i++) {
        const val = dataArray[i * step] ?? 0;
        heights.push(3 + (val / 255) * 17);
      }
      setBars(heights);
      animRef.current = requestAnimationFrame(tick);
    }

    animRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(animRef.current);
    };
  }, [analyser, barCount]);

  return (
    <div className={cn("flex h-5 items-end gap-0.5", className)}>
      {bars.map((h, i) => (
        <span
          key={i}
          className="w-0.5 rounded-full bg-red-500 transition-[height] duration-75"
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
}
