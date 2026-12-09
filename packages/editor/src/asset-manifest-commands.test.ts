import { createDefaultScene } from "@motionforge/core";
import { describe, expect, it } from "vitest";
import { applyCommand } from "./apply-command.js";
import {
  createRemoveAssetManifestEntryCommand,
  createUpsertAssetManifestEntryCommand,
} from "./create-command.js";
import { createEditorHistory, execute } from "./history.js";

describe("asset manifest commands", () => {
  it("upserts and removes manifest entries with undo", () => {
    const history = createEditorHistory(createDefaultScene());
    const entry = {
      id: "texture-test",
      uri: "./assets/texture-test-albedo.png",
      kind: "texture" as const,
    };
    const upsert = createUpsertAssetManifestEntryCommand(
      history.document,
      entry,
    );
    expect(upsert.ok).toBe(true);
    if (!upsert.ok) {
      return;
    }
    const afterUpsert = execute(history, upsert.data);
    expect(afterUpsert.ok).toBe(true);
    if (!afterUpsert.ok) {
      return;
    }
    expect(
      afterUpsert.data.document.assetManifest.some(
        (manifestEntry) => manifestEntry.id === "texture-test",
      ),
    ).toBe(true);

    const remove = createRemoveAssetManifestEntryCommand(
      afterUpsert.data.document,
      "texture-test",
    );
    expect(remove.ok).toBe(true);
    if (!remove.ok) {
      return;
    }
    const afterRemove = execute(afterUpsert.data, remove.data);
    expect(afterRemove.ok).toBe(true);
    if (!afterRemove.ok) {
      return;
    }
    expect(afterRemove.data.document.assetManifest).toHaveLength(0);
  });

  it("applyCommand undo restores previous manifest entry", () => {
    let document = createDefaultScene();
    const entry = {
      id: "texture-replace",
      uri: "./assets/a.png",
      kind: "texture" as const,
    };
    const upsert = createUpsertAssetManifestEntryCommand(document, entry);
    expect(upsert.ok).toBe(true);
    if (!upsert.ok) {
      return;
    }
    const stamped = {
      ...upsert.data,
      updatedAt: { before: document.metadata.updatedAt, after: "2026-12-09T00:00:00.000Z" },
    };
    const applied = applyCommand(document, stamped, "do");
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    document = applied.data;
    const replaced = createUpsertAssetManifestEntryCommand(document, {
      ...entry,
      uri: "./assets/b.png",
    });
    expect(replaced.ok).toBe(true);
    if (!replaced.ok) {
      return;
    }
    const stampedReplace = {
      ...replaced.data,
      updatedAt: {
        before: document.metadata.updatedAt,
        after: "2026-12-09T00:00:01.000Z",
      },
    };
    const appliedReplace = applyCommand(document, stampedReplace, "do");
    expect(appliedReplace.ok).toBe(true);
    if (!appliedReplace.ok) {
      return;
    }
    const undone = applyCommand(appliedReplace.data, stampedReplace, "undo");
    expect(undone.ok).toBe(true);
    if (!undone.ok) {
      return;
    }
    expect(undone.data.assetManifest[0]?.uri).toBe("./assets/a.png");
  });
});