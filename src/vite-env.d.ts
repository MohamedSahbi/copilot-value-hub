/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** GoatCounter site code for the public site (ADR-0024). Empty or unset: no statistics. */
  readonly VITE_GOATCOUNTER_CODE?: string;
  /** Where the public site serves the old version during the beta (`classic/`, pages.yml). Unset: no link. */
  readonly VITE_OLD_VERSION?: string;
}

/** The version in package.json at build time (vite.config.ts). */
declare const __APP_VERSION__: string;
