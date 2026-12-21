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
    {"label": "Turn off Projector", "icon": "power-standby", "command": "bk-projector off"},
    {"label": "Auto Focus", "icon": "image-filter-center-focus", "command": "bk-projector focus"}
  ]
}
```

`title` heads the tab. Each button shows its `label` on the right and, on the
left, `icon`: the name of a [Material Design Icon](https://pictogrammers.com/library/mdi/)
(optional; an unknown name shows none). Each command runs with `/bin/sh -c` as the user Decky
runs plugins as, stdin closed, killed after 60 s. Success is silent; a nonzero
exit or a timeout shows a toast with the last line of the output. Commands and
their output are logged in Decky's log for the plugin.

An entry with `toggle` instead of `command` is a switch:

```json
{"label": "Keep Projector On", "icon": "coffee",
 "toggle": {"on": "bk-projector block", "off": "bk-projector unblock", "state": "bk-projector blocked"}}
```

`state` prints `on` or `off`; it is run when the tab is shown and after every
switch, and anything else (or a failure) leaves the switch disabled, with a
toast. Switching runs `on` or `off`, with the same rules as a button's command.

The plugin is also listed in Decky's own tab, with the same buttons.

## Icons

The tab icon and the button icons are Material Design Icons by
[Pictogrammers](https://pictogrammers.com/), Apache License 2.0 (see
`LICENSE-MDI`). The build writes all of them, name to SVG path, into
`icons.json`; the backend sends the frontend only the ones the config names.

## Build and release

`npm ci && npm run build` writes `icons.json` and `dist/index.js`. To release, bump `version`
in `package.json`, then push a tag `v<version>`: the `release` workflow builds
and publishes `decky-shell.zip` (the `decky-shell/` directory Decky installs).
