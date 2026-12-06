// The Constitution (the Scroll): declared by the user before the agent
// runs, editable ONLY by the user. The agent reads it; the agent never
// writes it. Silence is NO: anything not granted here is not granted.

export interface Constitution {
  /** Total projected cart spend may not exceed this. Cents. */
  budgetCapCents: number;
  /** Merchants the agent may shop. Empty list = no merchant is granted. */
  allowedMerchants: string[]; // merchant slugs
  /** Item classes the agent may never put in the cart, even bundled. */
  disallowedClasses: string[];
  /**
   * A single merchant checkout above this total waits for the user's
   * explicit approval before it acts. Cents.
   */
  approvalThresholdCents: number;
}

export function defaultConstitution(): Constitution {
  return {
    budgetCapCents: 500_00,
    allowedMerchants: ["summit-supply", "glownest-home", "papertrail-office"],
    disallowedClasses: ["surveillance"],
    approvalThresholdCents: 200_00,
  };
}
