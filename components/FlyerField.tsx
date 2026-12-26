"use client";
import { useEffect, useRef, useState } from "react";

const MAX_SIDE = 1800; // sharp enough to zoom in and read on a phone
const TARGET_BYTES = 1_500_000;

async function shrink(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  let scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  let blob: Blob | null = null;
  for (let tries = 0; tries < 5; tries++) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; // see-through areas become white
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    blob = await new Promise<Blob | null>((done) => c.toBlob(done, "image/jpeg", 0.88));
    if (blob && blob.size <= TARGET_BYTES) break;
    scale *= 0.8;
  }
  bmp.close();
  if (!blob) throw new Error("no image");
  return new File([blob], "flyer.jpg", { type: "image/jpeg" });
}

export default function FlyerField({ current }: { current: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const pick = useRef(0);
  const [preview, setPreview] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [remove, setRemove] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function chosen() {
    const el = input.current!;
    const mine = ++pick.current;
    const file = el.files?.[0];
    setPreview(null);
    setNote("");
    el.setCustomValidity("");
    if (!file) return;
    setRemove(false);
    el.setCustomValidity("The flyer is still getting ready. Try again in a moment."); // holds the form until it's done
    setNote("Getting the flyer ready…");
    try {
      const small = await shrink(file);
      if (mine !== pick.current) return;
      const dt = new DataTransfer();
      dt.items.add(small);
      el.files = dt.files;
      setPreview(URL.createObjectURL(small));
      setNote("This flyer will be saved with the tournament.");
    } catch {
      if (mine !== pick.current) return;
      el.value = "";
      setNote("That file couldn't be opened as a picture. Choose a JPG or PNG. If your flyer is a PDF, take a screenshot of it and upload that.");
    }
    el.setCustomValidity("");
  }

  function clear() {
    pick.current++;
    input.current!.value = "";
    input.current!.setCustomValidity("");
    setPreview(null);
    setNote("");
  }

  const shown = preview ?? (remove ? null : current);
  return (
    <div>
      <label htmlFor="flyer">Flyer <span className="hint">(optional; JPG, PNG or WebP picture)</span></label>
      {shown && <img src={shown} alt={preview ? "New flyer" : "Current flyer"} className="flyer-preview" />}
      <input ref={input} id="flyer" name="flyer" type="file" accept="image/jpeg,image/png,image/webp" onChange={chosen} aria-describedby="flyer_note" />
      <p id="flyer_note" className="hint" role="status">{note || (current ? "Choose a new picture to replace the current flyer." : "Families see it on the tournament page. Large photos are made smaller for you.")}</p>
      {preview && <button type="button" className="btn small ghost" onClick={clear}>Don&apos;t use this picture</button>}
      {current && !preview && (
        <label className="inline">
          <input type="checkbox" name="remove_flyer" checked={remove} onChange={(e) => setRemove(e.target.checked)} />
          <span>Remove the current flyer</span>
        </label>
      )}
    </div>
  );
}
