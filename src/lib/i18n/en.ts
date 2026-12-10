import { account } from "./en/account";
import { checkout } from "./en/checkout";
import { dashboard } from "./en/dashboard";
import { errors } from "./en/errors";
import { home } from "./en/home";
import { pages } from "./en/pages";
import { explore, marketplace } from "./en/marketplace";
import { site } from "./en/site";
import { storefront } from "./en/storefront";
import type { Messages } from "./translate";

/**
 * English UI texts, keyed by the Swedish original (which is also the
 * fallback when a key is missing). Placeholders like {antal} must match.
 */
export const en: Messages = {
  ...site,
  ...marketplace,
  ...explore,
  ...home,
  ...storefront,
  ...checkout,
  ...pages,
  ...errors,
  ...dashboard,
  ...account,
};
