export type ListOrGo =
  | { type: "arm" }
  | { type: "go"; href: "/overview" | "/jobs" | "/stats" }
  | { type: "drop" }
  | { type: "move"; direction: "next" | "prev" }
  | { type: "open" }
  | { type: "pass" }

/**
 * `g` then `j` / `o` / `s` is a navigation chord. On /jobs the chord is
 * resolved before `j` and `k` move the list, so `g j` opens Jobs.
 */
export function resolveListOrGo(input: {
  key: string
  meta: boolean
  pathname: string
  chord: boolean
}): ListOrGo {
  if ((input.key === "g" || input.key === "G") && !input.meta) return { type: "arm" }
  if (input.chord && !input.meta) {
    const key = input.key.toLowerCase()
    if (key === "o") return { type: "go", href: "/overview" }
    if (key === "j") return { type: "go", href: "/jobs" }
    if (key === "s") return { type: "go", href: "/stats" }
    return { type: "drop" }
  }
  if (
    input.pathname === "/jobs" &&
    (input.key === "j" || input.key === "J" || input.key === "k" || input.key === "K")
  ) {
    return { type: "move", direction: input.key.toLowerCase() === "j" ? "next" : "prev" }
  }
  if (input.key === "Enter" && input.pathname === "/jobs") return { type: "open" }
  return { type: "pass" }
}
