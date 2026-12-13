import { useEffect, useRef, useState } from "react";

const Stage = () => {
  const canvas = useRef(null);
  const scene = useRef(null);
  const [status, setStatus] = useState("loading");
  const [on, setOn] = useState(true);
  const [eaten, setEaten] = useState(0);

  useEffect(() => {
    let cancelled = false;
    import("../scene/mascot")
      .then(({ default: createScene }) => {
        if (cancelled) return;
        scene.current = createScene(canvas.current, {
          onEat: () => setEaten((n) => n + 1),
          reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("failed"));
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    scene.current?.setOn(on);
  }, [on, status]);

  if (status === "failed") {
    return (
      <div className="stage fallback">
        <img src="/icon.svg" alt="A round green mascot, smiling" />
      </div>
    );
  }

  return (
    <div className={on ? "stage" : "stage off"}>
      <canvas ref={canvas} role="img" aria-label="A round green mascot eating pop-up ads" />
      {status === "ready" && (
        <div className="controls">
          <p aria-live="off">{on ? (eaten ? `${eaten} eaten` : "Tap to toss him an ad") : "Napping. Ads drift past."}</p>
          <div>
            <button type="button" onClick={() => scene.current?.throwAd()}>Feed him</button>
            <button type="button" role="switch" aria-checked={on} onClick={() => setOn(!on)}>
              <span className="knob" />
              {on ? "On" : "Off"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stage;
