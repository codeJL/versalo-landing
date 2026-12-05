import { defineConfig } from 'astro/config';

// Production URL – used for canonical and Open Graph absolute URLs.
export default defineConfig({
  site: process.env.SITE_URL || 'https://versalo-landing-gamma.vercel.app',
  build: {
    // Inline all CSS into the HTML: no render-blocking stylesheet request.
    inlineStylesheets: 'always',
  },
});
