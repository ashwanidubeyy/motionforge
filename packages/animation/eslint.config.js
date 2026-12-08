import rootConfig from "../../eslint.config.js";

export default [
  ...rootConfig,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react", message: "animation must not import React" },
            { name: "react-dom", message: "animation must not import React DOM" },
            { name: "three", message: "animation must not import Three.js" },
            {
              name: "@react-three/fiber",
              message: "animation must not import React Three Fiber",
            },
            {
              name: "@react-three/drei",
              message: "animation must not import Drei",
            },
            {
              name: "@motionforge/runtime",
              message: "animation must not import runtime",
            },
            {
              name: "@motionforge/editor",
              message: "animation must not import editor",
            },
          ],
          patterns: [
            {
              group: ["@react-three/*"],
              message: "animation must not import @react-three packages",
            },
          ],
        },
      ],
    },
  },
];