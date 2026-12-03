import { useEffect, useRef, useState } from "react";
import { Eraser, Check, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
export function Signature({ onSave }: { onSave: (image: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pad = useRef<import("signature_pad").default | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let disposed = false;
    let observer: ResizeObserver | undefined;
    void import("signature_pad").then(({ default: SignaturePad }) => {
      const element = canvas.current;
      if (disposed || !element) return;
      const resize = () => {
        const strokes = pad.current?.toData() ?? [];
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        element.width = element.offsetWidth * ratio;
        element.height = element.offsetHeight * ratio;
        element.getContext("2d")?.scale(ratio, ratio);
        pad.current?.clear();
        if (strokes.length) pad.current?.fromData(strokes);
      };
      resize();
      const ink = getComputedStyle(element).getPropertyValue("--signature-ink").trim();
      pad.current = new SignaturePad(element, {
        penColor: ink || "black",
        minWidth: 1.2,
        maxWidth: 2.5,
      });
      observer = new ResizeObserver(resize);
      observer.observe(element);
      setReady(true);
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      pad.current?.off();
      pad.current = null;
    };
  }, []);
  return (
    <div className="signature-section">
      <div className="signature-heading">
        <PenLine size={18} />
        <span>Customer signature</span>
      </div>
      <canvas ref={canvas} aria-label="Draw customer signature" className="signature-canvas" />
      {confirm && (
        <div className="confirmation">
          <strong>Confirm this is your signature?</strong>
          <p>The signature will be attached to this duty slip.</p>
          <Button
            onClick={() => {
              if (!pad.current || pad.current.isEmpty()) {
                toast.error("Please draw a signature first.");
                setConfirm(false);
                return;
              }
              onSave(pad.current.toDataURL("image/png"));
              setConfirm(false);
            }}
          >
            <Check />
            Confirm signature
          </Button>
          <Button variant="ghost" onClick={() => setConfirm(false)}>
            Go back
          </Button>
        </div>
      )}
      <div className="form-actions">
        <Button
          variant="outline"
          disabled={!ready}
          onClick={() => {
            pad.current?.clear();
            setConfirm(false);
          }}
        >
          <Eraser />
          Clear signature
        </Button>
        <Button
          disabled={!ready}
          onClick={() => {
            if (!pad.current || pad.current.isEmpty()) {
              toast.error("Please draw a signature first.");
              return;
            }
            setConfirm(true);
          }}
        >
          <Check />
          Save signature
        </Button>
      </div>
    </div>
  );
}
