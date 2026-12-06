// Robot catalog domain types (v2, Dec 5, 2026 — additive; nothing in v1
// changes). The robot storefront's shelf is the Robot Database: the
// Universal Humanoid Record (UHR/0.1) worked examples in
// ~/workspace/your_files/robot-terminator/examples/, plus the Nov 2,
// 2026 Humanoid Robot Landscape Catalog of record. Expanded the same
// night (Jerry: "pick robots that have images, grab 12") to the twelve
// robots the Robot Database has photos of — the photo set decides the
// shelf; the catalog and UHR records decide everything printed on a
// card. Not all twelve are humanoids: the catalog is a robot catalog,
// and the quadrupeds and the arm platform are carded as what they are.
//
// Discipline carried over from the UHR, unchanged:
// - Every spec is an evidence triple: { value, status, source }, with
//   status claimed | demonstrated | shipped. Nothing is stated without
//   its source; a spec the record does not hold is simply absent here —
//   never filled in.
// - Price is a dated observation with a basis, never a bare number.
//   A model with no published price carries NO amount: it is
//   price-on-request and inquiry-only, and never enters cart math.
//
// Pure types and pure functions only — no I/O in this layer.
/** A purchasable robot as a cart item; null when price-on-request. */
export function robotToShopperItem(robot) {
    if (!robot.shelfPrice)
        return null;
    return {
        name: `${robot.makerName} ${robot.modelName}`,
        merchantSlug: robot.makerSlug,
        itemClass: robot.itemClass,
        priceCents: robot.shelfPrice.amountCents,
    };
}
