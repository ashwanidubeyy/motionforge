export const UI = {
  appName: "MotionForge",
  topBar: {
    projectNameLabel: "Project name",
    unsavedChanges: "Unsaved changes",
    instructionsOn: "Tips on",
    instructionsOff: "Tips off",
  },
  tips: {
    topBar: {
      projectName:
        "Scene title saved in the JSON. Appears in export and browser tab when hosted.",
      instructionsToggle:
        "Show or hide hover tips on every control (Vis, Del, X/Y/Z fields, timeline, etc.) and (i) help icons.",
      sceneMenu: "Download, export, open, or reset the scene document.",
    },
    sceneFiles: {
      downloadJson: "Save the current scene as a JSON file on your computer.",
      exportBundle:
        "Build a standalone folder with scene JSON, assets, and a small runtime player.",
      openJson: "Replace the editor contents from a scene JSON file.",
      newScene: "Discard the current document and start from the default empty scene.",
    },
    toolbar: {
      addMenu: "Add a primitive mesh or a point/spot light to the scene.",
      addSphere: "Insert a sphere mesh at the scene origin.",
      addCube: "Insert a box mesh at the scene origin.",
      addPlane: "Insert a ground plane at the scene origin.",
      addCylinder: "Insert a cylinder mesh at the scene origin.",
      addTorus: "Insert a torus mesh at the scene origin.",
      addCone: "Insert a cone mesh at the scene origin.",
      addCapsule: "Insert a capsule mesh at the scene origin.",
      addPointLight: "Add an omnidirectional light you can move in the hierarchy.",
      addSpotLight: "Add a spotlight with position and cone angle.",
      interactionPreview:
        "Run interaction rules, physics, and bloom like the exported player.",
      editMode: "Return to editing layout, keyframes, and inspector values.",
      translate: "Move the selected object with the viewport gizmo (G).",
      rotate: "Rotate the selected object with the viewport gizmo (R).",
      scale: "Scale the selected object with the viewport gizmo (S).",
      transformSpaceWorld:
        "Move, rotate, and scale along world axes (viewport gizmo).",
      transformSpaceLocal:
        "Move, rotate, and scale along the object's local axes.",
      snapToGrid:
        "While Move is active, snap translation to the editor grid (0.5 unit cells) on release.",
      snapToObjects:
        "While Move is active, snap each world axis to another object's origin within 0.5 units on release.",
      transformArrows:
        "Arrow keys nudge the selection: Move / Rotate / Scale follow the toolbar mode. XZ on arrows; hold Alt with Up/Down for Y. Diagonals use two arrows together. Shift = larger move step.",
      meshEdit:
        "Edit mesh geometry on the selected mesh (Tab). Surfaces draw double-sided while editing. Use Vertex, Edge, or Face mode. Cmd/Ctrl+click to multi-select. Arrow keys nudge selected vertices in Vertex mode + Move. Object gizmo is hidden while editing.",
      meshEditVertex:
        "Select vertices (shortcut 1). Cmd/Ctrl+click to add or remove.",
      meshEditEdge:
        "Select edges (shortcut 2). Click near an edge in the viewport.",
      meshEditFace:
        "Select faces (shortcut 3). Click a triangle on the mesh surface.",
      viewportMultiSelect:
        "Cmd/Ctrl+click objects in the viewport to add or remove them from the selection (same as hierarchy).",
    },
    hierarchy: {
      visibility: "Vis — Show or hide this object in the edit viewport.",
      rename: "Ren — Rename; updates hierarchy and export.",
      reparent: "Par — Pick a new parent in the tree or use Move to scene root.",
      delete: "Del — Remove from the scene (undo with Ctrl+Z / Cmd+Z).",
      selectRow: "Select this object for the inspector and viewport gizmo.",
      selectLight: "Select this light to edit color and intensity.",
      selectCamera: "Select this camera to edit lens and view.",
      groupSelection:
        "Group the selected objects under a new empty parent. Select two rows with Cmd/Ctrl+click first.",
      lock: "Lock — Prevent gizmo and inspector transform edits (saved in the scene JSON).",
      ungroupSelection: "Ungroup: children keep local transforms; empty group is removed.",
      duplicateSelection:
        "Duplicate the selection (subtrees included) with a slight offset.",
      alignMenu:
        "Align origins to the same world X/Y/Z, or distribute evenly between the furthest pair on an axis.",
      alignXMin: "Align world X to the leftmost selected origin.",
      alignXCenter: "Align world X to the horizontal center of the selection.",
      alignXMax: "Align world X to the rightmost selected origin.",
      alignYMin: "Align world Y to the lowest selected origin.",
      alignYCenter: "Align world Y to the vertical center of the selection.",
      alignYMax: "Align world Y to the highest selected origin.",
      alignZMin: "Align world Z to the nearest selected origin.",
      alignZCenter: "Align world Z to the depth center of the selection.",
      alignZMax: "Align world Z to the farthest selected origin.",
      distributeX: "Space selected origins evenly along world X.",
      distributeY: "Space selected origins evenly along world Y.",
      distributeZ: "Space selected origins evenly along world Z.",
      moveToRoot: "Finish reparent by placing the object at scene root.",
      cancelReparent: "Cancel reparent mode.",
      collectionNew: "Create a named collection tag for organizing objects.",
      collectionRename: "Rename this collection.",
      collectionDelete: "Delete the collection tag (objects are not removed).",
    },
    inspector: {
      objectName: "Display name in hierarchy and exported scene JSON.",
      geometryType: "Primitive shape for this mesh (read-only type label).",
      transform: {
        positionX: "Position X in world units (right is positive).",
        positionY: "Position Y in world units (up is positive).",
        positionZ: "Position Z in world units (toward camera default is positive).",
        rotationX: "Rotation around X in degrees (pitch).",
        rotationY: "Rotation around Y in degrees (yaw).",
        rotationZ: "Rotation around Z in degrees (roll).",
        scaleX: "Scale factor on X (1 = default size).",
        scaleY: "Scale factor on Y (1 = default size).",
        scaleZ: "Scale factor on Z (1 = default size).",
      },
      pivot: {
        origin:
          "Place the move gizmo at the object origin (stored pivot offset cleared).",
        center:
          "Place the move gizmo at the mesh bounding-box center (local space).",
      },
      geometry: {
        width: "Mesh width in scene units.",
        height: "Mesh height in scene units.",
        depth: "Mesh depth in scene units (box).",
        radius: "Sphere or torus outer radius.",
        radiusTop: "Cylinder top radius.",
        radiusBottom: "Cylinder bottom radius.",
        radialSegments: "Smoothness around the circumference (integer).",
        heightSegments: "Vertical subdivisions on a cylinder (integer).",
        tube: "Torus tube thickness.",
        tubularSegments: "Torus segments along the ring (integer).",
        length: "Capsule cylinder length between end caps.",
        capSegments: "Capsule hemisphere subdivisions (integer).",
      },
      material: {
        assign: "Which material asset this mesh uses (shared or unique).",
        color: "Diffuse base color (#RRGGBB).",
        colorPicker: "Pick a diffuse color with the system color dialog.",
        emissive: "Emissive color added on top of lighting.",
        emissiveIntensity: "Brightness multiplier for emissive color.",
        roughness: "0 = mirror-like, 1 = fully rough.",
        metalness: "0 = dielectric, 1 = metal.",
        opacity: "Material transparency (0–1).",
        textureBaseMap: "Image for diffuse / base color (sRGB).",
        textureRoughnessMap: "Grayscale roughness map (linear).",
        textureMetalnessMap:
          "Grayscale only (white = metal). A color photo here makes the surface look flat gray without HDRI.",
        textureNormalMap: "Tangent-space normal map (linear).",
      },
      light: {
        color: "Light color tint (#RRGGBB).",
        intensity: "Brightness multiplier for this light.",
        distance: "Point/spot falloff distance (0 = no limit).",
        decay: "How quickly light fades with distance.",
        angleDegrees: "Spot cone outer angle in degrees.",
        penumbra: "Spot edge softness between 0 and 1.",
      },
      vec3: {
        lightPositionX: "Light position X in world units.",
        lightPositionY: "Light position Y (height).",
        lightPositionZ: "Light position Z in world units.",
        lightTargetX: "Spot/directional target X (look-at point).",
        lightTargetY: "Spot/directional target Y.",
        lightTargetZ: "Spot/directional target Z.",
        cameraPositionX: "Camera position X in world units.",
        cameraPositionY: "Camera position Y (height).",
        cameraPositionZ: "Camera position Z in world units.",
        cameraTargetX: "Camera look-at target X.",
        cameraTargetY: "Camera look-at target Y.",
        cameraTargetZ: "Camera look-at target Z.",
        gravityX: "Gravity acceleration on X.",
        gravityY: "Gravity acceleration on Y (negative pulls down).",
        gravityZ: "Gravity acceleration on Z.",
      },
      camera: {
        fov: "Vertical field of view in degrees (perspective).",
        near: "Nearest distance drawn (small, > 0).",
        far: "Farthest distance drawn.",
        setActive: "Use this camera for viewport framing and export.",
      },
      scene: {
        background: "Clear color behind the 3D scene (#RRGGBB).",
        shadows:
          "Directional and spot lights cast shadows on meshes and the viewport ground (editor helper; not exported).",
        exposure:
          "ACES tone mapping exposure (higher = brighter). Default export preset.",
        environmentMap:
          "Equirectangular HDRI for image-based lighting and reflections.",
      },
      physics: {
        bodyType:
          "Rigid body: none, fixed, dynamic, or kinematic (preview only).",
        collider: "Collision shape used in interaction preview physics.",
        simulation:
          "Enable Rapier physics simulation in interaction preview.",
        gravity: "Scene gravity acceleration (negative Y is common).",
      },
      bloom: {
        enabled: "Glow on bright pixels in interaction preview.",
        strength: "Bloom intensity multiplier.",
        threshold: "Brightness required before bloom contributes.",
        radius: "Blur spread of the bloom effect.",
      },
    },
    interactions: {
      addRule: "Create a click, scroll, or load rule that runs actions in preview.",
      deleteRule: "Remove this interaction rule from the document.",
      ruleEnabled: "When checked, this rule runs in interaction preview.",
      ruleName: "Label for this rule in the interactions list.",
    },
    timeline: {
      clipSelect: "Switch which animation clip you are editing or previewing.",
      clipName: "Rename the active clip (shown in the list and export).",
      createClip: "Add another animation clip to this scene.",
      deleteClip: "Remove the active clip and its tracks (keeps at least one).",
      addKeyframe:
        "Store the selected object's transform at the playhead on position, rotation, and scale tracks.",
      play: "Preview the active clip from the playhead in the viewport.",
      pause: "Pause preview and keep objects at the current frame.",
      stop: "Leave preview and restore objects to their rest pose.",
      playbackSpeed: "Slow down or speed up clip preview playback.",
      duration: "Clip length in seconds for playback and keyframe range.",
      loop: "Once stops at the end; Repeat loops during preview.",
      keyframeDiamond: "Click to delete this keyframe at the shown time.",
      scrubber: "Drag to move the playhead and preview the clip pose.",
    },
    layout: {
      resizeLeftPanel:
        "Drag to change width of the hierarchy and interactions column.",
      resizeRightPanel: "Drag to change width of the inspector column.",
    },
  },
  layout: {
    resizeLeftPanel: "Resize hierarchy panel",
    resizeRightPanel: "Resize inspector panel",
  },
  sceneFiles: {
    toolbarLabel: "Scene file",
    menuLabel: "Scene",
    downloadJson: "Download JSON",
    exportBundle: "Export bundle",
    exportInProgress: "Exporting standalone bundle…",
    exportSucceeded: "Standalone bundle downloaded.",
    exportFailed: "Export failed",
    openJson: "Open JSON",
    newScene: "New scene",
  },
  panels: {
    hierarchy: "Hierarchy",
    viewport: "Viewport (M1.11)",
    inspector: "Inspector",
    timeline: "Timeline",
    interactions: "Interactions",
  },
  help: {
    icon: "i",
    showTip: "What is this?",
    scenePhysics:
      "Rapier simulation runs only in Interaction preview (not Edit mode). Affects mesh objects with a rigid body in the Inspector. Imported models (GLB) and groups without colliders are not simulated yet.",
    bloom:
      "Glow on bright pixels. Visible only in Interaction preview when bloom is enabled here. Does not affect the Edit-mode viewport or timeline scrub.",
    rigidBody:
      "Optional per mesh. Requires scene Physics enabled and Interaction preview. Box/sphere colliders only; mesh collider uses an axis-aligned bounding box.",
    interactions:
      "Rules run only in Interaction preview. Click the duck (not empty space). playClip restarts from the beginning when the clip already finished.",
    interactionPreview:
      "Test clicks, scroll, physics, and bloom as in export. Edit mode is for layout, keyframes, and inspector edits.",
    timeline:
      "Keyframes animate selected objects in the active clip. Playback here is for authoring; use Interaction preview to test click rules.",
    animationClip:
      "Loop Once stops at the end; click play again or use a click rule to replay from the start.",
  },
  interactions: {
    panelTitle: "Interaction rules",
    addRule: "Add interaction rule",
    empty: "No interaction rules yet.",
    defaultRuleName: "New rule",
    ruleName: "Rule name",
    enabled: "Enabled",
    deleteRule: "Delete rule",
    triggerLabel: (kind: string) => `Trigger: ${kind}`,
    actionSummary: (actions: { kind: string }[]) =>
      `Actions: ${actions.map((action) => action.kind).join(", ")}`,
  },
  timeline: {
    panelTitle: "Animation",
    noClips: "No clips",
    createClip: "New clip",
    deleteClip: "Delete clip",
    addKeyframe: "Add keyframe",
    cannotDeleteLastClip: "Create another clip before deleting the only one.",
    duplicateClipNamesHint:
      "Several clips share the same name; pick Clip (1), Clip (2), … or delete extras.",
    playNeedsKeyframes:
      "Add keyframes on a selected mesh or group in this clip first.",
    noTracksHint:
      "No tracks yet. Select an object in the hierarchy, then Add keyframe.",
    scrubPreviewHint:
      "Scrub the timeline to preview this clip on the viewport; Stop returns everything to rest pose.",
    play: "Play",
    pause: "Pause",
    stop: "Stop",
    empty: "Create a clip to author keyframes.",
    duration: "Duration (s)",
    loop: "Loop",
    clipName: "Clip name",
    loopNone: "Once",
    loopRepeat: "Repeat",
    keyframeAt: (time: number) => `Keyframe at ${time.toFixed(2)}s`,
    easingOptions: [
      { value: "linear", label: "Linear" },
      { value: "easeInQuad", label: "Ease in quad" },
      { value: "easeOutQuad", label: "Ease out quad" },
      { value: "easeInOutQuad", label: "Ease in-out quad" },
      { value: "easeInCubic", label: "Ease in cubic" },
      { value: "easeOutCubic", label: "Ease out cubic" },
      { value: "easeInOutCubic", label: "Ease in-out cubic" },
      { value: "hold", label: "Hold" },
    ],
  },
  inspector: {
    panelLabel: "Object inspector",
    lightPanelLabel: "Light inspector",
    cameraPanelLabel: "Camera inspector",
    emptySelection: "Select an object, light, or camera to edit properties.",
    missingObject: "The selected object is no longer in the scene.",
    missingLight: "The selected light is no longer in the scene.",
    missingCamera: "The selected camera is no longer in the scene.",
    transformSection: "Transform",
    collectionSection: "Collection",
    collectionLabel: "Collection tag",
    collectionNone: "None",
    pivotSection: "Pivot",
    pivotOrigin: "Origin",
    pivotCenter: "Center",
    meshEditSection: "Mesh edit",
    meshEditModeLabel: (mode: "vertex" | "edge" | "face") => {
      if (mode === "edge") {
        return "Edge selection. Delete removes triangles on the selected edges.";
      }
      if (mode === "face") {
        return "Face selection. Extrude or Delete in this panel, or press E / Backspace.";
      }
      return "Vertex selection. Drag the move gizmo (toolbar Move) or use arrow keys. Delete removes incident triangles.";
    },
    meshEditExtrude: "Extrude faces",
    meshEditDelete: "Delete selection",
    meshEditSelectionCount: (
      mode: "vertex" | "edge" | "face",
      count: number,
    ) => {
      if (mode === "edge") {
        return `${count} edge${count === 1 ? "" : "s"} selected`;
      }
      if (mode === "face") {
        return `${count} face${count === 1 ? "" : "s"} selected`;
      }
      return `${count} vertex${count === 1 ? "" : "es"} selected`;
    },
    geometrySection: "Geometry",
    materialSection: "Material",
    lightSection: "Light",
    cameraSection: "Camera",
    sceneSection: "Scene",
    sharedMaterialHint:
      "Meshes can share one material (for example Default). Edits here apply only to the selected object—a private copy is created automatically when needed.",
    materialAssignment: "Material",
    setActiveCamera: "Set as active camera",
    cameraActive: "Active render camera",
    position: "Position",
    rotation: "Rotation (degrees)",
    scale: "Scale",
    lightTypeLabel: (type: string) => `Type: ${type}`,
    material: {
      color: "Color",
      emissive: "Emissive",
      emissiveIntensity: "Emissive intensity",
      roughness: "Roughness",
      metalness: "Metalness",
      opacity: "Opacity",
      baseMap: "Base color map",
      roughnessMap: "Roughness map",
      metalnessMap: "Metalness map",
      normalMap: "Normal map",
    },
    textureMapUpload: "Upload",
    textureMapClear: "Clear",
    textureMapAccept: "image/png,image/jpeg,image/webp",
    light: {
      color: "Color",
      intensity: "Intensity",
      position: "Position",
      target: "Target",
      distance: "Distance",
      decay: "Decay",
      angleDegrees: "Angle (degrees)",
      penumbra: "Penumbra",
    },
    camera: {
      fov: "FOV",
      near: "Near",
      far: "Far",
      position: "Position",
      target: "Target",
    },
    scene: {
      background: "Background",
      shadows: "Shadows",
      exposure: "Exposure (ACES)",
      environmentMap: "HDRI environment",
    },
    physicsSection: "Rigid body",
    scenePhysicsSection: "Physics",
    bloomSection: "Bloom",
    rigidBody: {
      type: "Body type",
      none: "None",
      fixed: "Fixed",
      dynamic: "Dynamic",
      kinematic: "Kinematic",
      collider: "Collider",
      colliderBox: "Box",
      colliderSphere: "Sphere",
      colliderMesh: "Mesh (AABB)",
    },
    scenePhysics: {
      enabled: "Simulation enabled",
      gravity: "Gravity",
    },
    bloom: {
      enabled: "Bloom enabled",
      strength: "Strength",
      threshold: "Threshold",
      radius: "Radius",
    },
    geometry: {
      typeLabel: (type: string) => `Type: ${type}`,
      vertexCount: (count: number) =>
        `${String(count)} vertices (editable in mesh edit)`,
      width: "Width",
      height: "Height",
      depth: "Depth",
      radius: "Radius",
      length: "Length",
      capSegments: "Cap segments",
      radiusTop: "Radius top",
      radiusBottom: "Radius bottom",
      radialSegments: "Radial segments",
      heightSegments: "Height segments",
      tube: "Tube",
      tubularSegments: "Tubular segments",
    },
  },
  autosave: {
    corruptRestoredDefault:
      "Saved scene data was invalid and was moved aside. Showing the default scene.",
    quotaExceeded:
      "Could not save the scene (browser storage is full). Your last good save is still on disk.",
    dismiss: "Dismiss",
  },
  viewport: {
    ariaLabel: "3D viewport",
    webgl2Unavailable:
      "WebGL2 is not available. Enable hardware acceleration or try another browser.",
    contextLost:
      "WebGL context was lost. Restore it in DevTools or reload the page.",
    patchFailed:
      "The viewport could not apply that edit and rebuilt the scene. See the console for the reason.",
    assetLoadFailed: "Some scene assets failed to load:",
  },
  toolbar: {
    ariaLabel: "Add objects",
    addMenu: "Add…",
    addSphere: "Add Sphere",
    addCube: "Add Cube",
    addPlane: "Add Plane",
    addCylinder: "Add Cylinder",
    addTorus: "Add Torus",
    addCone: "Add Cone",
    addCapsule: "Add Capsule",
    addPointLight: "Add Point Light",
    addSpotLight: "Add Spot Light",
    interactionPreview: "Interaction preview",
    editMode: "Edit mode",
    meshEdit: "Mesh edit",
    meshEditSubmodes: "Mesh edit selection mode",
    meshEditVertex: "Vertex",
    meshEditEdge: "Edge",
    meshEditFace: "Face",
    transformModes: "Transform modes",
    translate: "Move",
    rotate: "Rotate",
    scale: "Scale",
    spaceWorld: "World",
    spaceLocal: "Local",
    transformSpace: "Transform space",
    snapToGrid: "Snap",
    snapToObjects: "Snap obj",
  },
  transform: {
    invalidCommit:
      "Transform could not be applied (invalid scale or values). Reverted to the last saved transform.",
  },
  hierarchy: {
    empty: "No objects yet. Use the toolbar to add a shape.",
    treeLabel: "Scene hierarchy",
    sections: {
      collections: "Collections",
      objects: "Objects",
      lights: "Lights",
      cameras: "Cameras",
    },
    collectionsEmpty: "No collections yet.",
    newCollection: "New",
    collectionMemberCount: (count: number) =>
      count === 1 ? "1 object" : `${String(count)} objects`,
    collectionRename: (name: string) => `Rename collection ${name}`,
    collectionRenamePrompt: (name: string) => `New name for collection ${name}`,
    collectionDelete: (name: string) => `Delete collection ${name}`,
    collectionDeleteConfirm: (name: string) =>
      `Delete collection ${name}? Objects stay in the scene and lose this tag.`,
    lightKind: "light",
    cameraKind: "camera",
    activeCameraKind: "active camera",
    rowLabel: (name: string, kind: string) => `${name}, ${kind}`,
    toolbarLabel: "Hierarchy actions",
    groupSelection: "Group selection",
    ungroupSelection: "Ungroup",
    duplicateSelection: "Duplicate",
    alignMenu: "Align",
    alignXMin: "Align X (min)",
    alignXCenter: "Align X (center)",
    alignXMax: "Align X (max)",
    alignYMin: "Align Y (min)",
    alignYCenter: "Align Y (center)",
    alignYMax: "Align Y (max)",
    alignZMin: "Align Z (min)",
    alignZCenter: "Align Z (center)",
    alignZMax: "Align Z (max)",
    distributeX: "Distribute X",
    distributeY: "Distribute Y",
    distributeZ: "Distribute Z",
    moveToRoot: "Move to scene root",
    cancelReparent: "Cancel reparent",
    reparentHint: (name: string) =>
      `Choose a new parent for ${name}, or move to scene root.`,
    rename: (name: string) => `Rename ${name}`,
    renamePrompt: (name: string) => `New name for ${name}`,
    delete: (name: string) => `Delete ${name}`,
    show: (name: string) => `Show ${name}`,
    hide: (name: string) => `Hide ${name}`,
    lock: (name: string) => `Lock ${name}`,
    unlock: (name: string) => `Unlock ${name}`,
    setParent: (name: string) => `Reparent ${name}`,
    hiddenSuffix: "hidden",
    lockedSuffix: "locked",
    glyphs: {
      visible: "Vis",
      hidden: "Hid",
      locked: "Lck",
      unlocked: "Unl",
      rename: "Ren",
      reparent: "Par",
      delete: "Del",
    },
  },
} as const;
