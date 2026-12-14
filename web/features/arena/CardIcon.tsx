"use client";
import { useEffect, useRef } from "react";
import { type CardId, paintCardIcon } from "./use-arena";

export function CardIcon({ id, size }: { id: CardId; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) paintCardIcon(ref.current, id);
  }, [id]);
  return <canvas ref={ref} width={size * 2} height={size * 2} style={{ width: size, height: size, display: "block" }} />;
}

