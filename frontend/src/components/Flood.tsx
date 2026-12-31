import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "./lens/dots";

const CENTRE = "50% 50%";

// The colour of the page, behind it. A new one spreads from the click, or from the centre for the keyboard.
export function Flood({ color }: { color: string }) {
  const layer = useRef<HTMLDivElement>(null);
  const [first] = useState(color); // later colours are painted by the effect
  const painted = useRef(color);
  const origin = useRef(CENTRE);

  useEffect(() => {
    const remember = (e: MouseEvent) => { origin.current = e.detail ? `${e.clientX}px ${e.clientY}px` : CENTRE; }; // detail 0: keyboard
    document.addEventListener("click", remember, true);
    return () => document.removeEventListener("click", remember, true);
  }, []);

  useLayoutEffect(() => {
    if (painted.current === color) return;
    painted.current = color;
    const back = layer.current!;
    const top = document.createElement("div");
    top.style.background = color;
    back.append(top);
    const done = () => {
      back.style.background = color;
      while (back.firstChild && back.firstChild !== top) back.firstChild.remove(); // the colours under this one
      top.remove();
    };
    const from = `at ${origin.current}`;
    const spreading = !reducedMotion() && top.animate?.(
      [{ clipPath: `circle(0 ${from})` }, { clipPath: `circle(150vmax ${from})` }],
      { duration: 850, easing: "cubic-bezier(.3, .8, .2, 1)" },
    );
    if (spreading) spreading.onfinish = done;
    else done();
  }, [color]);

  return <div ref={layer} className="flood" style={{ background: first }} aria-hidden="true" />;
}
