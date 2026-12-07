import { describe, expect, it, vi } from "vitest";
import {
  refreshSelectionOutline,
  registerSelectionOutlineRefresh,
  unregisterSelectionOutlineRegistry,
} from "./selection-outline-registry";

describe("selection outline registry", () => {
  it("calls the registered refresh handler", () => {
    const handler = vi.fn();
    registerSelectionOutlineRefresh(handler);
    refreshSelectionOutline();
    expect(handler).toHaveBeenCalledTimes(1);
    unregisterSelectionOutlineRegistry();
  });
});