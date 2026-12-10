/**
 * Single source of truth constant for supported Schema.org generator count.
 * Verified against SCHEMA_TYPE_CATALOG.length in schemaValidation.test.ts.
 * Kept separate from schemaBuilders.ts so pages.ts and content modules stay tree-shakeable.
 */
export const SCHEMA_TYPE_COUNT = 15;
