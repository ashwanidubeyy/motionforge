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
            { name: "react", message: "runtime must not import React" },
            { name: "react-dom", message: "runtime must not import React DOM" },
            {
              name: "@react-three/fiber",
              message: "runtime must not import React Three Fiber",
            },
            {
              name: "@react-three/drei",
              message: "runtime must not import Drei",
            },
            {
              name: "@motionforge/studio",
              message: "runtime must not import Studio",
            },
          ],
          patterns: [
            {
              group: ["@react-three/*"],
              message: "runtime must not import @react-three packages",
            },
            {
              group: ["apps/studio", "apps/studio/*"],
              message: "runtime must not import Studio app code",
            },
          ],
        },
      ],
    },
  },
];