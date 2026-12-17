import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui";
import { callable, definePlugin, tabsHook, toaster } from "@decky/api";
import { mdiRobotExcitedOutline } from "@mdi/js";
import { useEffect, useState } from "react";

interface Config {
  title: string;
  commands: { label: string; icon: string }[]; // icon: an SVG path, "" for none
}
interface Result {
  code: number | null;
  output: string;
}

const getConfig = callable<[], Config>("get_config");
const run = callable<[index: number], Result>("run");

// QAM tab id: Steam's own tabs are small numbers, Decky's is 999.
const TAB_ID = 4242;

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em">
    <path fill="currentColor" d={path} />
  </svg>
);

// Both the tab's title and its buttons read the config.
function useConfig(): [Config | undefined, string | undefined] {
  const [config, setConfig] = useState<Config>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    getConfig().then(setConfig, (e) => setError(String(e)));
  }, []);
  return [config, error];
}

function Title() {
  const [config] = useConfig();
  return <>{config?.title ?? "Shell"}</>;
}

// Laid out like Decky's plugin list: icon on the left, label on the right.
function Buttons() {
  const [config, error] = useConfig();
  if (error) return <PanelSection>{error}</PanelSection>;
  if (!config) return null;
  return (
    <PanelSection>
      {config.commands.map((c, i) => (
        <PanelSectionRow key={i}>
          <ButtonItem
            layout="below"
            onClick={async () => {
              const r = await run(i);
              if (r.code !== 0) {
                const last = r.output.split("\n").pop() ?? "";
                toaster.toast({
                  title: `${c.label} failed`,
                  body: r.code === null ? last : `exit ${r.code}${last ? `: ${last}` : ""}`,
                });
              }
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              {c.icon ? <Icon path={c.icon} /> : <div />}
              <div>{c.label}</div>
            </div>
          </ButtonItem>
        </PanelSectionRow>
      ))}
    </PanelSection>
  );
}

const robot = <Icon path={mdiRobotExcitedOutline} />;

export default definePlugin(() => {
  tabsHook.add({ id: TAB_ID, title: <Title />, icon: robot, content: <Buttons /> });
  return {
    name: "Shell",
    content: <Buttons />,
    icon: robot,
    onDismount() {
      tabsHook.removeById(TAB_ID);
    },
  };
});
