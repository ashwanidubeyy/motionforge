import rootConfig from "../../eslint.config.js";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  ...rootConfig,
  reactHooks.configs.flat.recommended,
  {
    ignores: ["**/dist/**"],
  },
];