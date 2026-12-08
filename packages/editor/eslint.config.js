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
            { name: "react", message: "editor must not import React" },
            { name: "react-dom", message: "editor must not import React DOM" },
            { name: "three", message: "editor must not import Three.js" },
            {
              name: "@react-three/fiber",
              message: "editor must not import React Three Fiber",
            },
            {
              name: "@react-three/drei",
              message: "editor must not import Drei",
            },
            {
              name: "@motionforge/runtime",
              message: "editor must not import runtime",
            },
          ],
          patterns: [
            {
              group: ["@react-three/*"],
              message: "editor must not import @react-three packages",
            },
          ],
        },
      ],
    },
  },
];
