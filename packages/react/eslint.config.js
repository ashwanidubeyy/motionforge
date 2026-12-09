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
            { name: "@motionforge/studio", message: "react must not import Studio" },
            { name: "@motionforge/editor", message: "react must not import editor" },
          ],
          patterns: [
            {
              group: ["apps/studio", "apps/studio/*"],
              message: "react must not import Studio app code",
            },
          ],
        },
      ],
    },
  },
];