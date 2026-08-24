import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
export default {
  preprocess: vitePreprocess(),
  compilerOptions: {
    // Runes only.
    runes: true
  },
  kit: {
    adapter: adapter()
    // The LIFF app runs inside the LINE in-app browser. CSRF trusted origins
    // are set in Phase 5, once the LIFF domain is known.
  }
};
