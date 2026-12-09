import type {
  MeshGeometry,
  SceneObject,
  Transform,
  Vec3,
} from "@motionforge/schema";
import { useCallback } from "react";
import {
  commitInspectorGeometry,
  commitInspectorTransform,
} from "../../actions/inspector-edits";
import { UI } from "../../constants/ui";
import {
  degreesToRadians,
  formatInspectorNumber,
  parseInspectorNumber,
  radiansToDisplayDegrees,
  rotationDegreesMatchDocument,
} from "../../inspector/angle-units";
import { usePlaybackStore } from "../../stores/playback-store";
import { useSceneStore } from "../../stores/scene-store";
import { InspectorMaterialSection } from "./InspectorMaterialSection";
import { InspectorRigidBodySection } from "./InspectorRigidBodySection";
import {
  geometryParamHint,
  transformAxisHint,
} from "../../inspector/field-hints";
import { useHintProps } from "../../hooks/use-hint-props";
import { objectIsLocked } from "../../scene/object-lock";
import { InspectorNumberField } from "./InspectorNumberField";
import { InspectorMeshEditSection } from "./InspectorMeshEditSection";
import { InspectorCollectionSection } from "./InspectorCollectionSection";
import { InspectorPivotSection } from "./InspectorPivotSection";
import { InspectorSection } from "./InspectorSection";

type Vec3Field = "position" | "rotation" | "scale";
type Axis = keyof Vec3;

function patchVec3(vector: Vec3, axis: Axis, value: number): Vec3 {
  if (vector[axis] === value) {
    return vector;
  }
  return { ...vector, [axis]: value };
}

function patchTransformComponent(
  transform: Transform,
  field: Vec3Field,
  axis: Axis,
  value: number,
): Transform {
  const nextComponent = patchVec3(transform[field], axis, value);
  if (nextComponent === transform[field]) {
    return transform;
  }
  return { ...transform, [field]: nextComponent };
}

function TransformFields({
  objectId,
  transform,
  objectLocked,
}: {
  objectId: string;
  transform: Transform;
  objectLocked: boolean;
}) {
  const playbackLocked = usePlaybackStore((state) => state.mode !== "editing");
  const transformLocked = playbackLocked || objectLocked;
  const commitAxis = useCallback(
    (field: Vec3Field, axis: Axis, documentValue: number, next: number) => {
      const value = field === "rotation" ? degreesToRadians(next) : next;
      if (field === "rotation") {
        if (rotationDegreesMatchDocument(next, documentValue)) {
          return;
        }
      } else if (value === documentValue) {
        return;
      }
      const patched = patchTransformComponent(transform, field, axis, value);
      commitInspectorTransform(objectId, patched);
    },
    [objectId, transform],
  );

  const vecFields: { field: Vec3Field; title: string }[] = [
    { field: "position", title: UI.inspector.position },
    { field: "rotation", title: UI.inspector.rotation },
    { field: "scale", title: UI.inspector.scale },
  ];

  return (
    <>
      {vecFields.map(({ field, title }) => (
        <div key={field} className="flex flex-col gap-2">
          <p className="text-xs text-editor-muted">{title}</p>
          {(["x", "y", "z"] as const).map((axis) => (
            <InspectorNumberField
              key={`${field}-${axis}`}
              disabled={transformLocked}
              label={axis.toUpperCase()}
              hint={transformAxisHint(field, axis)}
              documentValue={transform[field][axis]}
              formatDocumentValue={
                field === "rotation"
                  ? radiansToDisplayDegrees
                  : formatInspectorNumber
              }
              parseInput={parseInspectorNumber}
              valuesMatchDocument={
                field === "rotation"
                  ? rotationDegreesMatchDocument
                  : (parsed, documentValue) => parsed === documentValue
              }
              onCommit={(parsed) => {
                commitAxis(field, axis, transform[field][axis], parsed);
              }}
            />
          ))}
        </div>
      ))}
    </>
  );
}

function geometryFieldLabels(
  geometry: MeshGeometry,
): { key: string; label: string }[] {
  switch (geometry.type) {
    case "box":
      return [
        { key: "width", label: UI.inspector.geometry.width },
        { key: "height", label: UI.inspector.geometry.height },
        { key: "depth", label: UI.inspector.geometry.depth },
      ];
    case "sphere":
      return [{ key: "radius", label: UI.inspector.geometry.radius }];
    case "plane":
      return [
        { key: "width", label: UI.inspector.geometry.width },
        { key: "height", label: UI.inspector.geometry.height },
      ];
    case "cylinder":
      return [
        { key: "radiusTop", label: UI.inspector.geometry.radiusTop },
        { key: "radiusBottom", label: UI.inspector.geometry.radiusBottom },
        { key: "height", label: UI.inspector.geometry.height },
        { key: "radialSegments", label: UI.inspector.geometry.radialSegments },
        { key: "heightSegments", label: UI.inspector.geometry.heightSegments },
      ];
    case "torus":
      return [
        { key: "radius", label: UI.inspector.geometry.radius },
        { key: "tube", label: UI.inspector.geometry.tube },
        { key: "radialSegments", label: UI.inspector.geometry.radialSegments },
        { key: "tubularSegments", label: UI.inspector.geometry.tubularSegments },
      ];
    case "cone":
      return [
        { key: "radius", label: UI.inspector.geometry.radius },
        { key: "height", label: UI.inspector.geometry.height },
        { key: "radialSegments", label: UI.inspector.geometry.radialSegments },
        { key: "heightSegments", label: UI.inspector.geometry.heightSegments },
      ];
    case "capsule":
      return [
        { key: "radius", label: UI.inspector.geometry.radius },
        { key: "length", label: UI.inspector.geometry.length },
        { key: "capSegments", label: UI.inspector.geometry.capSegments },
        { key: "radialSegments", label: UI.inspector.geometry.radialSegments },
      ];
    case "buffer":
      return [];
    default: {
      const unreachable: never = geometry;
      void unreachable;
      return [];
    }
  }
}

