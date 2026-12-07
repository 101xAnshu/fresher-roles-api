"use client";

import { AnimatePresence, motion, useReducedMotion, type Transition, type Variants } from "motion/react";
import type { ReactNode } from "react";

export const POP: Transition = { type: "spring", duration: 0.4, bounce: 0.45 };
export const SWAP: Transition = { type: "spring", duration: 0.35, bounce: 0.2 };
export const SPIN: Transition = { type: "spring", duration: 0.7, bounce: 0.2 };
export const INSTANT: Transition = { duration: 0 };

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 4, filter: "blur(4px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: SWAP },
};

export function SwapIcon({
  on,
  off,
  onIcon,
}: {
  on: boolean;
  off: ReactNode;
  onIcon: ReactNode;
}) {
  const reduced = useReducedMotion();
  return (
    <span className="grid">
      <AnimatePresence initial={false}>
        <motion.span
          key={on ? "on" : "off"}
          className="col-start-1 row-start-1 grid place-items-center"
          initial={{ scale: 0.5, opacity: 0, filter: "blur(3px)" }}
          animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
          exit={{ scale: 0.5, opacity: 0, filter: "blur(3px)" }}
          transition={reduced ? INSTANT : SWAP}
        >
          {on ? onIcon : off}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
