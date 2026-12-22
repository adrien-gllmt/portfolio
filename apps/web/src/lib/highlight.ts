import { type BundledLanguage, createCssVariablesTheme, createHighlighter, type Highlighter } from 'shiki';

const LANGS: BundledLanguage[] = [
  'html',
  'css',
  'javascript',
  'typescript',
  'json',
  'shellscript',
  'php',
  'python',
  'go',
  'csharp',
  'java',
  'kotlin',
  'vue',
  'sql',
  'yaml',
  'dockerfile',
];
const ALIASES: Record<string, BundledLanguage> = {
  shell: 'shellscript',
  bash: 'shellscript',
  sh: 'shellscript',
  js: 'javascript',
  ts: 'typescript',
};

// Each kind of token comes out as `var(--k-<kind>)`, read back below as the kind's name
const theme = createCssVariablesTheme({ name: 'kinds', variablePrefix: '--k-', fontStyle: false });

let highlighter: Promise<Highlighter> | undefined;
const getHighlighter = () => (highlighter ??= createHighlighter({ themes: [theme], langs: LANGS }));

export interface Token {
  text: string;
  kind?: string;
}

export async function highlight(code: string, language = 'plaintext'): Promise<Token[][]> {
  const lang = ALIASES[language] ?? (language as BundledLanguage);
  if (!LANGS.includes(lang)) return code.split('\n').map((text) => [{ text }]);
  const h = await getHighlighter();
  return h
    .codeToTokens(code, { lang, theme: 'kinds' })
    .tokens.map((line) => line.map((t) => ({ text: t.content, kind: t.color?.match(/--k-token-([a-z-]+)/)?.[1] })));
}
