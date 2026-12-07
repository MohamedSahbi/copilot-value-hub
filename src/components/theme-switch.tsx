import { Monitor, Moon, Sun } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { THEMES, isTheme, type Theme } from "@/lib/theme";

const LABEL: Record<Theme, string> = { system: "System", light: "Light", dark: "Dark" };
const ICON = { system: Monitor, light: Sun, dark: Moon } as const;

/** Light, dark or the system setting: light reads better on a big screen in a meeting room. */
export function ThemeSwitch({ value, onChange }: { value: Theme; onChange: (t: Theme) => void }) {
  return (
    <Select value={value} onValueChange={(v) => { if (isTheme(v)) onChange(v); }}>
      <SelectTrigger size="sm" aria-label="Theme" className="w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {THEMES.map((t) => {
          const Icon = ICON[t];
          return <SelectItem key={t} value={t}><Icon aria-hidden="true" />{LABEL[t]}</SelectItem>;
        })}
      </SelectContent>
    </Select>
  );
}
