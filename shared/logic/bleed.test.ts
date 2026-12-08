import { describe, expect, it } from "vitest";
import { bleedMargins } from "./bleed";

describe("bleedMargins", () => {
  it("centers while both sides have room", () => {
    expect(bleedMargins(200, { left: 300, right: 300 })).toEqual({ left: 100, right: 100 });
  });
  it("moves the rest to the side with room", () => {
    expect(bleedMargins(200, { left: 40, right: 300 })).toEqual({ left: 40, right: 160 });
    expect(bleedMargins(200, { left: 300, right: 40 })).toEqual({ left: 160, right: 40 });
  });
  it("stops at the pane edges", () => {
    expect(bleedMargins(1000, { left: 100, right: 150 })).toEqual({ left: 100, right: 150 });
  });
  it("adds nothing when nothing is wanted", () => {
    expect(bleedMargins(0, { left: 100, right: 100 })).toEqual({ left: 0, right: 0 });
  });
});
