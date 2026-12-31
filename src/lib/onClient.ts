"use client";

import { useSyncExternalStore } from "react";

/** False while the page is still the prerendered one: what this device remembers may be read only afterwards. */
export const useOnClient = () => useSyncExternalStore(() => () => {}, () => true, () => false);
