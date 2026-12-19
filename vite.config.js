import {defineConfig} from 'vite'

// Two entry pages: the mountain road and the Porto Sera free roam.
export default defineConfig({
  build:{rollupOptions:{input:{main:'index.html',city:'city.html'}}}
})
