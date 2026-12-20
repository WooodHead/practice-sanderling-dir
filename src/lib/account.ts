import { createWindseedAccountHook } from "./shared-kit/directory-account-client";

export const usePracticeAccount = createWindseedAccountHook(
  "practice-sanderling-dir",
  "https://practicesanderling.windseed.app",
);
