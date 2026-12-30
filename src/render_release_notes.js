/**
 * Copyright (c) Microsoft Corporation.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

//@ts-check

// Prints the release notes of one version as GitHub markdown, for the GitHub release of a language.
// API links have the same text as on playwright.dev, because the same formatters produce them.

const fs = require('fs');
const path = require('path');
const toKebabCase = require('lodash/kebabCase');
const md = require('./markdown');
const docs = require('./documentation');
const { loadDocumentation, calculateHeadingHash } = require('./generator');
const { JavaScriptFormatter } = require('./format_js');
const { PythonFormatter } = require('./format_python');
const { JavaFormatter } = require('./format_java');
const { CSharpFormatter } = require('./format_csharp');

/** @typedef {import('./markdown').MarkdownNode} MarkdownNode */

const languages = {
  js: { formatter: new JavaScriptFormatter(), docsUrl: 'https://playwright.dev/docs/' },
  python: { formatter: new PythonFormatter(), docsUrl: 'https://playwright.dev/python/docs/' },
  java: { formatter: new JavaFormatter(), docsUrl: 'https://playwright.dev/java/docs/' },
  csharp: { formatter: new CSharpFormatter(), docsUrl: 'https://playwright.dev/dotnet/docs/' },
};

const releaseNotesDir = path.join(__dirname, '..', 'release-notes');
const imagesUrl = 'https://github.com/microsoft/playwright.dev/blob/main/release-notes/';

const usage = `Usage: node ${path.basename(__filename)} <${Object.keys(languages).join('|')}> <version>

Where <version> is a release like 1.66, 1.66.1 or v1.66.0. Reads the API docs from SRC_DIR, by default ../playwright`;

/**
 * @param {string} lang
 * @param {string} version major.minor
 * @param {string} srcDir
 * @returns {string}
 */
function renderReleaseNotes(lang, version, srcDir) {
  const { formatter, docsUrl } = languages[lang];

  const file = path.join(releaseNotesDir, `${version}-${lang}.md`);
  if (!fs.existsSync(file))
    throw new Error(`There are no release notes for ${version}: ${file} does not exist`);
  // The file is a single "## Version 1.66" section, and a GitHub release has no use for this heading.
  const nodes = md.parse(fs.readFileSync(file, 'utf8'))[0].children || [];

  const documentation = loadDocumentation(srcDir, lang);
  documentation.setLinkRenderer(({ clazz, member, param, option, href }) => {
    if (clazz)
      return `[${clazz.name}](${href || `${docsUrl}api/class-${clazz.name.toLowerCase()}`})`;
    if (!member || !member.clazz)
      throw new Error(`docs link must have a top-level member`);
    let text = formatter.formatMember(member)[0].link;
    let hash = calculateHeadingHash(member);
    if (param) {
      text = '`' + (formatter.formatParamName?.(param.alias) || param.alias) + '`';
      hash += '-option-' + toKebabCase(param.name).toLowerCase();
    } else if (option) {
      text = '`' + (formatter.formatOptionName?.(option.alias, member) || option.alias) + '`';
      hash += '-option-' + toKebabCase(option.name).toLowerCase();
    }
    return `[${text}](${href || `${docsUrl}api/class-${member.clazz.name.toLowerCase()}#${hash}`})`;
  });
  documentation.renderLinksInNodes(nodes);

  md.visitAll(nodes, node => {
    // The version heading is left out, so the headings below it move up: "### Highlights" becomes "## Highlights".
    const level = node.type.match(/^h(\d)$/)?.[1];
    if (level)
      node.type = /** @type {MarkdownNode['type']} */ ('h' + (+level - 1));
    // "python async" and "bash csharp" are known to the docs only.
    if (node.type === 'code' && node.codeLang)
      node.codeLang = docs.parseCodeLang(node.codeLang).highlighter;
    if (node.text)
      node.text = absoluteLinks(node.text, docsUrl);
  });

  let output = md.render(nodes);
  // GitHub drops the tags that it does not know.
  output = output.replace(/<LiteYouTube\s+id="([^"]+)"\s+title="([^"]+)"\s*\/>/g, '[$2](https://www.youtube.com/watch?v=$1)');
  return formatter.rewriteMarkdownContent?.(output) ?? output;
}

/**
 * Links between the docs pages are relative: [retries](./test-retries.md#serial-mode), ![chart](./images/chart.png).
 * @param {string} text
 * @param {string} docsUrl
 * @returns {string}
 */
function absoluteLinks(text, docsUrl) {
  return text.replace(/\[([^\]]+)\]\((\.[^)]+)\)/g, (match, linkText, link) => {
    if (link.startsWith('./images/'))
      return `[${linkText}](${new URL(link, imagesUrl)}?raw=true)`;
    return `[${linkText}](${new URL(link.replace(/\.mdx?(?=#|$)/, ''), docsUrl)})`;
  });
}

const [, , lang, versionArg] = process.argv;
const version = versionArg?.match(/^v?(\d+\.\d+)(\.\d+)?$/)?.[1];
if (!languages[lang] || !version) {
  console.error(usage);
  process.exit(1);
}
process.stdout.write(renderReleaseNotes(lang, version, path.join(process.env.SRC_DIR || '../playwright', 'docs', 'src')));
