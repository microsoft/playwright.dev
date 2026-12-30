# playwright.dev

## Filing issues

If you see a problem on playwright.dev, please [file an issue here](https://github.com/microsoft/playwright/issues/new?template=documentation.yml).

## Development

This website is built using [Docusaurus](https://docusaurus.io/). Content is pulled from the microsoft/playwright repo, except for the [release notes](#release-notes).

### Setup the repo

```sh
npm install
```

### Roll docs

```sh
SRC_DIR=../playwright npm run roll
```

### Release notes

Release notes live in this repo, in a file for each version and language: `release-notes/1.66-js.md`, `release-notes/1.66-python.md`, `release-notes/1.66-java.md` and `release-notes/1.66-csharp.md`. Each file starts with its `## Version 1.66` heading, and the files of a language make its release notes page, newest version first. Images are in `release-notes/images`. The notes link to APIs and other docs pages the same way as the docs in the microsoft/playwright repo.

After changing the notes, regenerate their pages in the upcoming docs of all languages:

```sh
SRC_DIR=../playwright npm run release-notes
```

Stable docs get the changes with the next [stable roll](#stable-docs-rolling). A roll skips the files for versions newer than the Playwright in `SRC_DIR`, so the notes for the next release can land here before it ships.

To print the notes of one version as markdown for the GitHub release of a language (`js`, `python`, `java` or `csharp`):

```sh
SRC_DIR=../playwright node src/render_release_notes.js python 1.66
```

### Remove old release

```sh
node src/versions.js --delete 1.16
```

### Run dev server

```sh
npm run start-nodejs
```

> [!IMPORTANT]  
> The docs will start up in "current release" mode by default. To see the latest version of the docs (and likely your changes), visit `/next` or press shift 5 times.

See `package.json` for other languages (java, python, .NET).

### Run prod build and serve

```sh
npm run build
npm run serve
```

### Running this on Windows

To roll the docs in PowerShell, make sure you set the env variable correctly, i.e.:

```powershell
$env:SRC_DIR="C:\Users\user\src\playwright"; npm run roll
```

### Run end-to-end tests

#### Run on local machine

Run this on one terminal:

```sh
npm run start-nodejs
```

and this on another, it will automatically use the local docusaurus server:

```sh
npx playwright test nodejs
```

#### Run on different environment

You can set the `BASE_URL=https://playwright.dev` env var, otherwise `http://localhost:3000` gets used by default.

### Publishing Doc Changes After a Release

#### Stable docs rolling

1. Go to the [Release GitHub Actions workflow](https://github.com/microsoft/playwright.dev/actions/workflows/roll-stable.yml)
1. Execute it and wait for the PR [getting created](https://github.com/microsoft/playwright.dev/pulls). The PR will copy changes from the release branch in playwright repo, and the release notes from this repo.
2. Review the PR and merge it.
