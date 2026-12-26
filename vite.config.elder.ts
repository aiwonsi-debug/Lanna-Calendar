import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Build เฉพาะสาขา elder-ui: base แบบสัมพัทธ์ (./) เพื่อเปิดจาก CDN ของสาขาได้
// entry คือ elder.html (ตอนประกอบคอมมิตจะเปลี่ยนชื่อเป็น docs/index.html)
// assets ใช้ชื่อขึ้นต้น elder- แยกจากสาขาอื่น
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist-elder',
    emptyOutDir: true,
    rollupOptions: {
      input: resolve(__dirname, 'elder.html'),
      output: {
        entryFileNames: 'assets/elder-[hash].js',
        chunkFileNames: 'assets/elder-[hash].js',
        assetFileNames: 'assets/elder-[hash][extname]',
      },
    },
  },
})
