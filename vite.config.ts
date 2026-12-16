import { defineConfig } from 'vite';

// base './' = relative asset URLs, so the build works on GitHub Pages
// under any repository name (https://<user>.github.io/<repo>/).
export default defineConfig({
  base: './',
});
