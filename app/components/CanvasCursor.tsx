'use client';

import { useEffect, useRef } from 'react';

export default function CanvasCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const pointerFine = window.matchMedia('(pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!canvas || !context || !pointerFine.matches || reducedMotion.matches) return;

    const pointCount = 30;
    const points = Array.from({ length: pointCount }, () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 }));
    let pointerX = points[0].x;
    let pointerY = points[0].y;
    let frame = 0;
    let visible = false;
    let initialized = false;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const draw = () => {
      frame = 0;
      context.clearRect(0, 0, width, height);

      if (!visible || !initialized) return;
      points[0].x += (pointerX - points[0].x) * 0.48;
      points[0].y += (pointerY - points[0].y) * 0.48;
      for (let index = 1; index < points.length; index += 1) {
        const previous = points[index - 1];
        const point = points[index];
        point.x += (previous.x - point.x) * 0.34;
        point.y += (previous.y - point.y) * 0.34;
      }

      const tail = points[points.length - 1];
      const gradient = context.createLinearGradient(points[0].x, points[0].y, tail.x, tail.y);
      gradient.addColorStop(0, 'rgba(0, 210, 255, 0.7)');
      gradient.addColorStop(0.38, 'rgba(0, 136, 255, 0.36)');
      gradient.addColorStop(1, 'rgba(0, 136, 255, 0)');
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length - 1; index += 1) {
        const current = points[index];
        const next = points[index + 1];
        context.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2);
      }
      context.lineTo(tail.x, tail.y);
      context.strokeStyle = gradient;
      context.lineWidth = 2;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.shadowColor = 'rgba(0, 180, 255, 0.65)';
      context.shadowBlur = 10;
      context.stroke();
      context.shadowBlur = 0;

      const unsettled = points.some((point) => Math.hypot(point.x - pointerX, point.y - pointerY) > 0.45);
      if (unsettled) frame = window.requestAnimationFrame(draw);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!initialized) {
        points.forEach((point) => { point.x = pointerX; point.y = pointerY; });
        initialized = true;
      }
      visible = true;
      if (!frame) frame = window.requestAnimationFrame(draw);
    };
    const onPointerLeave = () => {
      visible = false;
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} className="canvas-cursor" aria-hidden="true" />;
}
