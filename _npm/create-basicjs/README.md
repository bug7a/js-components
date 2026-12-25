# create-basicjs

Create a project with [basic.js](https://bug7a.github.io/basic.js/) and OzdenUI, ready to build with AI tools.

```sh
npm create basicjs@latest my-app
cd my-app
node _basic/tools/serve.js
```

The project has everything in one folder: `index.htm`, your code in `app/`, and the library, components, examples and documents in `_basic/`. `AGENTS.md` and `CLAUDE.md` give the rules to AI coding tools, so you can open the folder in one and describe your app.

In the folder you are in: `npm create basicjs@latest .` (it must be empty, or hold only a `PLAN.md`, `.git` or the skill of an AI tool: `.claude/`, `.agents/`, `skills-lock.json`).

Or let your AI coding tool start it: the [OzdenUI skill](https://github.com/bug7a/ozdenui-skills) (`npx skills add bug7a/ozdenui-skills --skill ozdenui`) runs this command, asks a few questions and builds what you describe.

## Templates

```sh
npm create basicjs@latest my-shop -- --template shop     # shop, booking, coffee-shop, classic, starter (mobile apps), panel, forms
npm create basicjs@latest -- --list
```

A desktop app (Tauri 2: a basic.js page and a Rust side; it needs Rust and the Tauri CLI):

```sh
npm create basicjs@latest my-app -- --template tauri
cd my-app
cargo tauri dev
```

The app takes its name from the folder (`my-app`: My App, `com.example.my-app` in `src-tauri/tauri.conf.json`: write a domain or an account of yours there before the first release). The whole kit comes with it in `_basic/`, beside the app: a component is copied from there into `ui/comp/`, and `node _basic/tools/check.js` gives pictures of the page at the sizes of its window. Its documents: [OzdenUI for Tauri](https://bug7a.github.io/ozdenui-tauri-template/).

## Tools in a project

| Command | What it does |
| :--- | :--- |
| `node _basic/tools/check.js` | Opens the app in Chrome or Edge at a phone and a desktop width and lists errors, missing files, and things that leave the screen or are cut |
| `node _basic/tools/build.js` | Makes the ready site in `dist/`, without the files named in `.distignore` |
| `node _basic/tools/build.js --installable` | Once: the published app can be put on the home screen of a phone and opens with no internet. Every build after it keeps it so |
| `npx create-basicjs@latest update` | Replaces `_basic/` (a desktop app that has none gets it), and `AGENTS.md` when you did not change it (a changed one stays: the new one is written next to it as `AGENTS.new.md`) |

It needs Node.js 18 or newer. The app itself has no dependencies.

Documents: [Handbook](https://bug7a.github.io/basic.js-handbook/) · [Components](https://bug7a.github.io/js-components/)
