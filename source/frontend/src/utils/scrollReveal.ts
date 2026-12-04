export const scrollReveal = {
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  viewport: { once: true },
  transition: { duration: 1.5, ease: 'easeOut' },
} as const;
