#!/usr/bin/env node
/**
 * iOS-style device simulator + same-origin app proxy.
 *
 * Serves an iPhone-framed, fully interactive view of BOTH apps:
 *   • the Spargs web app (Next.js on :3000)
 *   • the Spargs native app (Expo/react-native-web on :8081)
 *
 * Architecture note (the important bit): the phone iframe loads the app
 * THROUGH THIS SERVER (same origin) instead of pointing at another
 * preview host. Everything the app requests resolves same-origin, so
 * X-Frame-Options, frame-ancestors CSP, cross-origin dev-asset blocks and
 * mixed-content rules can never blank the screen again.
 *
 *   /            simulator UI            (deep-link with ?p=/products)
 *   /__home      → web app home (\"\")
 *   /w/…         → proxied to web app    (strip prefix)
 *   /n/…         → proxied to native app (strip prefix)
 *   everything else → routed by Referer, default: web app (so absolute
 *                      asset paths like /_next/* and /api/* just work)
 *   websocket upgrades are forwarded the same way (dev HMR keeps working).
 *
 *   PORT=5173 node scripts/device-preview.mjs
 */
import { createServer, request as httpRequest } from 'node:http'

const PORT = Number(process.env.PORT || 5173)
const WEB_TARGET = { host: '127.0.0.1', port: Number(process.env.WEB_PORT || 3000) }
const NATIVE_TARGET = { host: '127.0.0.1', port: Number(process.env.NATIVE_PORT || 8081) }

const DEVICES = [
  { id: 'se', label: 'SE', name: 'iPhone SE', w: 375, h: 667, notch: false },
  { id: 'pro', label: '14 Pro', name: 'iPhone 14 Pro', w: 393, h: 852, notch: true },
  { id: 'max', label: '15 Pro Max', name: 'iPhone 15 Pro Max', w: 430, h: 932, notch: true },
]

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Spargs · iOS device simulator</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; margin: 0; }
  body {
    min-height: 100vh; display: flex; flex-direction: column; align-items: center;
    background: radial-gradient(1200px 600px at 50% -10%, rgba(249,115,22,.12), transparent 60%), #09090b;
    color: #fafafa; font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
    padding: 18px 12px 28px;
`
