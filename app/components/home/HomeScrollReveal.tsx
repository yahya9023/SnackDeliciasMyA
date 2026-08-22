"use client";

import { useEffect, useRef, useState } from "react";

type HomeScrollRevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
};

export function HomeScrollReveal({ children, className = "", delay = 0 }: HomeScrollRevealProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setIsVisible(true);
      observer.disconnect();
    }, { threshold: 0.15 });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`home-reveal ${isVisible ? "home-reveal--visible" : ""} ${className}`}
      ref={elementRef}
      style={{ "--home-reveal-delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
