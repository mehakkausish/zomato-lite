#!/usr/bin/env node
/**
 * Static build for Zomato Lite.
 * Minifies app.js/styles.css with esbuild (build-time only — the browser gets
 * plain, dependency-free JS/CSS), copies static assets into dist/ and stamps a
 * content hash onto asset URLs for safe cache busting.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { transform } from 'esbuild';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'dist');
const ASSET_DIR = 'assets';
const TARGETS = [
  { file: 'app.js', loader: 'js', minify: true },
  { file: 'styles.css', loader: 'css', minify: true },
];

function copyRecursive(source, destination) {
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(destination, { recursive: true });
    for (const entry of fs.readdirSync(source)) {
      if (entry === '.DS_Store') continue;
      copyRecursive(path.join(source, entry), path.join(destination, entry));
    }
    return;
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
}

async function build() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const hash = crypto.createHash('sha256');
  const sizes = [];

  for (const target of TARGETS) {
    const source = fs.readFileSync(path.join(rootDir, target.file), 'utf8');
    const result = await transform(source, {
      loader: target.loader,
      minify: target.minify,
      target: 'es2020',
      legalComments: 'none',
    });
    const output = result.code;
    fs.writeFileSync(path.join(outDir, target.file), output, 'utf8');
    hash.update(output);
    sizes.push({ file: target.file, bytes: Buffer.byteLength(output), gzip: gzipSync(output, { level: 9 }).length });
  }

  const assetsSource = path.join(rootDir, ASSET_DIR);
  if (fs.existsSync(assetsSource)) {
    copyRecursive(assetsSource, path.join(outDir, ASSET_DIR));
  }

  const buildId = hash.digest('hex').slice(0, 10);
  const sourceHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const occurrences = sourceHtml.split('__BUILD_ID__').length - 1;
  if (occurrences < 1) {
    throw new Error('index.html is missing the __BUILD_ID__ cache-busting placeholder.');
  }
  const html = sourceHtml.replaceAll('__BUILD_ID__', buildId);
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');

  console.log(`Zomato Lite build complete → dist/ (build ${buildId})`);
  for (const item of sizes) {
    console.log(
      `  ${item.file} — ${(item.bytes / 1024).toFixed(1)} KB min · ${(item.gzip / 1024).toFixed(1)} KB gzip`
    );
  }
  const htmlBytes = Buffer.byteLength(html);
  console.log(
    `  index.html — ${(htmlBytes / 1024).toFixed(1)} KB · ${(gzipSync(html, { level: 9 }).length / 1024).toFixed(1)} KB gzip`
  );
  console.log(
    `  critical path gzip (JS + CSS + HTML) — ${(
      (sizes.reduce((sum, item) => sum + item.gzip, 0) + gzipSync(html, { level: 9 }).length) /
      1024
    ).toFixed(1)} KB`
  );
}

try {
  await build();
} catch (error) {
  console.error('Zomato Lite build failed:', error.message);
  process.exit(1);
}
