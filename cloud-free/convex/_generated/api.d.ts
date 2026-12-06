/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as campaigns from "../campaigns.js";
import type * as characters from "../characters.js";
import type * as lib_authz from "../lib/authz.js";
import type * as lib_characterPayload from "../lib/characterPayload.js";
import type * as lib_inviteCodes from "../lib/inviteCodes.js";
import type * as lib_wowCharacterAccess from "../lib/wowCharacterAccess.js";
import type * as lib_wowCharacterScope from "../lib/wowCharacterScope.js";
import type * as lib_wowPrivateManifest from "../lib/wowPrivateManifest.js";
import type * as users from "../users.js";
import type * as wowRules from "../wowRules.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  campaigns: typeof campaigns;
  characters: typeof characters;
  "lib/authz": typeof lib_authz;
  "lib/characterPayload": typeof lib_characterPayload;
  "lib/inviteCodes": typeof lib_inviteCodes;
  "lib/wowCharacterAccess": typeof lib_wowCharacterAccess;
  "lib/wowCharacterScope": typeof lib_wowCharacterScope;
  "lib/wowPrivateManifest": typeof lib_wowPrivateManifest;
  users: typeof users;
  wowRules: typeof wowRules;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
  authGoogle: import("@convex-dev/auth/components/google/_generated/component.js").ComponentApi<"authGoogle">;
};
