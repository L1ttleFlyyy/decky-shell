import { ButtonItem, PanelSection, PanelSectionRow, ToggleField, staticClasses } from "@decky/ui";
import { callable, definePlugin, tabsHook, toaster, useQuickAccessVisible } from "@decky/api";
import { mdiRobotExcitedOutline } from "@mdi/js";
import { useEffect, useState } from "react";

interface Config {
  title: string;
  // icon: an SVG path, "" for none; toggle: a switch instead of a button
  commands: { label: string; icon: string; toggle?: object }[];
}
interface Result {
  code: number | null;
  output: string;
}

const getConfig = callable<[], Config>("get_config");
const run = callable<[index: number, key: string], Result>("run");
type Entry = Config["commands"][number];

function report(label: string, r: Result) {
  const last = r.output.split("\n").pop() ?? "";
  toaster.toast({
    title: `${label} failed`,
    body: r.code === null ? last : `exit ${r.code}${last ? `: ${last}` : ""}`,
  });
}

// A toggle's "state" command prints on or off; anything else (or a failure)
// leaves the switch disabled. Read whenever the Quick Access menu opens (the
// tab stays mounted while it is closed) and after every switch.
function Toggle({ entry, index }: { entry: Entry; index: number }) {
  const [on, setOn] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const refresh = async () => {
    const r = await run(index, "state");
    if (r.code === 0 && (r.output === "on" || r.output === "off")) setOn(r.output === "on");
    else {
      setOn(undefined);
      report(entry.label, r);
    }
  };
  const visible = useQuickAccessVisible();
  useEffect(() => {
    if (visible) refresh();
  }, [visible]);
  return (
    <ToggleField
      label={entry.label}
      icon={entry.icon ? <Icon path={entry.icon} /> : undefined}
      checked={on ?? false}
      disabled={on === undefined || busy}
      onChange={async (value) => {
        setBusy(true);
        const r = await run(index, value ? "on" : "off");
        if (r.code !== 0) report(entry.label, r);
        await refresh();
        setBusy(false);
      }}
    />
  );
}

// QAM tab id: Steam's own tabs are small numbers, Decky's is 999.
const TAB_ID = 4242;

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em">
    <path fill="currentColor" d={path} />
  </svg>
);

function useConfig(): [Config | undefined, string | undefined] {
  const [config, setConfig] = useState<Config>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    getConfig().then(setConfig, (e) => setError(String(e)));
  }, []);
  return [config, error];
}

// Our own tab, built like Decky's (its PluginView and TitleView): the tab
// title is left empty and the content draws a sticky title in Steam's title
// style, then the buttons 16px below.
function Tab() {
  const [config, error] = useConfig();
  return (
    <div style={{ display: "flex", flexDirection: "column", paddingBottom: "20px" }}>
      <div
        className={staticClasses.Title}
        style={{ display: "flex", paddingRight: "16px", position: "sticky", top: "0px" }}
      >
        {config?.title ?? "Shell"}
      </div>
      <div style={{ paddingTop: "16px" }}>
        <Buttons config={config} error={error} />
      </div>
    </div>
  );
}

// In Decky's own tab, which draws its title (the plugin's name) itself.
function DeckyContent() {
  const [config, error] = useConfig();
  return <Buttons config={config} error={error} />;
}

// Laid out like Decky's plugin list: icon on the left, label on the right.
function Buttons({ config, error }: { config?: Config; error?: string }) {
  if (error) return <PanelSection>{error}</PanelSection>;
  if (!config) return null;
  return (
    <PanelSection>
      {config.commands.map((c, i) => (
        <PanelSectionRow key={i}>
          {c.toggle ? (
            <Toggle entry={c} index={i} />
          ) : (
          <ButtonItem
            layout="below"
            onClick={async () => {
              const r = await run(i, "command");
              if (r.code !== 0) report(c.label, r);
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              {c.icon ? <Icon path={c.icon} /> : <div />}
              <div>{c.label}</div>
            </div>
          </ButtonItem>
          )}
        </PanelSectionRow>
      ))}
    </PanelSection>
  );
}

const robot = <Icon path={mdiRobotExcitedOutline} />;

export default definePlugin(() => {
  tabsHook.add({ id: TAB_ID, title: null, icon: robot, content: <Tab /> });
  return {
    name: "Shell",
    content: <DeckyContent />,
    icon: robot,
    onDismount() {
      tabsHook.removeById(TAB_ID);
    },
  };
});
