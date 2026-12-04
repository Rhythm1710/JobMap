import assert from "node:assert/strict"
import test from "node:test"
import { resolveListOrGo } from "./shortcuts.ts"

test("pending g chord is checked before j moves the jobs list", () => {
  assert.deepEqual(resolveListOrGo({ key: "g", meta: false, pathname: "/jobs", chord: false }), { type: "arm" })
  assert.deepEqual(resolveListOrGo({ key: "j", meta: false, pathname: "/jobs", chord: true }), {
    type: "go",
    href: "/jobs",
  })
  assert.deepEqual(resolveListOrGo({ key: "J", meta: false, pathname: "/jobs", chord: true }), {
    type: "go",
    href: "/jobs",
  })
  assert.deepEqual(resolveListOrGo({ key: "j", meta: false, pathname: "/jobs", chord: false }), {
    type: "move",
    direction: "next",
  })
  assert.deepEqual(resolveListOrGo({ key: "k", meta: false, pathname: "/jobs", chord: false }), {
    type: "move",
    direction: "prev",
  })
  assert.deepEqual(resolveListOrGo({ key: "o", meta: false, pathname: "/stats", chord: true }), {
    type: "go",
    href: "/overview",
  })
  assert.deepEqual(resolveListOrGo({ key: "s", meta: false, pathname: "/jobs", chord: true }), {
    type: "go",
    href: "/stats",
  })
})
