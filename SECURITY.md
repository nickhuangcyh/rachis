# Security Policy

## Supported versions

Rachis is pre-1.0. Security fixes land on `main` and in the latest release only.

| Version | Supported |
| :--- | :---: |
| latest `0.x` | ✓ |
| older | ✗ |

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report privately through GitHub: go to the repository's **Security** tab → **Report a vulnerability** ([direct link](https://github.com/nickhuangcyh/rachis/security/advisories/new)).

Please include:

- what is affected (`rachis-tool.mjs` command, a skill's instructions, a template …);
- steps to reproduce, or a minimal repository that shows the problem;
- the impact you expect (e.g. command injection through a crafted file name, writing outside `--root`).

You should get an acknowledgement within 7 days. Once a fix is ready we will publish an advisory and credit you, unless you prefer to stay anonymous.

## Scope

`rachis-tool.mjs` runs locally, reads your repository and calls `git`. Issues where untrusted repository content (file names, spec frontmatter, WIP cards) can make it execute commands, or read or write outside the project root, are in scope. The behavior of the AI agent that loads the skills is outside this project's control.
