// Gera ficheiros estáticos servidos por Cloudflare Pages (public/) a partir de
// templates commitados. Corre no prebuild antes de `astro build/dev/preview`.
//
// Duas responsabilidades:
//
// 1. Ficheiros de texto com tokens de marca — `_headers`, `_redirects`,
//    `robots.txt`. Lidos de `public-templates/`, tokens substituídos por
//    variáveis de ambiente, escritos em `public/`.
//
// 2. Assets binários/SVG de marca — favicon, apple-touch-icon, OG image.
//    Se existir em `public/brand/` (git-ignored, personalização do cliente)
//    usa esse; senão cai para `public/brand-defaults/` (git-tracked, neutro).
//    Escreve na posição final servida pelo HTML.
//
// Tokens suportados nos templates de texto:
//   {{DOMAIN}}    → PUBLIC_SITE_DOMAIN (fallback: marca.pt)
//   {{SITE_URL}}  → PUBLIC_SITE_URL    (fallback: https://marca.pt)

import { readFile, writeFile, readdir, mkdir, copyFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const raiz = join(here, '..');
const templatesDir = join(raiz, 'public-templates');
const brandDir = join(raiz, 'public', 'brand');
const defaultsDir = join(raiz, 'public', 'brand-defaults');
const publicDir = join(raiz, 'public');

const tokens = {
  '{{DOMAIN}}': process.env.PUBLIC_SITE_DOMAIN ?? 'marca.pt',
  '{{SITE_URL}}': process.env.PUBLIC_SITE_URL ?? 'https://marca.pt',
};

// Assets que o HTML referencia e que temos de garantir que existem em public/.
// Caminho relativo à raiz de brand-defaults/ (e de brand/).
const brandAssets = [
  'favicon.svg',
  'apple-touch-icon.svg',
  'og/default.svg',
];

function substitute(conteudo) {
  return Object.entries(tokens).reduce(
    (acc, [token, valor]) => acc.split(token).join(valor),
    conteudo,
  );
}

async function exists(caminho) {
  try {
    await stat(caminho);
    return true;
  } catch {
    return false;
  }
}

async function processarTemplatesTexto() {
  await mkdir(publicDir, { recursive: true });
  const files = (await readdir(templatesDir)).filter((n) => !n.startsWith('.'));
  for (const nome of files) {
    const raw = await readFile(join(templatesDir, nome), 'utf8');
    await writeFile(join(publicDir, nome), substitute(raw), 'utf8');
    console.log(`  texto  ${nome}  ← ${tokens['{{DOMAIN}}']}`);
  }
}

async function copiarAssetsMarca() {
  for (const rel of brandAssets) {
    const origemMarca = join(brandDir, rel);
    const origemDefault = join(defaultsDir, rel);
    const destino = join(publicDir, rel);

    const usarMarca = await exists(origemMarca);
    const origem = usarMarca ? origemMarca : origemDefault;

    await mkdir(dirname(destino), { recursive: true });
    await copyFile(origem, destino);
    console.log(`  asset  ${rel}  ← ${usarMarca ? 'brand/' : 'brand-defaults/'}`);
  }
}

async function main() {
  await processarTemplatesTexto();
  await copiarAssetsMarca();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
