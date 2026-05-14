# cursor-playwright-webpage-mcp

An MCP (Model Context Protocol) server that gives Cursor the ability to fetch the full visible text content of any webpage using a real Playwright/Chromium browser.

Unlike a simple HTTP fetch, this tool renders the page fully — executing JavaScript, resolving dynamic content, and waiting for the network to settle — before extracting text. This makes it suitable for SPAs, documentation sites, and any page that loads content client-side.

---

## Tool

### `fetch_webpage`

Navigates to a URL with a headless Chromium browser and returns the plain text of the rendered page body.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `url` | `string` | Yes | Fully-qualified URL (e.g. `https://example.com`) |
| `timeout_ms` | `number` | No | Max time (ms) to wait for the page to load. Defaults to `30000` (30s). |

**Returns**: The visible plain text of the page (`body.innerText`), stripped of all HTML tags.

---

## Setup

### 1. Install dependencies

```bash
bun install
```

### 2. Install Playwright browsers

```bash
bunx playwright install chromium
```

### 3. Build

```bash
bun run build
```

This compiles TypeScript to `dist/index.js`.

---

## Registering with Cursor

Add the following to `~/.cursor/mcp.json` (create the file if it doesn't exist):

```json
{
  "mcpServers": {
    "playwright-fetch": {
      "command": "node",
      "args": ["/Users/<you>/code/projects/cursor-playwright-webpage-mcp/dist/index.js"]
    }
  }
}
```

Replace `/Users/<you>/` with your actual home directory path, then restart Cursor.

---

## Development

To run the server directly without building:

```bash
bun run dev
```

---

## How it works

1. The MCP server starts and listens on `stdio` (standard input/output), which is how Cursor communicates with it.
2. When Cursor calls `fetch_webpage`, the server launches a headless Chromium instance.
3. It navigates to the requested URL and waits for `networkidle` (no network activity for 500ms).
4. It extracts `document.body.innerText` — the rendered visible text — and returns it to Cursor.
5. The browser is always closed after each call, even if an error occurs.
