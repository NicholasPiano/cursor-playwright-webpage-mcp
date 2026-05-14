import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { chromium } from 'playwright';
import { z } from 'zod';

const server = new McpServer({
  name: 'cursor-playwright-webpage-mcp',
  version: '1.0.0',
});

/**
 * Launches a headless Chromium browser, navigates to the given URL,
 * waits for the network to settle, and returns the visible plain text
 * of the page body — with no HTML tags.
 */
server.tool(
  'fetch_webpage',
  'Fetches the full visible plain-text content of a webpage by navigating to it with a real browser (Playwright/Chromium). Use this when you need the actual rendered text of a URL, including content loaded by JavaScript.',
  {
    url: z.string().url().describe('The fully-qualified URL to fetch (e.g. https://example.com)'),
    timeout_ms: z
      .number()
      .int()
      .positive()
      .optional()
      .default(30000)
      .describe('Maximum time in milliseconds to wait for the page to load. Defaults to 30000 (30s).'),
  },
  async ({ url, timeout_ms }) => {
    const browser = await chromium.launch({ headless: true });

    try {
      const context = await browser.newContext({
        userAgent:
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      });

      const page = await context.newPage();

      await page.goto(url, {
        waitUntil: 'networkidle',
        timeout: timeout_ms,
      });

      // Extract only the visible text — innerText strips hidden elements and collapses whitespace
      const text = await page.evaluate(() => {
        const body = document.body;
        if (!body) {
          return '';
        }
        return body.innerText;
      });

      const trimmed = text.trim();

      if (!trimmed) {
        return {
          content: [
            {
              type: 'text',
              text: `The page at ${url} loaded successfully but contained no visible text.`,
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: trimmed,
          },
        ],
      };
    } finally {
      // Always close the browser, even if an error was thrown
      await browser.close();
    }
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Fatal error starting MCP server: ${message}\n`);
  process.exit(1);
});
