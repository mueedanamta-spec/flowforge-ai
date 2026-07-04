# FlowForge AI — Free Visual AI Flow Builder

A 100% free, browser-based AI flow builder (Flowise/Langflow alternative). Drag-and-drop nodes to build AI workflows. All AI inference runs locally in the browser via WebLLM + WebGPU — **no API keys, no paid services, no server-side LLM calls**.

## Quick Start (Local Dev)

```bash
# 1. Install dependencies
bun install        # or: npm install / pnpm install

# 2. Run dev server
bun run dev        # or: npm run dev

# 3. Open browser
# http://localhost:3000
```

> **Browser requirement**: Chrome 113+ or Edge 113+ on desktop (needs WebGPU). Will not work on Firefox/Safari yet.

## Production Build

```bash
bun run build
bun run start
```

## Tech Stack (All Free & Open Source)

| Layer | Technology |
|-------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Visual Canvas | @xyflow/react (React Flow) |
| LLM Engine | @mlc-ai/web-llm (browser-based, WebGPU) |
| State | React hooks + localStorage |

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout (dark theme)
│   ├── page.tsx            # Main FlowForge app (orchestrator)
│   └── globals.css         # Tailwind + React Flow dark theme
├── components/
│   ├── flow/
│   │   ├── FlowCanvas.tsx       # React Flow canvas wrapper
│   │   ├── Nodes.tsx            # 5 custom node types
│   │   ├── NodeSidebar.tsx      # Left sidebar (node catalog)
│   │   ├── Toolbar.tsx          # Top toolbar (run/save/export)
│   │   ├── NodeConfigPanel.tsx  # Right config editor
│   │   └── ConsolePanel.tsx     # Bottom execution logs
│   └── ui/                      # shadcn/ui components
└── lib/
    ├── flow-types.ts       # Type definitions + FREE_MODELS catalog
    ├── flow-engine.ts      # Topological sort execution engine
    ├── webllm-client.ts    # WebLLM singleton manager (lazy-loaded)
    ├── node-factory.ts     # Node data factory + catalog
    └── starter-flow.ts     # Default demo flow
```

## Node Types

| Node | Purpose |
|------|---------|
| **Input** | Starting text input (the user's question) |
| **Prompt Template** | Templated text with `{{variable}}` placeholders |
| **LLM** | Free browser-based AI model (Llama, Qwen, Phi, Gemma) |
| **Condition** | Branch flow on substring match (TRUE / FALSE) |
| **Output** | Final result display |

## Free Models Included

- Llama 3.2 1B / 3B (Meta)
- Qwen 2.5 0.5B (Alibaba)
- Phi 3.5 Mini (Microsoft)
- Gemma 2 2B (Google)

All models run locally in the browser via WebGPU. First run downloads 400MB–2GB (cached afterwards).

## Cloud Hosting Guide

This is a **static-friendly Next.js app** — most of it runs client-side (WebLLM requires the browser anyway). You have multiple free hosting options:

### Option 1: Vercel (Recommended, Free)

Vercel is the company behind Next.js — best integration, zero config.

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "FlowForge AI initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/flowforge-ai.git
   git push -u origin main
   ```

2. **Deploy on Vercel**
   - Go to https://vercel.com (sign in with GitHub)
   - Click **"New Project"** → Import your `flowforge-ai` repo
   - Framework preset: **Next.js** (auto-detected)
   - Build command: `next build` (auto)
   - Output: leave default
   - Click **"Deploy"** — done in ~2 minutes
   - Your app goes live at `https://flowforge-ai.vercel.app`

3. **Custom domain** (optional): Settings → Domains → Add your domain

> **Free tier**: 100GB bandwidth/month, unlimited static deployments. Perfect for this app.

### Option 2: Netlify (Free)

1. Push to GitHub (same as above)
2. Go to https://app.netlify.com → "Add new site" → "Import from Git"
3. Build settings:
   - Build command: `npm run build` (or `bun run build`)
   - Publish directory: `.next` (Netlify auto-detects Next.js)
4. Install `@netlify/plugin-nextjs` (auto-suggested)
5. Deploy

### Option 3: Cloudflare Pages (Free)

1. Push to GitHub
2. Go to https://dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git
3. Build settings:
   - Framework preset: **Next.js**
   - Build command: `npx @cloudflare/next-on-pages`
   - Output directory: `.vercel/output/static`
4. Add `@cloudflare/next-on-pages` as dev dependency:
   ```bash
   bun add -D @cloudflare/next-on-pages
   ```

> **Note**: Cloudflare Pages has some Next.js feature limitations — test thoroughly.

### Option 4: Self-Host on a VPS (Free or Paid)

#### Free VPS options:
- Oracle Cloud Always Free (4 ARM cores, 24GB RAM) — best free option
- Google Cloud free tier (e2-micro, 1GB RAM — too small for build)
- AWS EC2 t2.micro (1 year free)

#### Steps (Oracle Cloud / any Ubuntu VPS):

```bash
# 1. SSH into your VPS
ssh ubuntu@your-vps-ip

# 2. Install Node 20+ and Bun
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
curl -fsSL https://bun.sh/install | bash

# 3. Install Caddy (free, automatic HTTPS)
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy

# 4. Clone your repo and install
git clone https://github.com/YOUR_USERNAME/flowforge-ai.git
cd flowforge-ai
bun install

# 5. Build for production
bun run build

# 6. Start with PM2 (process manager)
sudo npm install -g pm2
pm2 start "bun run start" --name flowforge
pm2 save
pm2 startup  # follow instructions

# 7. Configure Caddy (auto HTTPS)
sudo nano /etc/caddy/Caddyfile
# Add:
#   yourdomain.com {
#     reverse_proxy localhost:3000
#   }
sudo systemctl reload caddy
```

Visit `https://yourdomain.com` — done!

## Important Notes for Hosting

1. **WebLLM is client-side only** — your server costs stay near zero. The LLM model downloads happen in the user's browser, not your server.
2. **WebGPU requirement** — users on Firefox/Safari will see "No WebGPU" badge. Mention Chrome/Edge in your landing page.
3. **First-load is heavy** — WebLLM lib is ~5MB. Vercel/Netlify CDN handles this fine.
4. **No env vars needed** — no API keys, no database. The app is fully self-contained.

## License

MIT — use it, modify it, sell it. Just don't blame me if it breaks. 😄

## Credits

- [WebLLM](https://github.com/mlc-ai/web-llm) by MLC AI
- [React Flow](https://reactflow.dev/) by xyflow
- [shadcn/ui](https://ui.shadcn.com/) by shadcn
- [Next.js](https://nextjs.org/) by Vercel
