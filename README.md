# Ledge

A Git panel for macOS that lives on the edge of your screen. Collapsed, it is a
small tab with the repository, the branch and how many files changed. Hover the
edge or press **⌥⌘L** and it opens: follow what a coding agent is changing in
the terminal, review each diff, commit and push, without opening an IDE.

**Website:** [rubenrca.github.io/ledge-releases](https://rubenrca.github.io/ledge-releases/)

## Download

**[Download the latest version](https://github.com/rubenrca/ledge-releases/releases/latest)**,
open the DMG and drag Ledge to Applications. Ledge updates itself.

Needs macOS 26 or later and Git.

## What it does

- **Source Control:** stage and unstage files, commit (or amend), push, pull
  (fast-forward only) and fetch. Below the changes, the commits to push and to
  pull.
- **Files:** the repository's folders and files, with each file's Git status.
- **Branch:** the current branch against its base (`main`, `develop`…), since
  they split.
- **Graph:** the commit graph of every branch, or of the current one.
- **Pull Requests:** the repository's open pull requests on GitHub, with their
  review and checks; click one to open it in your browser. Needs the
  [GitHub CLI](https://cli.github.com), signed in.
- **Diff card:** click a file to see its changes beside the panel; stage it or
  open it in your editor from there.
- Follows the focused pane in [Rex](https://www.superlogical.com/rex), and
  fetches connected repositories in the background.
- **Menu bar:** the L in the menu bar shows the panel and hides or shows the
  tab, which slides into the edge of the screen.

This repository only holds Ledge's releases and its website (in `docs/`).
