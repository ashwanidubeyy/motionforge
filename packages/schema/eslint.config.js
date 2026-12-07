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
            { name: "react", message: "schema must not import React" },
            { name: "react-dom", message: "schema must not import React DOM" },
            { name: "three", message: "schema must not import Three.js" },
            {
              name: "@react-three/fiber",
              message: "schema must not import React Three Fiber",
            },
            {
              name: "@react-three/drei",
              message: "schema must not import Drei",
            },
          ],
          patterns: [
            {
              group: ["@react-three/*"],
              message: "schema must not import @react-three packages",
            },
          ],
        },
      ],
    },
  },
];