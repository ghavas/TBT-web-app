"use client";
import { useEffect, useRef, useState } from "react";
import type { LiveVideo } from "@/lib/video";

export default function LiveVideoPlayer({ video }: { video: LiveVideo }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // Facebook's player needs to be told its size, so measure the space once before loading it.
  useEffect(() => { setWidth(Math.max(220, Math.floor(box.current?.clientWidth ?? 0))); }, []);
  const src = video.player && video.site === "Facebook" ? `${video.player}&width=${width}` : video.player;
  return (
    <section className="card live-video" aria-label="Live video">
      <h2>Live video</h2>
      {src && (
        <div className="live-video-box" ref={box}>
          {width > 0 && (
            <iframe src={src} title={`Tournament video on ${video.site}`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
          )}
        </div>
      )}
      <p className="hint">{src ? "Video not playing here?" : "The stream opens on its own page."}</p>
      <a className={`btn ${src ? "ghost small" : ""}`} href={video.link} target="_blank" rel="noreferrer">Watch on {video.site}</a>
    </section>
  );
}
