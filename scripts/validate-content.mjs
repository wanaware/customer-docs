import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, extname, join, relative } from 'node:path';
import process from 'node:process';

const root = process.cwd();
const docsRoot = join(root, 'docs');
const errors = [];
const releaseMode = process.env.DOCS_RELEASE_MODE === 'live';

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '.git' || entry.name === 'node_modules') return [];
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function fail(file, message) {
  errors.push(`${relative(root, file)}: ${message}`);
}

function parseJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(file, `invalid JSON: ${error.message}`);
    return null;
  }
}

function metadataValue(block, field) {
  return block.match(new RegExp(`^${field}:\\s*(.+)$`, 'm'))?.[1]?.trim();
}

function slugForMarkdown(file) {
  const name = basename(file, '.md');
  return name === 'index' ? categorySlug(dirname(file)) : name;
}

function categorySlug(directory) {
  return basename(directory).toLowerCase().replace(/,/g, '').replace(/\s+/g, '-');
}

function readRequiredArticle(category, slug) {
  const file = markdownFiles.find((path) => categorySlug(dirname(path)) === category && slugForMarkdown(path) === slug);
  if (file) return { file, source: readFileSync(file, 'utf8') };
  const expected = join(docsRoot, category, slug + '.md');
  fail(expected, 'required article is missing');
  return { file: expected, source: '' };
}

