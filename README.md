# Dictioner

A Chrome extension that translates and defines any highlighted word in simple, plain English. Works with any language.

## How It Works

1. **Highlight** any word or phrase on a webpage
2. A small **"Translate"** button appears near your selection
3. Click it — a tooltip shows the meaning in plain English
4. Click away, press Escape, or scroll to dismiss

## Setup

### Prerequisites

- Node.js 18+
- An API key from [OpenAI](https://platform.openai.com/api-keys) or [Google AI Studio](https://aistudio.google.com/apikey)

### Install & Build

```bash
npm install
npm run build
```

### Load in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder from this project

### Configure

1. Click the Dictioner icon in your Chrome toolbar
2. Enter your API key
3. Choose your preferred model (GPT-4o Mini or Gemini 2.0 Flash)
4. Start highlighting words on any page

## Development

```bash
npm run dev
```

This starts Vite with HMR. Load the extension from the generated `dist/` folder. Changes auto-reload.

## Architecture

- **Content Script** — Detects text selection, shows trigger button and tooltip (Shadow DOM isolated)
- **Service Worker** — Handles LLM API calls, caches results, streams responses
- **Popup** — Settings UI for API key, model selection, and cache management

## Tech Stack

- TypeScript
- Vite + @crxjs/vite-plugin
- Chrome Extension Manifest V3
- Shadow DOM for UI isolation
- OpenAI / Gemini streaming APIs
