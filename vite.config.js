import {build,defineConfig} from 'vite'

// Keep the portable game self-contained. Only the optional gallery loads the exporter.
export default defineConfig({
  build:{rollupOptions:{input:{main:'index.html',city:'city.html'}}},
  plugins:[{
    name:'velora-gallery',apply:'build',
    async closeBundle(){
      await build({configFile:false,base:'./',publicDir:false,
        build:{emptyOutDir:false,rollupOptions:{input:'gallery.html'}}})
    }
  }]
})