function readGeometryField(geometry: MeshGeometry, key: string): number | null {
  if (key in geometry && key !== "type") {
    const value = geometry[key as keyof MeshGeometry];
    if (typeof value === "number") {
      return value;
    }
  }
  return null;
}

function patchGeometryField(
  geometry: MeshGeometry,
  key: string,
  value: number,
): MeshGeometry {
  switch (geometry.type) {
    case "box":
      if (key === "width" || key === "height" || key === "depth") {
        return { ...geometry, [key]: value };
      }
      return geometry;
    case "sphere":
      if (key === "radius") {
        return { ...geometry, radius: value };
      }
      return geometry;
    case "plane":
      if (key === "width" || key === "height") {
        return { ...geometry, [key]: value };
      }
      return geometry;
    case "cylinder":
      if (
        key === "radiusTop" ||
        key === "radiusBottom" ||
        key === "height" ||
        key === "radialSegments" ||
        key === "heightSegments"
      ) {
        const rounded =
          key === "radialSegments" || key === "heightSegments"
            ? Math.round(value)
            : value;
        return { ...geometry, [key]: rounded };
      }
      return geometry;
    case "torus":
      if (
        key === "radius" ||
        key === "tube" ||
        key === "radialSegments" ||
        key === "tubularSegments"
      ) {
        const rounded =
          key === "radialSegments" || key === "tubularSegments"
            ? Math.round(value)
            : value;
        return { ...geometry, [key]: rounded };
      }
      return geometry;
    case "cone":
      if (
        key === "radius" ||
        key === "height" ||
        key === "radialSegments" ||
        key === "heightSegments"
      ) {
        const rounded =
          key === "radialSegments" || key === "heightSegments"
            ? Math.round(value)
            : value;
        return { ...geometry, [key]: rounded };
      }
      return geometry;
    case "capsule":
      if (
        key === "radius" ||
        key === "length" ||
        key === "capSegments" ||
        key === "radialSegments"
      ) {
        const rounded =
          key === "capSegments" || key === "radialSegments"
            ? Math.round(value)
            : value;
        return { ...geometry, [key]: rounded };
      }
      return geometry;
    case "buffer":
      return geometry;
    default: {
      const unreachable: never = geometry;
      return unreachable;
    }
  }
}

function GeometryFields({
  objectId,
  geometry,
}: {
  objectId: string;
  geometry: MeshGeometry;
}) {
  const fields = geometryFieldLabels(geometry);
  const typeHint = useHintProps(UI.tips.inspector.geometryType);
  const vertexCount =
    geometry.type === "buffer" ? Math.floor(geometry.positions.length / 3) : 0;
  return (
    <>
      <p className="text-xs text-editor-muted" {...typeHint}>
        {UI.inspector.geometry.typeLabel(geometry.type)}
      </p>
      {geometry.type === "buffer" ? (
        <p className="text-xs text-editor-muted">
          {UI.inspector.geometry.vertexCount(vertexCount)}
        </p>
      ) : null}
      {fields.map(({ key, label }) => {
        const documentValue = readGeometryField(geometry, key);
        if (documentValue === null) {
          return null;
        }
        return (
          <InspectorNumberField
            key={key}
            label={label}
            hint={geometryParamHint(key)}
            documentValue={documentValue}
            formatDocumentValue={formatInspectorNumber}
            parseInput={parseInspectorNumber}
            valuesMatchDocument={(parsed, docValue) => parsed === docValue}
            onCommit={(parsed) => {
              const next = patchGeometryField(geometry, key, parsed);
              commitInspectorGeometry(objectId, next);
            }}
          />
        );
      })}
    </>
  );
}

export function InspectorObjectPanel({
  objectId,
  object,
}: {
  objectId: string;
  object: SceneObject;
}) {
  const document = useSceneStore((state) => state.document);
  const nameHint = useHintProps(UI.tips.inspector.objectName);
  return (
    <div aria-label={UI.inspector.panelLabel}>
      <InspectorSection title={UI.inspector.transformSection}>
        <p className="text-sm text-editor-text" {...nameHint}>
          {object.name}
        </p>
        <TransformFields
          objectId={objectId}
          transform={object.transform}
          objectLocked={objectIsLocked(object)}
        />
      </InspectorSection>
      <InspectorCollectionSection
        objectId={objectId}
        collectionId={object.collectionId ?? null}
        objectLocked={objectIsLocked(object)}
      />
      {object.type === "mesh" ? (
        <InspectorMeshEditSection objectId={objectId} />
      ) : null}
      {object.type === "mesh" ? (
        <InspectorPivotSection
          objectId={objectId}
          objectLocked={objectIsLocked(object)}
        />
      ) : null}
      {object.type === "mesh" ? (
        <InspectorSection title={UI.inspector.geometrySection}>
          <GeometryFields objectId={objectId} geometry={object.geometry} />
        </InspectorSection>
      ) : null}
      {object.type === "mesh" ? (
        <InspectorMaterialSection
          objectId={objectId}
          materialId={object.materialId}
          document={document}
        />
      ) : null}
      {object.type === "mesh" ? (
        <InspectorRigidBodySection objectId={objectId} object={object} />
      ) : null}
    </div>
  );
}