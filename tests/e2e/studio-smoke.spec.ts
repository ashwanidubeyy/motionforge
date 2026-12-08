import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const specDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(specDir, "../..");
const milestoneV1Export = path.join(
  repoRoot,
  "examples/product-showcase/scene.v1-export.json",
);

const AUTOSAVE_KEY = "motionforge:scene-autosave";

async function clearStudioStorageOncePerTest(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const bootKey = "motionforge:e2e-cleared";
    if (window.sessionStorage.getItem(bootKey) === "1") {
      return;
    }
    window.localStorage.clear();
    window.sessionStorage.setItem(bootKey, "1");
  });
}

async function pressUndo(page: Page): Promise<void> {
  const modifier = process.platform === "darwin" ? "Meta" : "Control";
  await page.keyboard.press(`${modifier}+KeyZ`);
}

test.describe("Studio smoke", () => {
  test.beforeEach(async ({ page }) => {
    await clearStudioStorageOncePerTest(page);
  });

  test("does not expose the removed DEV hook", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("banner")).toContainText("MotionForge");
    const hasDevHook = await page.evaluate(
      () =>
        Object.prototype.hasOwnProperty.call(window, "__motionforgeDev") &&
        (window as { __motionforgeDev?: unknown }).__motionforgeDev !==
          undefined,
    );
    expect(hasDevHook).toBe(false);
  });

  test("add, select, undo, download, autosave reload, and Open JSON", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Add Cube" }).click();
    const cubeRow = page.getByRole("treeitem", { name: "Cube, box" });
    await expect(cubeRow).toBeVisible();

    await cubeRow.click();
    await expect(cubeRow).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Transform", { exact: true })).toBeVisible();

    await pressUndo(page);
    await expect(
      page.getByText("No objects yet. Use the toolbar to add a shape."),
    ).toBeVisible();

    const sceneFiles = page.getByRole("toolbar", { name: "Scene file" });

    const downloadPromise = page.waitForEvent("download");
    await sceneFiles.getByRole("button", { name: "Download JSON" }).click();
    const download = await downloadPromise;
    const downloadPath = await download.path();
    expect(downloadPath).not.toBeNull();
    if (downloadPath === null) {
      return;
    }
    const downloadedText = await readFile(downloadPath, "utf8");
    const downloaded = JSON.parse(downloadedText) as {
      schemaVersion?: number;
      objects?: Record<string, unknown>;
    };
    expect(downloaded.schemaVersion).toBe(2);
    expect(Object.keys(downloaded.objects ?? {}).length).toBe(0);

    await page.getByRole("button", { name: "Add Sphere" }).click();
    await expect(
      page.getByRole("treeitem", { name: "Sphere, sphere" }),
    ).toBeVisible();

    await page.waitForFunction(
      (key) => window.localStorage.getItem(key) !== null,
      AUTOSAVE_KEY,
    );

    await page.reload();
    await expect(
      page.getByRole("treeitem", { name: "Sphere, sphere" }),
    ).toBeVisible();

    const fileChooserPromise = page.waitForEvent("filechooser");
    await sceneFiles
      .locator('button:has-text("Open JSON")')
      .click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(milestoneV1Export);

    await expect(
      page.getByRole("treeitem", { name: "Cube, box" }),
    ).toBeVisible();
    await expect(
      page.getByRole("treeitem", { name: "Sphere, sphere" }),
    ).toBeVisible();
  });
});