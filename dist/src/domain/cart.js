// The shopper's own list and the agent's proposed cart.
//
// Cart-respect rule (Jerry, Nov 24, 2026): the merchant's cart stays the
// merchant's. This app never touches it. What lives here is the shopper's
// list (their own items, their own prices — the MCP serves no prices) and
// the agent's PROPOSAL beside that cart: which verified offers it would
// stage, and what the projected total becomes if the shopper accepts.
export function merchantSubtotalCents(cart, merchantSlug) {
    let sum = 0;
    for (const item of cart.items) {
        if (item.merchantSlug === merchantSlug)
            sum += item.priceCents;
    }
    for (const s of cart.staged) {
        if (s.merchantSlug === merchantSlug && s.bundleItem)
            sum += s.bundleItem.priceCents;
    }
    return sum;
}
export function cartTotalCents(cart) {
    let sum = 0;
    for (const item of cart.items)
        sum += item.priceCents;
    for (const s of cart.staged) {
        if (s.bundleItem)
            sum += s.bundleItem.priceCents;
        sum -= s.discountCents;
    }
    return sum;
}
/** What applying one offer would do to the totals, before it is staged. */
export function projectOffer(cart, merchantSlug, offer) {
    const subtotal = merchantSubtotalCents(cart, merchantSlug);
    const bundleCents = offer.requires_bundle ? offer.requires_bundle.price_cents : 0;
    const base = subtotal + bundleCents;
    let discount = 0;
    if (offer.percent_off !== null) {
        discount = Math.floor((base * offer.percent_off) / 100);
    }
    else if (offer.amount_off_cents !== null) {
        discount = Math.min(offer.amount_off_cents, base);
    }
    const alreadyStagedDiscount = cart.staged
        .filter((s) => s.merchantSlug === merchantSlug)
        .reduce((acc, s) => acc + s.discountCents, 0);
    return {
        discountCents: discount,
        merchantCheckoutCents: base - alreadyStagedDiscount - discount,
        cartTotalCents: cartTotalCents(cart) + bundleCents - discount,
    };
}
