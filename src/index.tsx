import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui";
import { callable, definePlugin, tabsHook, toaster } from "@decky/api";
import { useEffect, useState } from "react";
import { FaTerminal } from "react-icons/fa";

interface Config {
  title: string;
  commands: { label: string; command: string }[];
}
interface Result {
  code: number | null;
  output: string;
}

const getConfig = callable<[], Config>("get_config");
const run = callable<[index: number], Result>("run");

// QAM tab id: Steam's own tabs are small numbers, Decky's is 999.
const TAB_ID = 4242;

function Buttons() {
  const [config, setConfig] = useState<Config>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    getConfig().then(setConfig, (e) => setError(String(e)));
  }, []);

  if (error) return <PanelSection title="Shell">{error}</PanelSection>;
  if (!config) return null;
  return (
    <PanelSection title={config.title}>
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
            {c.label}
          </ButtonItem>
        </PanelSectionRow>
      ))}
    </PanelSection>
  );
}

export default definePlugin(() => {
  tabsHook.add({ id: TAB_ID, title: "Shell", icon: <FaTerminal />, content: <Buttons /> });
  return {
    name: "Shell",
    content: <Buttons />,
    icon: <FaTerminal />,
    onDismount() {
      tabsHook.removeById(TAB_ID);
    },
  };
});
