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
            { name: "@motionforge/studio", message: "exporter must not import Studio" },
            { name: "react", message: "exporter must not import React" },
            { name: "@motionforge/react", message: "exporter must not import @motionforge/react" },
          ],
        },
      ],
    },
  },
];