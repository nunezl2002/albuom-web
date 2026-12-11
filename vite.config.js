import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import { viteStaticCopy } from 'vite-plugin-static-copy';
import path from "path";
export default defineConfig({
    plugins: [
        vue(),
        tailwindcss(),
        viteStaticCopy({
            targets: [
                {
                    src: 'htaccess.dist',
                    dest: '.',
                    rename: '.htaccess'
                }
            ]
        })
    ],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
            "vue": "vue/dist/vue.esm-bundler.js",
        },
    },
});
