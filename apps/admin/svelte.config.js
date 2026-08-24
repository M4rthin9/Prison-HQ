import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

export default {
  preprocess: vitePreprocess(),
  compilerOptions: {
    // Runes only. Legacy reactive statements and `export let` are a review block.
    runes: true
  }
};
