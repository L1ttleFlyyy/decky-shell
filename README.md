# decky-shell

A [Decky Loader](https://github.com/SteamDeckHomebrew/decky-loader) plugin
that adds its own tab to Steam's Quick Access Menu: a column of buttons, each
running a shell command. Needs Decky v4 or later (the `tabsHook` of
`@decky/api` 1.2, frontend API v3).

## Configuration

`~/homebrew/settings/decky-shell/commands.json` (Decky's settings directory
for the plugin), read again on every request from the tab:

```json
{
  "title": "Projector",
  "commands": [
    {"label": "Autofocus", "command": "bk-projector focus"},
    {"label": "Standby", "command": "bk-projector off"}
  ]
}
```

`title` heads the tab. Each command runs with `/bin/sh -c` as the user Decky
runs plugins as, stdin closed, killed after 60 s. Success is silent; a nonzero
exit or a timeout shows a toast with the last line of the output. Commands and
their output are logged in Decky's log for the plugin.

The plugin is also listed in Decky's own tab, with the same buttons.

## Build and release

`npm ci && npm run build` writes `dist/index.js`. To release, bump `version`
in `package.json`, then push a tag `v<version>`: the `release` workflow builds
and publishes `decky-shell.zip` (the `decky-shell/` directory Decky installs).
