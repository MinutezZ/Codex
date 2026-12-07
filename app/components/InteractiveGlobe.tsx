'use client';

import { useEffect, useRef } from 'react';

const SIZE = 460;
const CENTER = SIZE / 2;
const SENSITIVITY = 0.12;

function lerp(from: number, to: number, factor: number) {
  return from + (to - from) * factor;
}

export default function InteractiveGlobe() {
  const globeRef = useRef<SVGGElement>(null);
  const latitudeRef = useRef<SVGGElement>(null);
  const longitudeRef = useRef<SVGGElement>(null);
  const faceRef = useRef<SVGGElement>(null);
  const browsRef = useRef<SVGGElement>(null);
  const eyesRef = useRef<SVGGElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let frame = 0;
    let blinkStart = 0;
    let nextBlink = performance.now() + 3800;
    const setTarget = (clientX: number, clientY: number) => {
      target.current = {
        x: Math.max(-1, Math.min(1, (clientX / window.innerWidth) * 2 - 1)),
        y: Math.max(-1, Math.min(1, (clientY / window.innerHeight) * 2 - 1)),
      };
    };
    const onMouseMove = (event: MouseEvent) => setTarget(event.clientX, event.clientY);
    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch) setTarget(touch.clientX, touch.clientY);
    };
    const onMouseLeave = () => { target.current = { x: 0, y: 0 }; };

    const animate = (now: number) => {
      current.current.x = lerp(current.current.x, target.current.x, SENSITIVITY);
      current.current.y = lerp(current.current.y, target.current.y, SENSITIVITY);
      const { x, y } = current.current;
      const tilt = x * 6;
      const meridianScale = 1 + x * 0.08;
      const latScale = 1 + y * 0.055;
      globeRef.current?.setAttribute('transform', `rotate(${tilt * 0.35} ${CENTER} ${CENTER})`);
      longitudeRef.current?.setAttribute('transform', `translate(${CENTER + x * 5} ${CENTER + y * 3}) rotate(${tilt} 0 0) scale(${meridianScale} 1) translate(${-CENTER} ${-CENTER})`);
      latitudeRef.current?.setAttribute('transform', `translate(${CENTER + x * 2} ${CENTER + y * 5}) scale(1 ${latScale}) translate(${-CENTER} ${-CENTER})`);
      faceRef.current?.setAttribute('transform', `translate(${x * 28} ${y * 22}) rotate(${tilt} ${CENTER} ${CENTER})`);
      if (now >= nextBlink && blinkStart === 0) blinkStart = now;
      let blinkScale = 1;
      if (blinkStart > 0) {
        const elapsed = now - blinkStart;
        blinkScale = elapsed < 70 ? 1 - (0.9 * elapsed / 70) : 0.1 + (0.9 * Math.min(1, (elapsed - 70) / 70));
        if (elapsed >= 140) {
          blinkStart = 0;
          nextBlink = now + 3500 + Math.random() * 1500;
          blinkScale = 1;
        }
      }
      const eyeTransform = `translate(${x * 14} ${y * 10}) translate(${CENTER} 205) scale(1 ${blinkScale}) translate(${-CENTER} -205)`;
      browsRef.current?.setAttribute('transform', `translate(${x * 14} ${y * 10})`);
      eyesRef.current?.setAttribute('transform', eyeTransform);
      frame = window.requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('mouseleave', onMouseLeave);
    frame = window.requestAnimationFrame(animate);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('mouseleave', onMouseLeave);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div className="interactive-globe relative flex h-[320px] w-[320px] items-center justify-center sm:h-[400px] sm:w-[400px] lg:h-[460px] lg:w-[460px]" aria-label="Interactive wireframe globe whose face follows your cursor" role="img">
    <svg viewBox="0 0 460 460" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="globeAura"><stop offset="0" stopColor="#00D2FF" stopOpacity=".14"/><stop offset=".62" stopColor="#0088FF" stopOpacity=".055"/><stop offset="1" stopColor="#00D2FF" stopOpacity="0"/></radialGradient>
        <linearGradient id="faceNeon" x1="120" y1="170" x2="340" y2="310" gradientUnits="userSpaceOnUse"><stop stopColor="#00D2FF"/><stop offset="1" stopColor="#0088FF"/></linearGradient>
        <clipPath id="globeClip"><circle cx="230" cy="230" r="166"/></clipPath>
        <filter id="softFaceGlow" x="100" y="130" width="260" height="220" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="230" cy="230" r="222" fill="url(#globeAura)"/>
      <g ref={globeRef}>
        <circle className="globe-wire" cx="230" cy="230" r="166" fill="none" strokeWidth="1.25"/>
        <g className="globe-wire" clipPath="url(#globeClip)" fill="none" strokeWidth="1.25">
          <g ref={longitudeRef}>
            <ellipse cx="230" cy="230" rx="42" ry="164"/><ellipse cx="230" cy="230" rx="88" ry="164"/><ellipse cx="230" cy="230" rx="132" ry="164"/><ellipse cx="230" cy="230" rx="164" ry="164"/>
          </g>
          <g ref={latitudeRef}>
            <ellipse cx="230" cy="230" rx="164" ry="42"/><ellipse cx="230" cy="230" rx="164" ry="86"/><ellipse cx="230" cy="230" rx="164" ry="126"/><path d="M64 230H396"/>
          </g>
        </g>
      </g>
      <g ref={faceRef} filter="url(#softFaceGlow)" fill="none" stroke="url(#faceNeon)" strokeLinecap="round" strokeLinejoin="round">
        <g ref={browsRef} strokeWidth="8"><path d="M151 173Q177 151 202 169"/><path d="M258 169Q283 151 309 173"/></g>
        <g ref={eyesRef} fill="url(#faceNeon)" stroke="none"><rect x="166" y="182" width="25" height="54" rx="12.5"/><rect x="269" y="182" width="25" height="54" rx="12.5"/></g>
        <path strokeWidth="11" d="M151 269Q230 343 309 269"/>
        <path strokeWidth="7" d="M144 263Q149 270 156 272M304 272Q311 270 316 263"/>
      </g>
    </svg>
  </div>;
}
