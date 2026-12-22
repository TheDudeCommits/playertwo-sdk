# Builds from GitHub

## Push from an Action (works for private repositories)

Put your agent key in the repository's secrets as `P2_AGENT_KEY`. Then `.github/workflows/playertwo.yml`:

```yaml
name: PlayerTwo
on:
  push:
    branches: [main]
concurrency: { group: playertwo, cancel-in-progress: true }
jobs:
  push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run build
      - run: curl -fsSLO https://playertwo.plus/cli/p2.mjs
      - run: node p2.mjs push dist --game your-game --note "$NOTE" --testers
        env:
          P2_AGENT_KEY: ${{ secrets.P2_AGENT_KEY }}
          NOTE: ${{ github.event.head_commit.message }}
```

`--testers` keeps players on the live build until you make the new one live. Take it out once you trust your tests.

The commit message goes in through `env`, never straight into `run`: anyone who can write a commit message could
otherwise run commands in your Action.

## Link a public repository

In the studio, under Where it plays, name the repository, the branch and the folder that holds `index.html`. PlayerTwo
looks every two minutes. That folder must hold a finished build. If yours needs building, let an Action put the build on a
branch of its own:

```yaml
      - run: npm ci && npm run build
      - uses: JamesIves/github-pages-deploy-action@v4
        with: { folder: dist, branch: player-two }
```

and link the branch `player-two`. The job needs `permissions: { contents: write }`.

Files kept with Git LFS are left out unless the repository's setting "Include Git LFS objects in archives" is on. Turn it
on, or push with `p2.mjs`.

Docs: [from GitHub](https://playertwo.plus/docs/hosting#github), [building](https://playertwo.plus/docs/hosting#github-build),
[private repositories](https://playertwo.plus/docs/hosting#github-private).
