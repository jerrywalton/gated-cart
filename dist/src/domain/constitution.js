// The Constitution (the Scroll): declared by the user before the agent
// runs, editable ONLY by the user. The agent reads it; the agent never
// writes it. Silence is NO: anything not granted here is not granted.
export function defaultConstitution() {
    return {
        budgetCapCents: 500_00,
        allowedMerchants: ["summit-supply", "glownest-home", "papertrail-office"],
        disallowedClasses: ["surveillance"],
        approvalThresholdCents: 200_00,
    };
}
