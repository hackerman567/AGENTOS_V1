import React, { useEffect, useState, useRef } from "react";

interface CountUpProps {
  end: number;
  duration?: number; // duration in ms
  prefix?: string;
  suffix?: string;
  className?: string;
}

export const CountUp: React.FC<CountUpProps> = ({
  end,
  duration = 1500,
  prefix = "",
  suffix = "",
  className = ""
}) => {
  const [count, setCount] = useState<number>(0);
  const elementRef = useRef<HTMLSpanElement>(null);
  const animRef = useRef<number | null>(null);
  const startedRef = useRef<boolean>(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          startCount();
        }
      },
      { threshold: 0.1 }
    );

    if (elementRef.current) {
      observer.observe(elementRef.current);
    }

    return () => {
      observer.disconnect();
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [end, duration]);

  const startCount = () => {
    const startTime = performance.now();

    const updateCount = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out quad formula for pleasant progress feeling
      const easeProgress = progress * (2 - progress);
      const currentValue = Math.floor(easeProgress * end);

      setCount(currentValue);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(updateCount);
      } else {
        setCount(end); // Settle exactly at end
      }
    };

    animRef.current = requestAnimationFrame(updateCount);
  };

  return (
    <span ref={elementRef} className={className}>
      {prefix}
      {count.toLocaleString()}
      {suffix}
    </span>
  );
};
