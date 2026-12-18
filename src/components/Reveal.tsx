"use client";

import { motion, useReducedMotion } from "motion/react";

/**
 * Fades and lifts its content in once, as it scrolls into view. Subtle on purpose (16 px,
 * half a second). People who turn on "reduce motion" in their system settings get no animation.
 * `lift` adds a small hover rise for cards.
 */
export function Reveal({
  children,
  delay = 0,
  lift = false,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  lift?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={lift ? { y: -4 } : undefined}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
