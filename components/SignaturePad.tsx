"use client";
import { useEffect, useRef, useState } from "react";

// Draw a signature with a finger, stylus or mouse. The form gets the lines as numbers in a hidden box.
export default function SignaturePad({ name, label }: { name: string; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<[number, number][][]>([]);
  const drawing = useRef(false);
  const [value, setValue] = useState("");

  function redraw() {
    const c = canvas.current!, g = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#0d1f73"; g.lineWidth = 2.4; g.lineCap = g.lineJoin = "round";
    for (const s of strokes.current!) {
      g.beginPath();
      if (s.length === 1) { g.arc(s[0][0], s[0][1], 1.4, 0, 7); g.fill(); continue; }
      s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
  }
  useEffect(() => { redraw(); window.addEventListener("resize", redraw); return () => window.removeEventListener("resize", redraw); }, []);

  const at = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    const clamp = (v: number, max: number) => Math.round(Math.min(Math.max(v, 0), max) * 10) / 10;
    return [clamp(e.clientX - r.left, r.width), clamp(e.clientY - r.top, r.height)];
  };
  const end = () => { if (drawing.current) { drawing.current = false; setValue(JSON.stringify(strokes.current)); } };

  return (
    <div>
      <div className="spread"><strong id={`${name}_label`}>{label}</strong>
        <button type="button" className="btn small ghost" onClick={() => { strokes.current = []; setValue(""); redraw(); }}>Clear</button>
      </div>
      <canvas
        ref={canvas} className="sign-pad" role="img" aria-labelledby={`${name}_label`}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); drawing.current = true; strokes.current!.push([at(e)]); redraw(); }}
        onPointerMove={(e) => { if (drawing.current) { strokes.current!.at(-1)!.push(at(e)); redraw(); } }}
        onPointerUp={end} onPointerCancel={end}
      />
      <input type="hidden" name={name} value={value} />
      <p className="hint" style={{ margin: ".3rem 0 1rem" }}>{value ? "Signature added." : "Sign in the box with your finger."}</p>
    </div>
  );
}
