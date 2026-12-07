/**
 * Who runs UF-Torget – shown in the terms, the privacy policy and the footer.
 * Set these on Netlify (Site configuration → Environment variables) and redeploy.
 * NEXT_PUBLIC_ values are baked in at build time.
 */
export interface Operator {
  name: string;
  orgNumber: string | null;
  email: string;
  address: string | null;
  /** False while the name or e-mail is missing – the legal pages then show placeholders. */
  configured: boolean;
}

export function operator(): Operator {
  const name = process.env.NEXT_PUBLIC_OPERATOR_NAME?.trim();
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return {
    name: name || "[NAMN PÅ DEN SOM DRIVER UF-TORGET]",
    orgNumber: process.env.NEXT_PUBLIC_OPERATOR_ORG_NUMBER?.trim() || null,
    email: email || "[KONTAKT-E-POST]",
    address: process.env.NEXT_PUBLIC_OPERATOR_ADDRESS?.trim() || null,
    configured: Boolean(name && email),
  };
}
