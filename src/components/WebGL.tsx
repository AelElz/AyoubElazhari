"use client";

import dynamic from "next/dynamic";

const LOADER_NAME = "Ayoub Elazhari";

const Experience = dynamic(() => import("@/three/Experience"), { ssr: false });

export function WebGL() {
  return (
    <div className="webgl" aria-hidden>
      {/* Opening loader: the big metal name, under the canvas so the star sits in front.
          The canvas's black is see-through while the loader plays (Background.tsx). */}
      <div className="loader-word">
        {LOADER_NAME.split(" ").map((word, w) => (
          <span key={word} className="word-group">
            {/* the gap between the words is where the star sits */}
            {w > 0 && <span className="gap" />}
            <span className="word">
              {word.split("").map((ch, i) => <span key={i} className="ch">{ch}</span>)}
            </span>
          </span>
        ))}
      </div>
      <Experience />
    </div>
  );
}
