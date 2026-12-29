import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface ArdEntry {
  identifier: string;
  displayName: string;
  type: string;
  url: string;
  description?: string;
  representativeQueries?: string[];
}

interface ArdManifest {
  specVersion: string;
  host?: {
    displayName?: string;
    identifier?: string;
    documentationUrl?: string;
  };
  entries: ArdEntry[];
}

describe('well-known discovery and security files', () => {
  const manifestPaths = [
    'public/.well-known/ard.json',
    'public/.well-known/ai-catalog.json',
  ];

  for (const relPath of manifestPaths) {
    it(`${relPath} conforms to ARD 1.0 manifest structure`, () => {
      const raw = readFileSync(resolve(process.cwd(), relPath), 'utf8');
      const manifest = JSON.parse(raw) as ArdManifest;

      expect(manifest.specVersion).toBe('1.0');
      expect(manifest.host?.displayName).toBeTruthy();
      expect(manifest.host?.identifier).toBe('did:web:matrimonio-dce46.web.app');
      expect(Array.isArray(manifest.entries)).toBe(true);
      expect(manifest.entries.length).toBeGreaterThan(0);

      const seenIds = new Set<string>();
      for (const entry of manifest.entries) {
        expect(entry.identifier).toMatch(
          /^urn:air:matrimonio-dce46\.web\.app:[a-z0-9-]+:[a-z0-9-]+$/
        );
        expect(seenIds.has(entry.identifier)).toBe(false);
        seenIds.add(entry.identifier);

        expect(entry.displayName.length).toBeGreaterThan(0);
        expect(entry.type).toMatch(/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/i);
        expect(entry.url.startsWith('https://')).toBe(true);
        expect(Array.isArray(entry.representativeQueries)).toBe(true);
      }
    });
  }

  it('public/llms.txt starts with a Markdown H1 header', () => {
    const content = readFileSync(resolve(process.cwd(), 'public/llms.txt'), 'utf8');
    expect(content.trimStart().startsWith('# ')).toBe(true);
  });

  it('public/.well-known/security.txt includes Contact and Expires', () => {
    const content = readFileSync(
      resolve(process.cwd(), 'public/.well-known/security.txt'),
      'utf8'
    );
    expect(content).toMatch(/^Contact:\s+\S+/m);
    expect(content).toMatch(/^Expires:\s+\S+/m);
  });

  it('firebase.json includes .well-known in hosting deploy and sets CSP', () => {
    const config = JSON.parse(
      readFileSync(resolve(process.cwd(), 'firebase.json'), 'utf8')
    ) as {
      hosting: {
        ignore: string[];
        headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
      };
    };

    expect(config.hosting.ignore).toContain('!**/.well-known');
    expect(config.hosting.ignore).toContain('!**/.well-known/**');

    const globalHeaders = config.hosting.headers.find((h) => h.source === '**')?.headers ?? [];
    const csp = globalHeaders.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src-attr 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
