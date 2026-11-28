/// <reference types="vitest/config" />
// Vitest con la misma config de Vite que usa Astro (alias @/, import.meta.env…).
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['src/**/*.test.ts'],
  },
});
