# Backend of the Shell plugin: reads the buttons from commands.json in the
# plugin's settings directory and runs a button's command with /bin/sh.
import asyncio
import json
import os

import decky

CONFIG = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "commands.json")
ICONS = os.path.join(decky.DECKY_PLUGIN_DIR, "icons.json")
TIMEOUT = 60  # seconds a command may run before it is killed


def read_config():
    with open(CONFIG, encoding="utf-8") as f:
        return json.load(f)


class Plugin:
    # The config, each command's "icon" (a Material Design Icons name)
    # replaced by its SVG path; an unknown name gives no icon.
    async def get_config(self):
        config = read_config()
        with open(ICONS, encoding="utf-8") as f:
            icons = json.load(f)
        for c in config["commands"]:
            c["icon"] = icons.get(c.get("icon", ""), "")
        return config

    # Runs the index-th entry's command: "command" for a button, "on",
    # "off" or "state" for a toggle. The frontend only reports failures.
    async def run(self, index: int, key: str = "command"):
        entry = read_config()["commands"][index]
        command = entry["toggle"][key] if "toggle" in entry else entry[key]
        decky.logger.info(f"run: {command}")
        proc = await asyncio.create_subprocess_shell(
            command,
            stdin=asyncio.subprocess.DEVNULL,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        try:
            out, _ = await asyncio.wait_for(proc.communicate(), TIMEOUT)
        except asyncio.TimeoutError:
            proc.kill()
            await proc.wait()
            return {"code": None, "output": f"timed out after {TIMEOUT} s"}
        output = out.decode(errors="replace").strip()
        decky.logger.info(f"exit {proc.returncode}: {output}")
        return {"code": proc.returncode, "output": output}