function pngDimensions(file) {
  const buffer = readFileSync(file);
  const signature = buffer.subarray(0, 8).toString('hex');
  if (signature !== '89504e470d0a1a0a' || buffer.length < 24) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const markdownFiles = walk(docsRoot).filter((file) => extname(file) === '.md');
const workflowFiles = markdownFiles.filter((file) => /^content-type:\s*(?:workflow|quickstart)$/m.test(readFileSync(file, 'utf8')));
const workflowSlugs = new Set(workflowFiles.map((file) => `/docs/${slugForMarkdown(file)}`));
const allFiles = walk(root);
const publicSlugs = new Set(markdownFiles.map((file) => `/docs/${slugForMarkdown(file)}`));
const publishingManifestFile = join(root, 'media/publishing-manifest.json');
const publishingManifest = parseJson(publishingManifestFile);
const publishedMediaByUrl = new Map(
  (publishingManifest?.assets || []).map((asset) => [asset.publishedUrl, asset])
);
const publishedMediaById = new Map(
  (publishingManifest?.assets || []).map((asset) => [asset.id, asset])
);

if (publicSlugs.size !== markdownFiles.length) {
  fail(docsRoot, 'two or more guide pages resolve to the same public slug');
}

for (const file of markdownFiles) {
  const source = readFileSync(file, 'utf8');
  const frontmatter = source.match(/^---\n([\s\S]*?)\n---\n/);

  const discouragedProse = [
    [/\b(?:simply|just|easy|easily|obvious|obviously)\b/i, 'vague ease claim'],
    [/\bwill\b/i, 'future-tense product or publication claim']
  ];

  for (const [pattern, label] of discouragedProse) {
    const match = source.match(pattern);
    if (match) fail(file, `contains a ReadMe style-guide ${label}: ${match[0]}`);
  }

  if (!frontmatter) {
    fail(file, 'missing YAML frontmatter');
    continue;
  }

  for (const field of ['title:', 'excerpt:', 'deprecated:', 'hidden:']) {
    if (!frontmatter[1].includes(field)) fail(file, `frontmatter is missing ${field}`);
  }

  const customerBody = source.slice(frontmatter[0].length).replace(/<!--[^]*?-->/g, '');
  for (const [index, line] of customerBody.split('\n').entries()) {
    if (!/^\|.*\|$/.test(line)) continue;
    const columnCount = line.split('|').length - 2;
    if (columnCount > 4) {
      fail(file, `line ${index + 1} has ${columnCount} table columns; use four or fewer for narrow ReadMe layouts`);
    }
  }

  if (/^# .+/m.test(customerBody)) {
    fail(file, 'body H1 duplicates the title that ReadMe renders from frontmatter; begin body sections at H2');
  }

  const isCategory = file.endsWith('/index.md');
  const isHidden = /^hidden:\s*true$/m.test(frontmatter[1]);
  if (!isCategory) {
    const metadata = source.match(/<!-- kb-meta\n([\s\S]*?)\n-->/) ?? source.match(/\{\/\* kb-meta\n([\s\S]*?)\n\*\/\}/);
    if (!metadata) {
      fail(file, 'missing kb-meta block');
    } else {
      const requiredMetadata = [
        'content-type',
        'audience',
        'permission',
        'product-area',
        'content-owner',
        'review-owner',
        'last-verified',
        'last-verified-release',
        'screenshot-set',
        'video-status',
        'release-status'
      ];

      for (const field of requiredMetadata) {
        if (!metadataValue(metadata[1], field)) fail(file, `kb-meta is missing ${field}`);
      }

      const releaseStatus = metadataValue(metadata[1], 'release-status');
      if (!['draft', 'ready'].includes(releaseStatus)) {
        fail(file, 'release-status must be draft or ready');
      }

      if (releaseStatus === 'ready') {
        for (const field of ['last-verified', 'last-verified-release', 'screenshot-set']) {
          if (metadataValue(metadata[1], field) === 'pending') {
            fail(file, `${field} cannot be pending when release-status is ready`);
          }
        }
      }

      if (releaseMode && !isHidden && releaseStatus !== 'ready') {
        fail(file, 'visible pages must have release-status ready before publishing to v1.0');
      }

      const contentType = metadataValue(metadata[1], 'content-type');
      if (contentType === 'workflow' || contentType === 'quickstart') {
        for (const label of ['**Outcome:**', '**For:**', '**Permission:**', '**Time:**', '**Changes made:**']) {
          if (!source.includes(label)) fail(file, `workflow is missing ${label}`);
        }
        for (const heading of ['## If you\'re stuck', '## Before you start', '## Learn and continue', '## Next steps', '## Get help']) {
          if (!source.includes(heading)) fail(file, `workflow is missing ${heading}`);
        }
        if (!source.includes('**In WanAware:**')) {
          fail(file, 'workflow is missing an exact in-product navigation path');
        }
        if (/\*\*Show me:\*\*/.test(source)) {
          fail(file, 'workflow exposes an unapproved Show me placeholder');
        }
        if (/\b(?:publication blocker|pending (?:workflow )?verification|pending (?:Product|Support|approval)|until .* approved)\b/i.test(customerBody)) {
          fail(file, 'workflow exposes internal publication or approval language');
        }
        if (!/^## (?:Field|Option|Starting option|Status and action|View and control|Field and relationship|Field and checkpoint|Page and checkpoint|Action-safety).+guide$/m.test(source)) {
          fail(file, 'workflow is missing a concrete field, option, action, or checkpoint guide');
        }
        if (!/\n1\.\s/.test(source)) fail(file, 'workflow is missing numbered steps');
        if (!source.includes('**Expected result:**')) fail(file, 'workflow is missing an expected-result checkpoint');
        if (!/^## (Check your result|Verify)/m.test(source)) fail(file, 'workflow is missing a success-verification section');
        const changesMade = source.match(/\*\*Changes made:\*\*\s*([^\n]+)/)?.[1]?.trim() || '';
        if (!/^None\b/i.test(changesMade) && !/^## (Undo this change|Recover)/m.test(source)) {
          fail(file, 'workflow changes data but is missing undo or recovery guidance');
        }
        if (!source.includes('support@wanaware.com')) fail(file, 'workflow is missing the support handoff');
        const vagueInstruction = source.match(/\b(?:complete the prompts|complete (?:all |the )?fields|fill (?:in|out) (?:the )?fields|fill out (?:the )?descriptive fields|select (?:the |an )?appropriate (?:option|parent)|choose (?:the |an )?appropriate option|follow the prompts|when available|available save action|available collection|available option)\b/i);
        if (vagueInstruction) fail(file, `contains vague instructional wording: ${vagueInstruction[0]}`);

        const permission = metadataValue(metadata[1], 'permission') || '';
        if (/\b[A-Z][A-Z_]{2,}\b/.test(permission)) {
          fail(file, 'permission metadata must use exact lowercase action resource wording');
        }
      }

      if (contentType === 'troubleshooting') {
        for (const heading of ['## Fast checks', '## Common causes and fixes', '## Verify the fix', '## Known limitations', '## Get help']) {
          if (!source.includes(heading)) fail(file, `troubleshooting article is missing ${heading}`);
        }
        if (!source.includes('support@wanaware.com')) fail(file, 'troubleshooting article is missing the support handoff');
      }
    }
  }

  const links = [...source.matchAll(/(?<!!)\[[^\]]+\]\(([^)]+)\)/g)].map((match) => match[1]);
  for (const link of links) {
    if (/^(?:mailto:|#)/.test(link)) continue;
    if (link.startsWith('https://docs.wanaware.com/docs/')) {
      const destination = new URL(link).pathname;
      if (!publicSlugs.has(destination)) fail(file, `broken canonical documentation link: ${link}`);
      continue;
    }
    if (/^https?:/.test(link)) continue;
    if (link.startsWith('/docs/')) {
      fail(file, `internal documentation link is missing the canonical protocol and host: ${link}`);
      continue;
    }
    fail(file, `repository-relative documentation links fail ReadMe Docs Audit; use the canonical https://docs.wanaware.com/docs/... URL: ${link}`);
  }

  for (const image of source.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) {
    const alt = image[1].trim();
    const path = image[2].split('#')[0];
    if (!alt) fail(file, `image is missing alt text: ${path}`);
    if (/\.gif(?:$|\?)/i.test(path)) fail(file, `GIFs are not allowed: ${path}`);
    if (!path.startsWith('https://files.readme.io/')) {
      fail(file, `customer images must use an approved files.readme.io URL: ${path}`);
      continue;
    }
    const manifestAsset = publishedMediaByUrl.get(path);
    if (!manifestAsset) {
      fail(file, `image is missing from media/publishing-manifest.json: ${path}`);
      continue;
    }
    if (manifestAsset.alt !== alt) fail(file, `image alt text differs from the publishing manifest: ${path}`);
    if (!(manifestAsset.articles || []).includes(`/docs/${slugForMarkdown(file)}`)) {
      fail(file, `publishing manifest does not associate this image with the article: ${path}`);
    }
    const getHelpIndex = source.indexOf('\n## Get help');
    if (getHelpIndex !== -1 && image.index > getHelpIndex) {
      fail(file, `workflow image appears after the Get help footer: ${path}`);
    }
  }
}

for (const orderFile of walk(docsRoot).filter((file) => file.endsWith('_order.yaml'))) {
  const directory = dirname(orderFile);
  const entries = readFileSync(orderFile, 'utf8')
    .split('\n')
    .map((line) => line.match(/^\s*-\s+(.+?)\s*$/)?.[1])
    .filter(Boolean);

  if (new Set(entries).size !== entries.length) fail(orderFile, 'contains a duplicate entry');

  for (const entry of entries) {
    if (!existsSync(join(directory, entry)) && !existsSync(join(directory, `${entry}.md`))) {
      fail(orderFile, `ordered entry does not exist: ${entry}`);
    }
  }

  const childrenThatNeedOrdering = readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.name !== 'index.md' && entry.name !== '_order.yaml')
    .filter((entry) => entry.isDirectory() || extname(entry.name) === '.md')
    .map((entry) => entry.isDirectory() ? entry.name : basename(entry.name, '.md'));

  for (const child of childrenThatNeedOrdering) {
    if (!entries.includes(child)) fail(orderFile, `content is missing from order: ${child}`);
  }
}

const highConfidenceSecretPatterns = [
  [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, 'private key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key'],
  [/\bghp_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/, 'GitHub token'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/, 'JWT'],
  [/(?:client_secret|api_key|access_token)\s*[:=]\s*["'][^"']{8,}["']/i, 'assigned secret value'],
  [/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/i, 'local-only URL'],
  [/https?:\/\/[a-z0-9-]+\.dev\.wanaware\.com/i, 'internal environment URL'],
  [/wanaware\/wanaware-doc/i, 'private engineering repository name'],
  [/support@readme\.io|Welcome to ReadMe|Developer Hub/i, 'stock ReadMe content'],
  [/\b\d{12}\b/, 'unmasked 12-digit account identifier']
];

for (const file of allFiles) {
  if (!['.md', '.json', '.yaml', '.yml', '.csv', '.svg', '.d2'].includes(extname(file))) continue;
  const source = readFileSync(file, 'utf8');
  for (const [pattern, label] of highConfidenceSecretPatterns) {
    if (pattern.test(source)) fail(file, `contains a forbidden ${label} pattern`);
  }
}

// Monitor settings expose the Worker group field. The separate Workers area
// and internal administration tools remain outside customer documentation.
const excludedFamilyPattern = /\b(?:workers|worker(?! groups?\b)|pulse|fleet manager)\b/i;
const captureEnvironmentPattern = /\b(?:Harbor Meridian Systems|HMSD|Docs Demo|Demo Org)\b|demoaccount\.dev/i;
const publicScopeFiles = [
  ...markdownFiles,
  ...walk(join(root, 'recordings')).filter((file) => extname(file) === '.md'),
  ...walk(join(root, 'media/diagrams')).filter((file) => ['.d2', '.svg'].includes(extname(file))),
  join(root, 'integration/portal-help-links.json'),
  join(root, 'integration/search-quality-questions.json')
];

for (const file of publicScopeFiles) {
  const source = readFileSync(file, 'utf8');
  if (excludedFamilyPattern.test(source)) {
    fail(file, 'contains first-release-excluded product terminology');
  }
  if (captureEnvironmentPattern.test(source)) {
    fail(file, 'contains media-capture workspace or record identifiers in public content');
  }
}

const genericIntegration = readRequiredArticle('integrations', 'add-an-integration');
const providerNamePattern = /\b(?:AWS|Amazon Web Services|Azure|Google Cloud|GCP|Oracle Cloud|VMware)\b/i;
if (providerNamePattern.test(genericIntegration.source)) {
  fail(genericIntegration.file, 'provider-neutral integration guide contains a provider name');
}

const { file: productMapFile, source: productMap } = readRequiredArticle('start-here', 'product-map-and-terminology');
const productModelSource = join(root, 'media/diagrams/organization-model.d2');
const productModelSvg = join(root, 'media/diagrams/organization-model.svg');
const organizationModelUrl = (publishingManifest?.assets || []).find((asset) => asset.id === 'organization-model')?.publishedUrl;
if (!existsSync(productModelSource)) fail(productModelSource, 'missing editable D2 source');
if (!existsSync(productModelSvg)) fail(productModelSvg, 'missing generated SVG');
const productMapMarkers = [
  '## Navigation and permission map',
  '| Portal path | Permission that makes it visible |',
  '## How the records fit together',
  organizationModelUrl,
  '## These sound alike',
  'capitalized words',
  '`read my_launchpad`',
  '`read structures`',
  '`read assets`',
  '`read elements`',
  '`view general` and `view company_information`',
  '`read integrations`',
  '`read users`',
  '`read asset_types_builder`',
  '`read service_catalog`',
  '`read billing`, `read billing_history`, `read my_subscriptions`, and `read payment_methods`',
  '`view my_profile`',
  '`view support`',
  '/assets/inventory',
  '/administration/service-catalog'
];
for (const marker of productMapMarkers) {
  if (!marker || !productMap.includes(marker)) {
    fail(productMapFile, `product map is missing required content: ${marker}`);
  }
}

const glossaryTerms = [
  'Integration',
  'Asset',
  'Discovery',
  'Inventory',
  'Asset Type',
  'Service Catalog',
  'Relationship',
  'Structure',
  'Structure Tag',
  'Data Tag',
  'Element',
  'Site',
  'Collection',
  'Role',
  'Permission'
];
for (const term of glossaryTerms) {
  const heading = `### ${term}`;
  const start = productMap.indexOf(heading);
  if (start === -1) {
    fail(productMapFile, `glossary is missing ${term}`);
    continue;
  }
  const nextTerm = productMap.indexOf('\n### ', start + heading.length);
  const nextSection = productMap.indexOf('\n## ', start + heading.length);
  const candidates = [nextTerm, nextSection].filter(index => index !== -1);
  const end = candidates.length ? Math.min(...candidates) : productMap.length;
  const section = productMap.slice(start, end);
  if (!section.includes('- **Where:**')) fail(productMapFile, `${term} is missing Where`);
  if (!section.includes('- **See also:**')) fail(productMapFile, `${term} is missing See also`);
}

const routeMapFile = join(root, 'integration/portal-help-links.json');
const routeMap = parseJson(routeMapFile);
if (routeMap) {
  const routeKeys = new Set();
  for (const [index, route] of (routeMap.routes || []).entries()) {
    for (const field of ['portalRoute', 'article', 'label']) {
      if (!route[field]) fail(routeMapFile, `route ${index + 1} is missing ${field}`);
    }
    if (route.article && !publicSlugs.has(route.article)) {
      fail(routeMapFile, `route ${index + 1} points to unknown article ${route.article}`);
    }
    if (routeKeys.has(route.portalRoute)) fail(routeMapFile, `route ${index + 1} duplicates ${route.portalRoute}`);
    routeKeys.add(route.portalRoute);
  }
}

if (publishingManifest) {
  if (publishingManifest.publishingHost !== 'files.readme.io') {
    fail(publishingManifestFile, 'publishingHost must be files.readme.io');
  }
  const ids = new Set();
  const urls = new Set();
  for (const [index, asset] of (publishingManifest.assets || []).entries()) {
    const label = `asset ${index + 1}`;
    const kind = asset.kind || 'diagram';
    for (const field of ['id', 'source', 'publishingFile', 'sha256', 'width', 'height', 'bytes', 'alt', 'publishedUrl', 'renderedOn', 'approvalState']) {
      if (asset[field] === undefined || asset[field] === '') fail(publishingManifestFile, `${label} is missing ${field}`);
    }
    if (ids.has(asset.id)) fail(publishingManifestFile, `${label} has duplicate id ${asset.id}`);
    if (urls.has(asset.publishedUrl)) fail(publishingManifestFile, `${label} has duplicate publishedUrl ${asset.publishedUrl}`);
    ids.add(asset.id);
    urls.add(asset.publishedUrl);

    if (!['diagram', 'screenshot'].includes(kind)) fail(publishingManifestFile, `${label} has invalid kind ${kind}`);
    if (kind === 'diagram' && !String(asset.source || '').endsWith('.d2')) fail(publishingManifestFile, `${label} source must be D2`);
    if (kind === 'diagram' && !String(asset.reviewArtifact || '').endsWith('.svg')) fail(publishingManifestFile, `${label} review artifact must be SVG`);
    if (kind === 'screenshot' && !String(asset.source || '').endsWith('.png')) fail(publishingManifestFile, `${label} source must be a safe PNG crop`);
    if (!String(asset.publishingFile || '').endsWith('.png')) fail(publishingManifestFile, `${label} publishing file must be PNG`);
    if (!String(asset.publishedUrl || '').startsWith('https://files.readme.io/')) fail(publishingManifestFile, `${label} has an unapproved publishing URL`);

    for (const field of kind === 'diagram' ? ['source', 'reviewArtifact', 'publishingFile'] : ['source', 'publishingFile']) {
      const path = join(root, asset[field] || '');
      if (!existsSync(path)) fail(publishingManifestFile, `${label} ${field} does not exist: ${asset[field]}`);
    }

    const publishingPath = join(root, asset.publishingFile || '');
    if (existsSync(publishingPath)) {
      const bytes = statSync(publishingPath).size;
      if (bytes !== asset.bytes) fail(publishingManifestFile, `${label} byte count does not match ${asset.publishingFile}`);
      const maximumBytes = kind === 'diagram' ? 256000 : 512000;
      if (bytes > maximumBytes) fail(publishingManifestFile, `${label} exceeds ${kind === 'diagram' ? '250' : '500'} KB`);
      const checksum = createHash('sha256').update(readFileSync(publishingPath)).digest('hex');
      if (checksum !== asset.sha256) fail(publishingManifestFile, `${label} checksum does not match ${asset.publishingFile}`);
      const dimensions = pngDimensions(publishingPath);
      if (!dimensions) fail(publishingManifestFile, `${label} is not a valid PNG`);
      else if (dimensions.width !== asset.width || dimensions.height !== asset.height) {
        fail(publishingManifestFile, `${label} dimensions do not match ${asset.publishingFile}`);
      }
      if (kind === 'diagram' && dimensions?.width !== 1440) fail(publishingManifestFile, `${label} publishing PNG must be 1440 pixels wide`);
      if (kind === 'screenshot' && (dimensions?.width < 1500 || dimensions?.width > 2200)) {
        fail(publishingManifestFile, `${label} publishing screenshot must be 1500–2200 pixels wide`);
      }
    }

    const altLength = String(asset.alt || '').trim().length;
    if (altLength < 40 || altLength > 150) fail(publishingManifestFile, `${label} alt text must be 40–150 characters`);
    if (!Array.isArray(asset.articles) || !asset.articles.length) fail(publishingManifestFile, `${label} has no associated articles`);
    for (const article of asset.articles || []) {
      if (!publicSlugs.has(article)) fail(publishingManifestFile, `${label} points to unknown article ${article}`);
    }
  }
}

const coverageFile = join(root, 'integration/first-release-coverage.json');
const coverage = parseJson(coverageFile);
if (coverage) {
  const keys = new Set();
  for (const [index, entry] of (coverage.entries || []).entries()) {
    const label = `coverage entry ${index + 1}`;
    for (const field of ['surface', 'routeOrAction', 'permission', 'disposition']) {
      if (!entry[field]) fail(coverageFile, `${label} is missing ${field}`);
    }
    const key = `${entry.surface}|${entry.routeOrAction}`;
    if (keys.has(key)) fail(coverageFile, `${label} is duplicated`);
    keys.add(key);
    if (!['documented', 'unpublished', 'blocked'].includes(entry.disposition)) {
      fail(coverageFile, `${label} has invalid disposition ${entry.disposition}`);
    }
    if (entry.disposition === 'documented' && !publicSlugs.has(entry.article)) {
      fail(coverageFile, `${label} must point to a published guide article`);
    }
    if (entry.disposition === 'blocked' && !publicSlugs.has(entry.article)) {
      fail(coverageFile, `${label} must point to its draft guide article`);
    }
    if (entry.disposition === 'unpublished' && !entry.reason) {
      fail(coverageFile, `${label} must explain why it is unpublished`);
    }
  }
}

const benchmarkFile = join(root, 'integration/search-quality-questions.json');
const benchmark = parseJson(benchmarkFile);
if (benchmark) {
  if (benchmark.questions?.length !== 20) {
    fail(benchmarkFile, 'Ask AI benchmark must contain exactly 20 questions');
  }
  for (const [index, question] of (benchmark.questions || []).entries()) {
    if (!publicSlugs.has(question.expectedSlug)) {
      fail(benchmarkFile, `question ${index + 1} points to unknown article ${question.expectedSlug}`);
    }
  }
}

const screenshotManifestFile = join(root, 'media/screenshot-manifest.json');
const screenshotManifest = parseJson(screenshotManifestFile);
if (screenshotManifest) {
  const screenshots = screenshotManifest.screenshots || [];
  if (screenshots.length < 40) {
    fail(screenshotManifestFile, 'launch screenshot inventory must contain at least 40 screenshot states');
  }
  const ids = new Set();
  const files = new Set();
  for (const [index, screenshot] of screenshots.entries()) {
    if (!screenshot.id || ids.has(screenshot.id)) fail(screenshotManifestFile, `screenshot ${index + 1} has a missing or duplicate id`);
    if (!screenshot.file || files.has(screenshot.file)) fail(screenshotManifestFile, `screenshot ${index + 1} has a missing or duplicate file`);
    ids.add(screenshot.id);
    files.add(screenshot.file);
    if (!/\.png$/i.test(screenshot.file || '')) fail(screenshotManifestFile, `screenshot ${index + 1} must use PNG`);
    const altLength = (screenshot.alt || '').trim().length;
    if (altLength < 40 || altLength > 150) fail(screenshotManifestFile, `screenshot ${index + 1} alt text must be 40–150 characters`);
    if (!publicSlugs.has(screenshot.article)) fail(screenshotManifestFile, `screenshot ${index + 1} points to unknown article ${screenshot.article}`);
    if (/^(?:captured|approved)/.test(screenshot.status || '')) {
      const path = join(root, screenshot.file);
      if (!existsSync(path)) fail(screenshotManifestFile, `captured screenshot is missing: ${screenshot.file}`);
      else {
        if (statSync(path).size > 512000) fail(screenshotManifestFile, `captured screenshot exceeds 500 KB: ${screenshot.file}`);
        const dimensions = pngDimensions(path);
        if (!dimensions) fail(screenshotManifestFile, `captured screenshot is not a valid PNG: ${screenshot.file}`);
        else if (dimensions.width < 1500 || dimensions.width > 2200) {
          fail(screenshotManifestFile, `captured screenshot width must be 1500–2200 pixels: ${screenshot.file}`);
        }
      }
      if (!screenshot.sourceFile || !existsSync(join(root, screenshot.sourceFile))) {
        fail(screenshotManifestFile, `captured screenshot is missing its safe source crop: ${screenshot.sourceFile || screenshot.file}`);
      }
      if (screenshot.style !== 'wanaware-ai-assisted-v4') {
        fail(screenshotManifestFile, `captured screenshot must use wanaware-ai-assisted-v4: ${screenshot.file}`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(screenshot.captureDate || '')) {
        fail(screenshotManifestFile, `captured screenshot needs a YYYY-MM-DD captureDate: ${screenshot.file}`);
      }
    }
  }
}

const workflowVisualCoverageFile = join(root, 'media/workflow-visual-coverage.json');
const workflowVisualCoverage = parseJson(workflowVisualCoverageFile);
if (workflowVisualCoverage && screenshotManifest) {
  const screenshotById = new Map(screenshotManifest.screenshots.map((screenshot) => [screenshot.id, screenshot]));
  const coveredArticles = new Set();
  for (const [index, entry] of (workflowVisualCoverage.entries || []).entries()) {
    const label = `workflow visual entry ${index + 1}`;
    if (!workflowSlugs.has(entry.article)) fail(workflowVisualCoverageFile, `${label} points to a non-workflow article ${entry.article}`);
    if (coveredArticles.has(entry.article)) fail(workflowVisualCoverageFile, `${label} duplicates ${entry.article}`);
    coveredArticles.add(entry.article);
    if (!['captured', 'capture-incomplete', 'capture-blocked'].includes(entry.status)) {
      fail(workflowVisualCoverageFile, `${label} has invalid status ${entry.status}`);
      continue;
    }
    if (entry.status === 'captured' || entry.status === 'capture-incomplete') {
      if (!Array.isArray(entry.screenshotIds) || !entry.screenshotIds.length) {
        fail(workflowVisualCoverageFile, `${label} must name at least one screenshot`);
      }
      for (const screenshotId of entry.screenshotIds || []) {
        const screenshot = screenshotById.get(screenshotId);
        if (!screenshot) fail(workflowVisualCoverageFile, `${label} names unknown screenshot ${screenshotId}`);
        else if (!/^(?:captured|approved)/.test(screenshot.status || '')) {
          fail(workflowVisualCoverageFile, `${label} names a screenshot that has not been captured: ${screenshotId}`);
        }

        const published = publishedMediaById.get(screenshotId);
        if (!published || (published.kind || 'diagram') !== 'screenshot') {
          fail(workflowVisualCoverageFile, `${label} screenshot is not published through ReadMe: ${screenshotId}`);
          continue;
        }
        if (!(published.articles || []).includes(entry.article)) {
          fail(workflowVisualCoverageFile, `${label} screenshot is not associated with ${entry.article}: ${screenshotId}`);
        }
        const articleFile = workflowFiles.find((file) => `/docs/${slugForMarkdown(file)}` === entry.article);
        const articleSource = articleFile ? readFileSync(articleFile, 'utf8') : '';
        if (!articleSource.includes(`![${published.alt}](${published.publishedUrl})`)) {
          fail(workflowVisualCoverageFile, `${label} screenshot is not embedded on its workflow page: ${screenshotId}`);
        }
      }
    }
    if (entry.status === 'capture-incomplete') {
      if (!Array.isArray(entry.pendingScreenshotIds) || !entry.pendingScreenshotIds.length) {
        fail(workflowVisualCoverageFile, `${label} must name at least one pending action screenshot`);
      }
      for (const screenshotId of entry.pendingScreenshotIds || []) {
        const screenshot = screenshotById.get(screenshotId);
        if (!screenshot) fail(workflowVisualCoverageFile, `${label} names unknown pending screenshot ${screenshotId}`);
        else if (/^(?:captured|approved)/.test(screenshot.status || '')) {
          fail(workflowVisualCoverageFile, `${label} still marks a captured screenshot as pending: ${screenshotId}`);
        }
      }
      if (!String(entry.blocker || '').trim()) {
        fail(workflowVisualCoverageFile, `${label} must explain the incomplete action coverage`);
      }
    }
    if (entry.status === 'capture-blocked' && !String(entry.blocker || '').trim()) {
      fail(workflowVisualCoverageFile, `${label} must explain the capture blocker`);
    }
    const articleFile = workflowFiles.find((file) => `/docs/${slugForMarkdown(file)}` === entry.article);
    if (articleFile && (entry.status === 'capture-blocked' || entry.status === 'capture-incomplete')) {
      const source = readFileSync(articleFile, 'utf8');
      if (/^release-status:\s*ready$/m.test(source)) {
        fail(workflowVisualCoverageFile, `${label} cannot have incomplete or blocked action visuals when its article is release-ready`);
      }
      if (releaseMode && !/^hidden:\s*true$/m.test(source)) {
        fail(workflowVisualCoverageFile, `${label} must be captured or hidden before publishing to v1.0`);
      }
    }
  }
  for (const slug of workflowSlugs) {
    if (!coveredArticles.has(slug)) fail(workflowVisualCoverageFile, `workflow article is missing a visual decision: ${slug}`);
  }
}

const publicationGateFile = join(root, 'integration/publication-gate.json');
const publicationGate = parseJson(publicationGateFile);
if (releaseMode && publicationGate) {
  if (publicationGate.status !== 'ready-for-release') {
    fail(publicationGateFile, 'status must be ready-for-release before publishing to v1.0');
  }
  for (const [index, check] of (publicationGate.blockingChecks || []).entries()) {
    if (check.status !== 'passing') {
      fail(publicationGateFile, `blocking check ${index + 1} is not passing: ${check.check}`);
    }
  }
}

const screenshotPlacementsFile = join(root, 'media/screenshot-placements.json');
const screenshotPlacements = parseJson(screenshotPlacementsFile);
if (screenshotPlacements && screenshotManifest) {
  const screenshotById = new Map(screenshotManifest.screenshots.map((screenshot) => [screenshot.id, screenshot]));
  const placementKeys = new Set();
  for (const [index, placement] of (screenshotPlacements.placements || []).entries()) {
    const label = `screenshot placement ${index + 1}`;
    const key = `${placement.article}|${placement.screenshotId}`;
    if (placementKeys.has(key)) fail(screenshotPlacementsFile, `${label} duplicates ${key}`);
    placementKeys.add(key);
    if (!publicSlugs.has(placement.article)) fail(screenshotPlacementsFile, `${label} points to unknown article ${placement.article}`);
    const screenshot = screenshotById.get(placement.screenshotId);
    if (!screenshot) fail(screenshotPlacementsFile, `${label} names unknown screenshot ${placement.screenshotId}`);
    else if (!/^(?:captured|approved)/.test(screenshot.status || '')) {
      fail(screenshotPlacementsFile, `${label} names a screenshot that has not been captured: ${placement.screenshotId}`);
    }
    if (!String(placement.after || '').trim()) fail(screenshotPlacementsFile, `${label} has no action anchor`);
    const articleFile = markdownFiles.find((file) => `/docs/${slugForMarkdown(file)}` === placement.article);
    const articleSource = articleFile ? readFileSync(articleFile, 'utf8') : '';
    const anchorIndex = articleSource.indexOf(placement.after || '');
    if (anchorIndex === -1) fail(screenshotPlacementsFile, `${label} action anchor is missing from ${placement.article}`);
    const getHelpIndex = articleSource.indexOf('\n## Get help');
    if (getHelpIndex !== -1 && anchorIndex > getHelpIndex) {
      fail(screenshotPlacementsFile, `${label} action anchor is below the Get help footer`);
    }
    const published = publishedMediaById.get(placement.screenshotId);
    if (published) {
      const expectedMarkdown = `![${published.alt}](${published.publishedUrl})`;
      if (!articleSource.includes(expectedMarkdown)) {
        fail(screenshotPlacementsFile, `${label} published screenshot is not placed beside its action`);
      }
    }
  }

  for (const entry of workflowVisualCoverage?.entries || []) {
    if (entry.status !== 'captured' && entry.status !== 'capture-incomplete') continue;
    for (const screenshotId of entry.screenshotIds || []) {
      if (!placementKeys.has(`${entry.article}|${screenshotId}`)) {
        fail(screenshotPlacementsFile, `${entry.article} is missing an action placement for ${screenshotId}`);
      }
    }
  }
}

const recordingFiles = walk(join(root, 'recordings')).filter((file) => extname(file) === '.md');
if (recordingFiles.length !== 5) fail(join(root, 'recordings'), 'launch requires exactly five recording scripts');
for (const file of recordingFiles) {
  const source = readFileSync(file, 'utf8');
  for (const marker of ['**Status:**', '**Target length:**', '**Embed in:**', '## Recording guardrails', '## Transcript']) {
    if (!source.includes(marker)) fail(file, `recording script is missing ${marker}`);
  }
}

const legacyPolicyFile = join(root, 'migration/source-policy.json');
const legacyPolicy = parseJson(legacyPolicyFile);
if (legacyPolicy?.status !== 'outdated') {
  fail(legacyPolicyFile, 'all Stonly material must remain marked outdated');
}

const legacyRegisterFile = join(root, 'migration/legacy-stonly-guides.csv');
const legacyRows = readFileSync(legacyRegisterFile, 'utf8').trim().split('\n').slice(1);
if (legacyRows.length !== 54) fail(legacyRegisterFile, 'legacy register must contain all 54 Stonly guides');
for (const [index, row] of legacyRows.entries()) {
  const [, , disposition, target] = row.split(',');
  if (!['rewrite', 'merge', 'archive', 'redirect'].includes(disposition)) {
    fail(legacyRegisterFile, `row ${index + 2} has invalid disposition ${disposition}`);
  }
  if (target && !publicSlugs.has(target)) {
    fail(legacyRegisterFile, `row ${index + 2} points to unknown article ${target}`);
  }
}

const redirectsFile = join(root, 'integration/readme-redirects.csv');
const redirectRows = readFileSync(redirectsFile, 'utf8').trim().split('\n').slice(1);
for (const [index, row] of redirectRows.entries()) {
  const [, target] = row.split(',');
  if (!publicSlugs.has(target)) fail(redirectsFile, `row ${index + 2} points to unknown article ${target}`);
}

if (errors.length) {
  console.error(`Documentation checks failed with ${errors.length} issue${errors.length === 1 ? '' : 's'}:\n`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Documentation checks passed for ${markdownFiles.length} guide pages, ${screenshotManifest?.screenshots?.length || 0} screenshot slots, and ${recordingFiles.length} recording scripts.`);
