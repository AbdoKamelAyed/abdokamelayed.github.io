import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon.svg', 'og-cover.jpg'],
        manifest: {
          id: '/',
          name: 'ABDO — Personal Digital Hub',
          short_name: 'ABDO Hub',
          description: 'Personal website, developer portfolio, GitHub intelligence dashboard, project archive, editorial journal, and structured knowledge platform for Abdo Kamel.',
          theme_color: '#0f172a',
          background_color: '#0f172a',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          navigateFallback: 'index.html',
          navigateFallbackAllowlist: [
            /^\/(?:\?.*)?$/,
            /^\/index\.html(?:\?.*)?$/,
            /^\/id(?:\?.*)?$/,
          ],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,jpg}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/api\.github\.com\/.*/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'github-api-cache',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24, // 24 hours
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Emit static OpenGraph/Twitter crawler pages at dist/id/<shortId>/index.html
          // so social media bots see each article's real og:image (never generic og-cover.jpg)
          // while browsers immediately route into /#(id?<shortId>).
          const baseIndexPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(baseIndexPath)) return;
          const templateHtml = fs.readFileSync(baseIndexPath, 'utf8');

          const readJsonItems = <T,>(relPath: string): T[] => {
            const p = path.resolve(__dirname, relPath);
            if (!fs.existsSync(p)) return [];
            try {
              const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
              return Array.isArray(parsed?.items) ? parsed.items : Array.isArray(parsed) ? parsed : [];
            } catch {
              return [];
            }
          };

          let siteOrigin = 'https://abdokamelayed.github.io';
          try {
            const wsPath = path.resolve(__dirname, 'public/data/website/settings.json');
            if (fs.existsSync(wsPath)) {
              const ws = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
              if (typeof ws?.domain === 'string' && ws.domain.startsWith('http')) {
                siteOrigin = ws.domain.replace(/\/+$/, '');
              }
            }
          } catch {
            // Keep default origin
          }

          const escapeAttr = (val: string) =>
            String(val || '')
              .replace(/&/g, '&amp;')
              .replace(/"/g, '&quot;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');

          const toAbsoluteImage = (raw?: string): string => {
            const trimmed = (raw || '').trim();
            if (!trimmed || trimmed.startsWith('idb://') || /^data:/i.test(trimmed)) {
              return `${siteOrigin}/og-cover.jpg`;
            }
            if (/^https?:\/\//i.test(trimmed)) return trimmed;
            return `${siteOrigin}/${trimmed.replace(/^\/+/, '')}`;
          };

          const mediaAssets = readJsonItems<{ id?: string; mediaType?: string; url?: string }>('public/data/media/assets.json');

          const pickArticleImage = (art: { coverImage?: string; content?: { en?: string; ar?: string } | string }): string => {
            if (art.coverImage && !art.coverImage.startsWith('idb://') && !/^data:/i.test(art.coverImage)) {
              return toAbsoluteImage(art.coverImage);
            }
            const combined = typeof art.content === 'string' ? art.content : `${art.content?.en || ''}\n${art.content?.ar || ''}`;
            const embedMatch = combined.match(/\[\[embed:([a-zA-Z0-9_-]+)/);
            if (embedMatch?.[1]) {
              const asset = mediaAssets.find((m) => m.id === embedMatch[1] && m.mediaType === 'image');
              if (asset?.url) return toAbsoluteImage(asset.url);
            }
            const mdImg = combined.match(/!\[[^\]]*\]\(([^)\s]+)\)/);
            if (mdImg?.[1]) return toAbsoluteImage(mdImg[1]);
            const htmlImg = combined.match(/<img[^>]+src=["']([^"']+)["']/i);
            if (htmlImg?.[1]) return toAbsoluteImage(htmlImg[1]);
            return `${siteOrigin}/og-cover.jpg`;
          };

          const emitCrawlerPage = (spec: {
            shortId: string;
            slug?: string;
            title: string;
            description: string;
            imageUrl: string;
            ogType: 'article' | 'website';
          }) => {
            const canonicalUrl = `${siteOrigin}/#(id?${encodeURIComponent(spec.shortId)})`;
            const safeTitle = escapeAttr(spec.title);
            const safeDesc = escapeAttr(spec.description);
            const safeImg = escapeAttr(spec.imageUrl);
            const safeUrlAttr = escapeAttr(canonicalUrl);

            let html = templateHtml
              .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
              .replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${safeDesc}" />`)
              .replace(/<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="${spec.ogType}" />`)
              .replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${safeTitle}" />`)
              .replace(/<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${safeDesc}" />`)
              .replace(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${safeUrlAttr}" />`)
              .replace(/<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${safeImg}" />\n    <meta property="og:image:secure_url" content="${safeImg}" />`)
              .replace(/<meta\s+property="og:image:width"[^>]*>\s*/gi, '')
              .replace(/<meta\s+property="og:image:height"[^>]*>\s*/gi, '')
              .replace(/<meta\s+property="og:image:alt"[^>]*>/i, `<meta property="og:image:alt" content="${safeTitle}" />`)
              .replace(/<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
              .replace(/<meta\s+name="twitter:description"[^>]*>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
              .replace(/<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${safeImg}" />`)
              .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${safeUrlAttr}" />`);

            const redirectScript = `<script>if(typeof window!=="undefined"){window.location.replace("/#(id?${encodeURIComponent(spec.shortId)})"+window.location.search);}</script>\n  </head>`;
            html = html.replace(/<\/head>/i, redirectScript);

            const targets = [spec.shortId, spec.slug].filter((x): x is string => Boolean(x && x.trim()));
            for (const token of targets) {
              const outDir = path.resolve(distDir, 'id', token);
              fs.mkdirSync(outDir, {recursive: true});
              fs.writeFileSync(path.resolve(outDir, 'index.html'), html, 'utf8');
            }
          };

          const articles = readJsonItems<{
            id: string;
            shortId?: string;
            slug?: string;
            status?: string;
            title?: { en?: string; ar?: string } | string;
            subtitle?: { en?: string; ar?: string } | string;
            coverImage?: string;
            content?: { en?: string; ar?: string } | string;
            seo?: { description?: string };
          }>('public/data/journal/articles.json');

          for (const art of articles) {
            if (art.status && art.status !== 'published') continue;
            if (!art.shortId) continue;
            const titleStr = typeof art.title === 'string' ? art.title : art.title?.en || art.title?.ar || art.id;
            const descStr =
              art.seo?.description ||
              (typeof art.subtitle === 'string' ? art.subtitle : art.subtitle?.en || art.subtitle?.ar || titleStr);
            emitCrawlerPage({
              shortId: art.shortId,
              slug: art.slug,
              title: titleStr,
              description: descStr,
              imageUrl: pickArticleImage(art),
              ogType: 'article',
            });
          }

          const projects = readJsonItems<{
            id: string;
            shortId?: string;
            slug?: string;
            name?: { en?: string; ar?: string } | string;
            shortDescription?: { en?: string; ar?: string } | string;
            screenshots?: string[];
          }>('public/data/projects/projects.json');

          for (const proj of projects) {
            if (!proj.shortId) continue;
            const titleStr = typeof proj.name === 'string' ? proj.name : proj.name?.en || proj.name?.ar || proj.id;
            const descStr =
              typeof proj.shortDescription === 'string'
                ? proj.shortDescription
                : proj.shortDescription?.en || proj.shortDescription?.ar || titleStr;
            emitCrawlerPage({
              shortId: proj.shortId,
              slug: proj.slug,
              title: titleStr,
              description: descStr,
              imageUrl: toAbsoluteImage(proj.screenshots?.[0]),
              ogType: 'website',
            });
          }

          const issues = readJsonItems<{
            id: string;
            shortId?: string;
            slug?: string;
            status?: string;
            title?: { en?: string; ar?: string } | string;
            subtitle?: { en?: string; ar?: string } | string;
            coverImage?: string;
          }>('public/data/journal/issues.json');

          for (const issue of issues) {
            if (issue.status && issue.status !== 'published') continue;
            if (!issue.shortId) continue;
            const titleStr = typeof issue.title === 'string' ? issue.title : issue.title?.en || issue.title?.ar || issue.id;
            const descStr =
              typeof issue.subtitle === 'string' ? issue.subtitle : issue.subtitle?.en || issue.subtitle?.ar || titleStr;
            emitCrawlerPage({
              shortId: issue.shortId,
              slug: issue.slug,
              title: titleStr,
              description: descStr,
              imageUrl: toAbsoluteImage(issue.coverImage),
              ogType: 'article',
            });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
