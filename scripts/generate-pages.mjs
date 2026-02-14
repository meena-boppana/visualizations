import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const registryPath = path.resolve(projectRoot, 'src/visualizations/registry.ts');
const vizRoot = path.resolve(projectRoot, 'viz');

function readSlugs() {
  if (!fs.existsSync(registryPath)) {
    return [];
  }

  const source = fs.readFileSync(registryPath, 'utf8');
  const slugsMatch = source.match(/visualizationPageSlugs\s*=\s*\[([^\]]*)\]/s);
  if (!slugsMatch) {
    return [];
  }

  const entries = slugsMatch[1].match(/['"`]([^'"`]+)['"`]/g) ?? [];
  return entries.map((value) => value.slice(1, -1));
}

function pageTemplate(slug) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Math Visualization: ${slug}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
}

function generatePages() {
  const slugs = readSlugs();

  fs.rmSync(vizRoot, { recursive: true, force: true });
  fs.mkdirSync(vizRoot, { recursive: true });

  for (const slug of slugs) {
    const targetDir = path.resolve(vizRoot, slug);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.resolve(targetDir, 'index.html'), pageTemplate(slug));
  }

  console.log(`Generated ${slugs.length} visualization page(s).`);
}

generatePages();
