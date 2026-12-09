import type { SceneDocument } from "@motionforge/schema";
import {
  createNewCollection,
  deleteCollection,
  renameCollection,
} from "../actions/collection-edits";
import { reportSceneActionError } from "../actions/report-scene-action-error";
import { UI } from "../constants/ui";
import { HintedButton } from "./HintedButton";

function memberCount(document: SceneDocument, collectionId: string): number {
  let count = 0;
  for (const object of Object.values(document.objects)) {
    if (object.collectionId === collectionId) {
      count += 1;
    }
  }
  return count;
}

function CollectionRow({
  document,
  collectionId,
  name,
}: {
  document: SceneDocument;
  collectionId: string;
  name: string;
}) {
  const count = memberCount(document, collectionId);
  return (
    <li className="flex items-center gap-1 rounded px-1 py-0.5 text-sm text-editor-text">
      <span className="min-w-0 flex-1 truncate">
        {name}{" "}
        <span className="text-editor-muted">
          ({UI.hierarchy.collectionMemberCount(count)})
        </span>
      </span>
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text"
        aria-label={UI.hierarchy.collectionRename(name)}
        hint={UI.tips.hierarchy.collectionRename}
        onClick={() => {
          const next = window.prompt(UI.hierarchy.collectionRenamePrompt(name), name);
          if (next === null) {
            return;
          }
          reportSceneActionError(renameCollection(collectionId, next));
        }}
      >
        {UI.hierarchy.glyphs.rename}
      </HintedButton>
      <HintedButton
        type="button"
        className="rounded px-1 text-xs text-editor-muted hover:bg-editor-chrome hover:text-editor-text"
        aria-label={UI.hierarchy.collectionDelete(name)}
        hint={UI.tips.hierarchy.collectionDelete}
        onClick={() => {
          if (!window.confirm(UI.hierarchy.collectionDeleteConfirm(name))) {
            return;
          }
          reportSceneActionError(deleteCollection(collectionId));
        }}
      >
        {UI.hierarchy.glyphs.delete}
      </HintedButton>
    </li>
  );
}

export function HierarchyCollectionsSection({
  document,
}: {
  document: SceneDocument;
}) {
  const collections = Object.values(document.collections).sort((left, right) =>
    left.name.localeCompare(right.name),
  );
  return (
    <section aria-label={UI.hierarchy.sections.collections}>
      <div className="flex items-center justify-between px-3 pt-2">
        <h2 className="text-xs font-medium uppercase tracking-wide text-editor-muted">
          {UI.hierarchy.sections.collections}
        </h2>
        <HintedButton
          type="button"
          className="rounded bg-editor-chrome px-2 py-0.5 text-xs text-editor-text hover:bg-editor-chrome/80"
          hint={UI.tips.hierarchy.collectionNew}
          onClick={() => {
            reportSceneActionError(createNewCollection());
          }}
        >
          {UI.hierarchy.newCollection}
        </HintedButton>
      </div>
      {collections.length === 0 ? (
        <p className="px-3 py-2 text-sm text-editor-muted">
          {UI.hierarchy.collectionsEmpty}
        </p>
      ) : (
        <ul className="p-2">
          {collections.map((collection) => (
            <CollectionRow
              key={collection.id}
              document={document}
              collectionId={collection.id}
              name={collection.name}
            />
          ))}
        </ul>
      )}
    </section>
  );
}