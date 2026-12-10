// Build-time switch: VITE_DEMO_MODE=true builds the public, offline demonstration.
export const DEMO_MODE = import.meta.env["VITE_DEMO_MODE"] === "true";
