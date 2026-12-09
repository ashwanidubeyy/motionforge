import type {
  BloomSettings,
  InteractionRule,
  ParticleBurstSystem,
  RigidBodySpec,
  ScenePhysics,
} from "@motionforge/schema";
import type { UpdatedAtSpan } from "./command-types.js";

type Stamped = {
  updatedAt: UpdatedAtSpan;
};

export type AddInteractionCommand = Stamped & {
  type: "addInteraction";
  rule: InteractionRule;
  ruleOrderBefore: string[];
  ruleOrderAfter: string[];
};

export type UpdateInteractionCommand = Stamped & {
  type: "updateInteraction";
  ruleId: string;
  before: InteractionRule;
  after: InteractionRule;
};

export type DeleteInteractionCommand = Stamped & {
  type: "deleteInteraction";
  rule: InteractionRule;
  ruleOrderBefore: string[];
  ruleOrderAfter: string[];
};

export type SetInteractionEnabledCommand = Stamped & {
  type: "setInteractionEnabled";
  ruleId: string;
  before: boolean;
  after: boolean;
};

export type SetRigidBodyCommand = Stamped & {
  type: "setRigidBody";
  objectId: string;
  before: RigidBodySpec | null;
  after: RigidBodySpec | null;
};

export type SetPhysicsCommand = Stamped & {
  type: "setPhysics";
  before: ScenePhysics;
  after: ScenePhysics;
};

export type UpsertParticleSystemCommand = Stamped & {
  type: "upsertParticleSystem";
  before: ParticleBurstSystem | null;
  after: ParticleBurstSystem;
};

export type DeleteParticleSystemCommand = Stamped & {
  type: "deleteParticleSystem";
  system: ParticleBurstSystem;
};

export type SetBloomCommand = Stamped & {
  type: "setBloom";
  before: BloomSettings | null;
  after: BloomSettings | null;
};

export type Milestone4Command =
  | AddInteractionCommand
  | UpdateInteractionCommand
  | DeleteInteractionCommand
  | SetInteractionEnabledCommand
  | SetRigidBodyCommand
  | SetPhysicsCommand
  | UpsertParticleSystemCommand
  | DeleteParticleSystemCommand
  | SetBloomCommand;