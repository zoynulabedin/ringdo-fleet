import { useEffect, useState } from "react";
import { Icon } from "../components/icon";

const options = {
  system: { label: ["System", "সিস্টেম"], icon: "monitor" },
  light: { label: ["Light", "হালকা"], icon: "sun" },
  dark: { label: ["Dark", "গাঢ়"], icon: "moon" },
} as const;
type Appearance = keyof typeof options;

export function useFleetAppearance(enabled = true) {
  const [mode, setMode] = useState<Appearance>("system");
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    try {
      const stored = localStorage.getItem("ringdo-appearance");
      if (stored === "system" || stored === "light" || stored === "dark")
        setMode(stored);
    } catch {}
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [enabled]);
  function select(next: Appearance) {
    setMode(next);
    try {
      localStorage.setItem("ringdo-appearance", next);
    } catch {}
  }
  const theme = mode === "system" ? (systemDark ? "dark" : "light") : mode;
  return { mode, select, theme };
}

export function FleetAppearanceSelect({
  appearance,
  t,
}: {
  appearance: ReturnType<typeof useFleetAppearance>;
  t: (en: string, bn: string) => string;
}) {
  const name = t("Appearance", "থিম");
  return (
    <label className="fleet-icon appearance-select" title={name}>
      <Icon name={options[appearance.mode].icon} size={18} />
      <select
        aria-label={name}
        value={appearance.mode}
        onChange={(event) =>
          appearance.select(event.target.value as Appearance)
        }
      >
        {Object.entries(options).map(([key, item]) => (
          <option key={key} value={key}>
            {t(item.label[0], item.label[1])}
          </option>
        ))}
      </select>
    </label>
  );
}
