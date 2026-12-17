# Backend of the Shell plugin: reads the buttons from commands.json in the
# plugin's settings directory and runs a button's command with /bin/sh.
import asyncio
import json
import os

import decky

CONFIG = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "commands.json")
TIMEOUT = 60  # seconds a command may run before it is killed


class Plugin:
    async def get_config(self):
        with open(CONFIG, encoding="utf-8") as f:
            return json.load(f)

    # Runs the index-th command; the frontend only reports failures.
    async def run(self, index: int):
        with open(CONFIG, encoding="utf-8") as f:
            command = json.load(f)["commands"][index]["command"]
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
