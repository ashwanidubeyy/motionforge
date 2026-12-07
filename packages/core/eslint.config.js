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
            { name: "react", message: "core must not import React" },
            { name: "react-dom", message: "core must not import React DOM" },
            { name: "three", message: "core must not import Three.js" },
            {
              name: "@react-three/fiber",
              message: "core must not import React Three Fiber",
            },
            {
              name: "@react-three/drei",
              message: "core must not import Drei",
            },
          ],
          patterns: [
            {
              group: ["@react-three/*"],
              message: "core must not import @react-three packages",
            },
          ],
        },
      ],
    },
  },
];