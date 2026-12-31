// One binding per action. The toolbar, tooltips and key handler read this table.
export const keys = {
  view: "V",
  Character: "C",
  Map: "M",
  Settings: "K",
  restart: "R",
} as const;
export function matches(code: string, action: keyof typeof keys) {
  return code === "Key" + keys[action];
}
