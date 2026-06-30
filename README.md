# wikipedia-lorem

Realistic placeholder text from a random Wikipedia article, straight to your terminal.

## Setup

```bash
bun install
```

## Usage

```bash
bun run lorem                 # random English article to stdout
bun run lorem --lang fr       # random French article
bun run lorem > out.txt       # pipe to a file (stdout stays clean)
bun run lorem --copy          # also copy to clipboard (-c works too)
```

- Text goes to **stdout**; status/errors go to **stderr**, so pipes stay clean.
- `--copy` uses `pbcopy` (macOS) / `xclip` (Linux) / `clip` (Windows). If none is
  available, the text still prints and a warning is written to stderr.
- On a network error: `Error: could not fetch article` on stderr, exit code 1.
