"use client";

import { motion } from "framer-motion";

export function SectionDivider() {
  return (
    <div className="relative h-px w-full overflow-hidden">
      <motion.div
        className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-black/20 to-transparent"
        initial={{ x: "-100%" }}
        animate={{ x: "220%" }}
        transition={{ repeat: Infinity, duration: 5.5, ease: "linear" }}
      />
    </div>
  );
}
