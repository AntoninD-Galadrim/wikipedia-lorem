const DEFAULT_LANG = "en";
const TIMEOUT_MS = 3000;
const FETCH_ERROR = "Error: could not fetch article";
const COPIED_MSG = "Copied to clipboard.";
const NO_CLIPBOARD_MSG = "Warning: clipboard not available";

type Article = { title: string; extract: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isArticle(v: unknown): v is Article {
  return (
    isRecord(v) && typeof v.title === "string" && typeof v.extract === "string"
  );
}

function parseArgs(argv: string[]): { lang: string; copy: boolean } {
  let lang = DEFAULT_LANG;
  let copy = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--copy" || arg === "-c") {
      copy = true;
    } else if (arg === "--lang") {
      lang = argv[i + 1] ?? DEFAULT_LANG;
      i++;
    } else if (arg?.startsWith("--lang=")) {
      lang = arg.slice("--lang=".length);
    }
  }
  return { lang, copy };
}

function firstPage(data: unknown): unknown {
  if (!isRecord(data) || !isRecord(data.query) || !isRecord(data.query.pages)) {
    return null;
  }
  return Object.values(data.query.pages)[0];
}

async function fetchArticle(lang: string): Promise<Article> {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&generator=random&grnnamespace=0&grnlimit=1`;
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(FETCH_ERROR);
  const page = firstPage(await res.json());
  if (!isArticle(page)) throw new Error(FETCH_ERROR);
  return page;
}

function clipboardCommand(): string[] | null {
  switch (process.platform) {
    case "darwin":
      return ["pbcopy"];
    case "win32":
      return ["clip"];
    case "linux":
      return ["xclip", "-selection", "clipboard"];
    default:
      return null;
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  const cmd = clipboardCommand();
  if (!cmd) return false;
  try {
    const proc = Bun.spawn(cmd, { stdin: "pipe" });
    proc.stdin.write(text);
    await proc.stdin.end();
    await proc.exited;
    return proc.exitCode === 0;
  } catch {
    return false;
  }
}

const { lang, copy } = parseArgs(process.argv.slice(2));
let article: Article;
try {
  article = await fetchArticle(lang);
} catch {
  process.stderr.write(`${FETCH_ERROR}\n`);
  process.exit(1);
}
const output = `${article.title}\n\n${article.extract}`;
process.stdout.write(`${output}\n`);
if (copy) {
  const copied = await copyToClipboard(output);
  if (copied) {
    process.stderr.write(`${COPIED_MSG}\n`);
  } else {
    process.stderr.write(`${NO_CLIPBOARD_MSG}\n`);
  }
}
