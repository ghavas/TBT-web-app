"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Checks for a new stream once a minute, only while none is showing and the page is on screen.
export default function WaitForStream() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) router.refresh(); }, 60_000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
