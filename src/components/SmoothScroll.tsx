import { useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import Lenis from '../lib/lenis.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll({
  children,
  routeKey,
}: {
  children: ReactNode;
  routeKey: string;
}) {
  useLayoutEffect(() => {
    // A pinned home page can leave Lenis holding a scroll target that is much
    // taller than the next route. Reset it before the new route is painted.
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      // Keep a swipe close to one hero chapter on phones so designs are not skipped.
      touchMultiplier: isMobile ? 1.05 : 2,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateLenis);

    gsap.ticker.lagSmoothing(500, 33);

    lenis.resize();
    lenis.scrollTo(0, { immediate: true, force: true });

    const refreshFrame = requestAnimationFrame(() => {
      lenis.resize();
      lenis.scrollTo(0, { immediate: true, force: true });
      ScrollTrigger.refresh(true);
    });

    return () => {
      cancelAnimationFrame(refreshFrame);
      gsap.ticker.remove(updateLenis);
      lenis.destroy();
      ScrollTrigger.update();
    };
  }, [routeKey]);

  return <>{children}</>;
}
