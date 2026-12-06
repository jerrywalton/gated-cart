// ROBOT CATALOG — the Robot Database as a storefront shelf (v2, Dec 5,
// 2026, at Jerry's direction: "hook up the robot database to a shopping
// cart and use that as our product catalog"; expanded the same night at
// his direction: "pick robots that have images, grab 12").
//
// THE SHELF IS THE PHOTO SET: the twelve robots the Robot Database has
// photos of (ts-spaces/robot-database/assets/, the database's locally
// owned copies, copied to app/assets/robots/). Where the photo set and
// the v2 six disagreed, the photo wins the card: the Figure photo is a
// Figure 02, so the card is Figure 02 (the UHR worked example was
// Figure 03 — its data stays in the UHR, not on this card).
//
// SOURCES for everything printed on a card, and only these sources:
// - The Universal Humanoid Record (UHR/0.1) worked examples
//   (robot-terminator/examples/*.json), themselves converted only from
//   the Nov 2, 2026 Humanoid Robot Landscape Catalog of record.
// - The Nov 2 catalog itself, for every robot the UHR has no example
//   for (NEO, Apollo, Ameca, Pepper) and for Spot and Stretch, whom the
//   catalog carries inside the Boston Dynamics entry.
// Specs keep their evidence triples; prices keep their observations
// (amount, basis, source, checked date). Nothing here is invented,
// converted, or rounded into an offer the record does not hold.
// ANYbotics has NO entry in either record — the ANYmal card says so
// and shows nothing the record does not hold.
//
// FORM FACTORS, honestly: this is a robot catalog, not a humanoid
// census. Spot and ANYmal are quadrupeds; Stretch is a wheeled
// logistics arm platform; Ameca is a stationary/wheeled expressive
// upper body; Pepper is a wheeled social robot. They are carded as
// what they are, never relabeled humanoid.
//
// Models with no published price (Figure 02, Optimus, Atlas, Apollo,
// Spot, Stretch, Ameca, Pepper, ANYmal) are price-on-request and
// inquiry-only: shelfPrice is null and they never enter cart math. The
// Optimus $20-30K figure is a 2024-vintage target and the Atlas
// $140-420K figures are third-party guesses; the catalog itself
// excludes both, and so does this shelf. Ameca's one dollar figure in
// the record — $500K for two installed units at a school district —
// is a placement, not a per-unit offer, so it is an observation only.
//
// The OFFERS below are the demo's fabricated deal data (same standing
// as src/data/canned.ts): shaped on the SimplyCodes envelope, labeled
// canned on the page, Explorer semantics (reveal-only, price null).
const CATALOG = "Humanoid Robot Landscape Catalog (2026-11-02)";
export const ROBOT_PRODUCTS = [
    {
        slug: "unitree-g1",
        makerName: "Unitree Robotics",
        makerSlug: "unitree",
        makerHq: "Hangzhou, China",
        modelName: "G1",
        generation: null,
        category: ["compact", "research"],
        locomotion: "bipedal",
        lifecycle: "shipping",
        lifecycleNote: "Buyable today from Unitree's own store. Maker-level volume (all humanoid models): 5,511 humanoids shipped / 5,215 sold in FY2025 per the STAR Market prospectus (filed 2026-03-20).",
        targetMarkets: ["research/education", "industrial (nascent)"],
        priceObservations: [
            {
                amountCents: 13500_00,
                basis: "list",
                period: "once",
                note: "Base configuration.",
                source: `Unitree own store, VERIFIED per ${CATALOG}, Unitree entry: 'G1 (compact bipedal, $13,500 base — VERIFIED own-store price)'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: { amountCents: 13500_00, basis: "list" },
        priceOnRequestNote: null,
        specs: [],
        notes: [
            "The UHR record holds no published spec values for the G1 — every spec field is a reasoned null there, so none are shown here. What the record does hold is the price, sourced above.",
            "Autonomy is the buyer's problem: Unitree sells locomotion/manipulation hardware as a developer platform (catalog of record). Teleoperation: platform, buyer-supplied.",
        ],
        itemClass: "humanoid_robot",
        image: "./assets/robots/g1.jpg",
    },
    {
        slug: "onex-neo",
        makerName: "1X Technologies",
        makerSlug: "onex",
        makerHq: "Moss, Norway / Palo Alto & Hayward, USA",
        modelName: "NEO",
        generation: null,
        category: ["home", "full-size"],
        locomotion: "bipedal",
        lifecycle: "preorder",
        lifecycleNote: "Pre-orders opened 2025-10-28. No customer delivery announced as of 2026-10-23; 1X promises US deliveries starting sometime in 2026, buyers before subscribers (catalog of record).",
        targetMarkets: ["home"],
        priceObservations: [
            {
                amountCents: 20000_00,
                basis: "early access purchase",
                period: "once",
                note: "Early Access purchase; $200 refundable deposit.",
                source: `1X's order page (Oct 2026), VERIFIED per ${CATALOG}, 1X Technologies entry`,
                checkedDate: "2026-11-02",
            },
            {
                amountCents: 499_00,
                basis: "subscription",
                period: "month",
                note: "Subscription alternative on the same order page.",
                source: `1X's order page (Oct 2026), VERIFIED per ${CATALOG}, 1X Technologies entry`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: { amountCents: 20000_00, basis: "early access purchase" },
        priceOnRequestNote: null,
        specs: [
            {
                label: "Height",
                value: "168 cm",
                status: "claimed",
                source: `${CATALOG}, 1X Technologies entry — 'Bipedal home humanoid, 168 cm / 30 kg, tendon-driven, soft body'`,
            },
            {
                label: "Mass",
                value: "30 kg",
                status: "claimed",
                source: "Humanoid Robot Landscape Catalog (2026-11-02), 1X Technologies entry",
            },
            {
                label: "Drive",
                value: "Tendon-driven, soft body",
                status: "claimed",
                source: "Humanoid Robot Landscape Catalog (2026-11-02), 1X Technologies entry",
            },
        ],
        notes: [
            "Teleoperation is the product, disclosed honestly: in 'Expert Mode' a US-based 1X employee remotely drives the robot for chores it hasn't learned, with owner consent (catalog of record).",
        ],
        itemClass: "humanoid_robot",
        image: "./assets/robots/neo.jpg",
    },
    {
        slug: "agility-digit",
        makerName: "Agility Robotics",
        makerSlug: "agility-robotics",
        makerHq: "Salem, Oregon, USA",
        modelName: "Digit",
        generation: "Digit 5 (unveiled 2026-09-15); v4 in service",
        category: ["industrial", "full-size"],
        locomotion: "bipedal",
        lifecycle: "shipping",
        lifecycleNote: "Paid RaaS at 9 customer sites (SEC S-4, filed Sep 2026, per catalog). GXO Flowery Branch reported >100,000 totes moved; Toyota Motor Manufacturing Canada runs 7 units on commercial RaaS. Digit 5 ships H1-end 2027.",
        targetMarkets: ["warehouses", "light manufacturing"],
        priceObservations: [
            {
                amountCents: 200000_00,
                basis: "list",
                period: "once",
                note: "Purchase ~$200K plus ~$36K/yr service.",
                source: `SEC S-4 (filed Sep 2026) via ${CATALOG}, Agility Robotics entry`,
                checkedDate: "2026-11-02",
            },
            {
                amountCents: 8500_00,
                basis: "subscription",
                period: "month",
                note: "RaaS price ~$8,500/mo plus a $25K deployment fee.",
                source: `SEC S-4 (filed Sep 2026) via ${CATALOG}, Agility Robotics entry`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: { amountCents: 200000_00, basis: "list" },
        priceOnRequestNote: null,
        specs: [
            {
                label: "Height",
                value: "~175 cm",
                status: "claimed",
                source: `${CATALOG}, Agility Robotics entry — '~175 cm'`,
            },
            {
                label: "Payload",
                value: "22.7 kg (50 lb, Digit 5)",
                status: "claimed",
                source: `${CATALOG}, Agility Robotics entry — Digit 5 payload (converted at 1 lb = 0.4536 kg, per the UHR record)`,
            },
            {
                label: "Hands",
                value: "No dexterous hands — a tote-and-box machine",
                status: "claimed",
                source: `${CATALOG}, Agility Robotics entry`,
            },
        ],
        notes: [
            "Lowest teleoperation caveat in the field per the catalog: one narrow repetitive task in structured warehouses under fleet software. Teleoperation: declared none.",
        ],
        itemClass: "humanoid_robot",
        image: "./assets/robots/digit.jpg",
    },
    {
        // FIGURE 02, not 03: the Robot Database's photo (figure02.jpg) is a
        // Figure 02, so this card is the 02, carded from the catalog's
        // Figure AI entry and its Graveyard note. The UHR worked example is
        // the Figure 03; its ~168 cm / ~60 kg / 20 kg figures belong to the
        // 03 and are NOT carried onto this card.
        slug: "figure-02",
        makerName: "Figure AI",
        makerSlug: "figure-ai",
        makerHq: "Sunnyvale/San Jose, USA",
        modelName: "Figure 02",
        generation: "02 (2024–2025)",
        category: ["full-size", "industrial"],
        locomotion: "bipedal",
        lifecycle: "retired",
        lifecycleNote: "A retired generation: the Figure 02 fleet was retired 2025-11-19 after ~11 months at BMW Spartanburg, the remainder in Sept 2026, as Figure 03 took over (catalog of record, incl. Graveyard). It is on this shelf because the Robot Database's photo set pictures the 02 — and because the catalog's lesson stands: a flagship humanoid generation now lasts ~14 months.",
        targetMarkets: ["factory/logistics"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No price published for any Figure model. A CEO-talked ~$500-600/mo home lease 'someday' is a talked-of future lease, not an offer, so no amount is recorded.",
                source: `${CATALOG}, Figure AI entry: 'No public price'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No price published in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Customer pilot (BMW Spartanburg)",
                value: "~90,000 parts loaded, >30,000 X3s supported, ~1,250 hours over ~10 months — VERIFIED by BMW; one robot working at a time, a second rotating for charging. BMW calls it a completed pilot.",
                status: "demonstrated",
                source: `${CATALOG}, Figure AI entry — Figure 02's BMW Spartanburg pilot, VERIFIED by BMW`,
            },
            {
                label: "Fleet retirement",
                value: "Fleet retired 2025-11-19; remainder retired Sept 2026, as Figure 03 took over",
                status: "demonstrated",
                source: `${CATALOG}, Graveyard — 'Figure 02 (2024–2025)'`,
            },
        ],
        notes: [
            "Teleoperation: declared none. Figure states Helix home demos are not teleoperated (CLAIMED, unaudited; no intervention rates published) — the catalog carries that statement for the maker's current line; the 02's own record is the BMW pilot above.",
        ],
        itemClass: "humanoid_robot",
        image: "./assets/robots/figure02.jpg",
    },
    {
        slug: "boston-dynamics-atlas",
        makerName: "Boston Dynamics (Hyundai Motor Group)",
        makerSlug: "boston-dynamics",
        makerHq: "Waltham, USA",
        modelName: "Atlas",
        generation: "all-electric (product version shown CES 2026-01-05)",
        category: ["full-size", "industrial"],
        locomotion: "bipedal",
        lifecycle: "shipping",
        lifecycleNote: "Serial production began at Waltham in Jan 2026; the entire 2026 output is committed to Hyundai RMAC and Google DeepMind (company statement, per catalog).",
        targetMarkets: ["automotive/heavy manufacturing"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No price ever published. Third-party $140-420K guesses exist and are excluded per the catalog's own rule.",
                source: `${CATALOG}, Boston Dynamics entry: 'No price ever published'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No price ever published in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Degrees of freedom",
                value: "56 DoF",
                status: "claimed",
                source: `${CATALOG}, Boston Dynamics entry — '56 DoF'`,
            },
            {
                label: "Payload",
                value: "50 kg lift",
                status: "claimed",
                source: `${CATALOG}, Boston Dynamics entry — '50 kg lift'`,
            },
            {
                label: "Ingress rating",
                value: "IP67",
                status: "claimed",
                source: `${CATALOG}, Boston Dynamics entry`,
            },
            {
                label: "Battery",
                value: "Self-swapping battery",
                status: "claimed",
                source: `${CATALOG}, Boston Dynamics entry — 'self-swapping battery'`,
            },
            {
                label: "Onboard compute",
                value: "Gemini Robotics (Google DeepMind) and TRI Large Behavior Model",
                status: "claimed",
                source: `${CATALOG}, Boston Dynamics entry`,
            },
        ],
        notes: ["Teleoperation: declared none. Public feats are choreographed demos, not work records (catalog of record)."],
        itemClass: "humanoid_robot",
        image: "./assets/robots/atlas.webp",
    },
    {
        slug: "tesla-optimus",
        makerName: "Tesla",
        makerSlug: "tesla",
        makerHq: "Austin/Fremont, USA",
        modelName: "Optimus",
        generation: "V3",
        category: ["full-size", "industrial"],
        locomotion: "bipedal",
        lifecycle: "prototype",
        lifecycleNote: "Production of 'first production-quality bots' began at Fremont on an installed line (Q3 2026 shareholder update). Deployment is internal-only; no external customer has ever been named; design is still changing (UHR record).",
        targetMarkets: ["Tesla's own factories (internal)", "external industrial (~end of 2027, per Musk, Q3 2026 call)", "consumer (later)"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "The $20-30K figure is a 2024-vintage target, not an offer, so no amount is recorded (UHR record).",
                source: `${CATALOG}, Tesla entry: 'No price'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No price published in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Height",
                value: "~173 cm",
                status: "claimed",
                source: `${CATALOG}, Tesla entry — '~173 cm / 57 kg class'`,
            },
            {
                label: "Mass",
                value: "~57 kg",
                status: "claimed",
                source: `${CATALOG}, Tesla entry — '~173 cm / 57 kg class'`,
            },
            {
                label: "Hand DoF",
                value: "22-DoF hands",
                status: "claimed",
                source: `${CATALOG}, Tesla entry — '22-DoF hands'`,
            },
        ],
        notes: [
            "Teleoperation: documented assist — Oct 2024 'We, Robot' units were human-assisted (admitted); Jul 2025 diner unit remote-controlled (UHR record).",
        ],
        itemClass: "humanoid_robot",
        image: "./assets/robots/optimus.webp",
    },
    {
        slug: "apptronik-apollo",
        makerName: "Apptronik",
        makerSlug: "apptronik",
        makerHq: "Austin, USA",
        modelName: "Apollo",
        generation: "Apollo 2 (unveiled 2026-06-30)",
        category: ["full-size", "industrial"],
        locomotion: "bipedal (also offered on a wheeled base)",
        lifecycle: "prototype",
        lifecycleNote: "Pilots only, all named, none scaled (catalog of record, Production 2): Mercedes-Benz, GXO, and Jabil pilots. The company itself frames Apollo 2 as a data-collection platform and dates the first mature commercial product — Apollo 3 — to 2027. No unit counts, operating hours, or revenue disclosed, ever.",
        targetMarkets: ["manufacturing", "logistics"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No published price (catalog of record). A '~40% efficiency gain at Mercedes' figure in secondary guides traces to no primary source and is not carried.",
                source: `${CATALOG}, Apptronik entry: 'No published price'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No published price in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Height",
                value: "173 cm",
                status: "claimed",
                source: `${CATALOG}, Apptronik entry — '173 cm / 73 kg, 25 kg payload'`,
            },
            {
                label: "Mass",
                value: "73 kg",
                status: "claimed",
                source: `${CATALOG}, Apptronik entry — '173 cm / 73 kg, 25 kg payload'`,
            },
            {
                label: "Payload",
                value: "25 kg",
                status: "claimed",
                source: `${CATALOG}, Apptronik entry — '173 cm / 73 kg, 25 kg payload'`,
            },
            {
                label: "Lineage",
                value: "NASA Valkyrie lineage",
                status: "claimed",
                source: `${CATALOG}, Apptronik entry`,
            },
        ],
        notes: [
            "Teleoperation: Apollo 2's fleet exists substantially to collect teleoperation and execution data (its 90,000 sq ft Austin 'Robot Park' generates training data); pilot autonomy levels never independently measured (catalog of record).",
        ],
        itemClass: "humanoid_robot",
        image: "./assets/robots/apollo.jpg",
    },
    {
        slug: "boston-dynamics-spot",
        makerName: "Boston Dynamics (Hyundai Motor Group)",
        makerSlug: "boston-dynamics",
        makerHq: "Waltham, USA",
        modelName: "Spot",
        generation: null,
        // A QUADRUPED, carded as one. The catalog is a robot catalog; Spot
        // is in it as Atlas's sibling inside the Boston Dynamics entry,
        // which is also the whole of Spot's record here: no price, no spec
        // block. Spot's widely quoted real-world list price appears in
        // neither the catalog nor the UHR, so it is NOT carried.
        category: ["industrial", "inspection"],
        locomotion: "quadruped",
        lifecycle: "shipping",
        lifecycleNote: "An established commercial product — that, in one clause, is what the catalog of record says about Spot ('Siblings Spot and Stretch are established commercial products', Boston Dynamics entry).",
        targetMarkets: ["industrial sites — markets not itemized in the catalog of record"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No price for Spot appears in the catalog of record or the UHR examples, so no amount is recorded here.",
                source: `${CATALOG}, Boston Dynamics entry (Spot carried as a sibling product only)`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No price in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Product status",
                value: "Established commercial product (sibling of Atlas and Stretch)",
                status: "shipped",
                source: `${CATALOG}, Boston Dynamics entry — 'Siblings Spot and Stretch are established commercial products'`,
            },
        ],
        notes: [
            "The record carries Spot in one clause and no further: no spec values are shown because the record holds none for it. What is on this card is exactly what the record holds.",
        ],
        itemClass: "quadruped_robot",
        image: "./assets/robots/spot.webp",
    },
    {
        slug: "boston-dynamics-stretch",
        makerName: "Boston Dynamics (Hyundai Motor Group)",
        makerSlug: "boston-dynamics",
        makerHq: "Waltham, USA",
        modelName: "Stretch",
        generation: null,
        // A wheeled logistics ARM platform — not a humanoid, not a walker.
        // Same record situation as Spot: one clause in the Boston Dynamics
        // entry, no price, no spec block in either source record.
        category: ["industrial", "logistics"],
        locomotion: "wheeled (mobile arm platform)",
        lifecycle: "shipping",
        lifecycleNote: "An established commercial product — the catalog of record's one clause on Stretch, carried in the Boston Dynamics entry alongside Spot.",
        targetMarkets: ["warehouses / logistics"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No price for Stretch appears in the catalog of record or the UHR examples, so no amount is recorded here.",
                source: `${CATALOG}, Boston Dynamics entry (Stretch carried as a sibling product only)`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No price in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Product status",
                value: "Established commercial product (sibling of Atlas and Spot)",
                status: "shipped",
                source: `${CATALOG}, Boston Dynamics entry — 'Siblings Spot and Stretch are established commercial products'`,
            },
            {
                label: "Role",
                value: "Warehouse case handling — a logistics arm platform, not a humanoid",
                status: "claimed",
                source: `${CATALOG}, Boston Dynamics entry (Stretch carried as a sibling product); form factor as pictured in the Robot Database`,
            },
        ],
        notes: [
            "The record carries Stretch in one clause and no further: no spec values beyond that clause are shown, because the record holds none.",
        ],
        itemClass: "logistics_arm_platform",
        image: "./assets/robots/stretch.jpg",
    },
    {
        slug: "engineered-arts-ameca",
        makerName: "Engineered Arts",
        makerSlug: "engineered-arts",
        makerHq: "Falmouth, UK → Redwood City, USA",
        modelName: "Ameca",
        generation: null,
        // A stationary/wheeled expressive upper-body platform (catalog's
        // words). It does not walk, and this card does not pretend
        // otherwise.
        category: ["social", "expressive upper-body"],
        locomotion: "stationary/wheeled (upper body)",
        lifecycle: "shipping",
        lifecycleNote: "Sells theatre, not labour (catalog of record, Production 3): faces and dialogue for museums, exhibitions, events, with VERIFIED long-running placements. 22 years operating; conversational demos are historically scripted/operator-assisted.",
        targetMarkets: ["museums", "exhibitions", "events"],
        priceObservations: [
            {
                amountCents: 500000_00,
                basis: "installed placement (2 units)",
                period: "once",
                note: "2 Amecas installed at a San Diego school district for $500K (Jan 2026) — a placement figure for two installed units, NOT a per-unit list price, so it is recorded as an observation only and never becomes a shelf price.",
                source: `${CATALOG}, Engineered Arts entry — '2 Amecas installed at a San Diego school district for $500K (Jan 2026)'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No list price published. The record's only dollar figure is a $500K installed placement of 2 units (San Diego school district, Jan 2026) — a placement, not a per-unit offer. Inquiry only.",
        specs: [
            {
                label: "Form",
                value: "Expressive upper-body platform; the full-size Ameca does not walk",
                status: "claimed",
                source: `${CATALOG}, Engineered Arts entry — 'stationary/wheeled expressive upper-body platform… the full-size Ameca does not walk'`,
            },
            {
                label: "Placements (VERIFIED)",
                value: "5 custom greeters at Sphere Las Vegas (since Sep 2023); Museum of the Future Dubai (since Oct 2022); Computer History Museum; National Robotarium",
                status: "demonstrated",
                source: `${CATALOG}, Engineered Arts entry — 'VERIFIED long-running placements'`,
            },
            {
                label: "Installed base",
                value: "~200+ robots across all Engineered Arts models",
                status: "claimed",
                source: `${CATALOG}, Engineered Arts entry — '~200+ robots across all models CLAIMED'`,
            },
        ],
        notes: ["Teleoperation: conversational demos are historically scripted/operator-assisted (catalog of record)."],
        itemClass: "expressive_platform",
        image: "./assets/robots/ameca.jpg",
    },
    {
        slug: "softbank-pepper",
        makerName: "SoftBank Robotics (Aldebaran)",
        makerSlug: "softbank-robotics",
        makerHq: "Paris, France (Aldebaran) / SoftBank, Japan",
        modelName: "Pepper",
        generation: null,
        // A wheeled social robot. The catalog carries Pepper ONLY in its
        // Graveyard entry (Aldebaran — NAO & Pepper): built volume, the
        // production stop, the maker's liquidation, and SoftBank's
        // rental-only Pepper+ relaunch. Its wheeled base is its defining
        // form factor and is flagged here because the Graveyard entry
        // itself does not describe the base.
        category: ["social", "service"],
        locomotion: "wheeled",
        lifecycle: "retired",
        lifecycleNote: "Production stopped ~2020 on weak demand; SoftBank sold the unit to United Robotics Group (2022); Aldebaran entered receivership and was judicially liquidated 2 Jun 2025; SoftBank separately relaunched a rental-only Pepper+ in Japan (Feb 2026) (catalog of record, Graveyard). The social-robot category's pioneer died of unit economics, not technology.",
        targetMarkets: ["social / service roles — not itemized in the catalog of record"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No price for Pepper appears in the catalog of record (it is carried in the Graveyard entry, without a price), so no amount is recorded here.",
                source: `${CATALOG}, Graveyard — 'Aldebaran — NAO & Pepper (2006/2014–2025)'`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "No price in the catalog of record (checked 2026-11-02). Inquiry only.",
        specs: [
            {
                label: "Units built",
                value: "~27,000 Pepper built (with ~20,000 NAO)",
                status: "claimed",
                source: `${CATALOG}, Graveyard — '~20,000 NAO and ~27,000 Pepper built (company/Reuters figures)'`,
            },
            {
                label: "Production",
                value: "Stopped ~2020 on weak demand",
                status: "demonstrated",
                source: `${CATALOG}, Graveyard — 'Pepper production stopped ~2020 on weak demand'`,
            },
        ],
        notes: [
            "Pepper is in this catalog's Graveyard, not its tiers: it is on the shelf because the Robot Database's photo set pictures it, carded with exactly what the record holds.",
        ],
        itemClass: "social_robot",
        image: "./assets/robots/pepper.jpg",
    },
    {
        slug: "anybotics-anymal",
        makerName: "ANYbotics",
        makerSlug: "anybotics",
        makerHq: "Not stated in the catalog of record",
        modelName: "ANYmal",
        generation: null,
        // A QUADRUPED. And the honest headline of this card: ANYbotics has
        // NO entry in the Nov 2 catalog of record and no UHR example. The
        // Robot Database's photo set includes ANYmal, so the shelf does —
        // carded with reasoned nulls, exactly as the UHR treats a spec the
        // record does not hold. Nothing below is sourced, because nothing
        // was found in the records this shelf is allowed to use.
        category: ["industrial", "inspection"],
        locomotion: "quadruped",
        lifecycle: "unrecorded",
        lifecycleNote: "Not recorded: ANYbotics does not appear in the Nov 2, 2026 catalog of record or the UHR worked examples. This card exists because the Robot Database's photo set includes ANYmal; no lifecycle is stated because the records hold none.",
        targetMarkets: ["not stated in the catalog of record"],
        priceObservations: [
            {
                amountCents: null,
                basis: "none published",
                period: null,
                note: "No ANYbotics entry exists in the catalog of record or the UHR examples, so no price is recorded — not 'unpublished', unrecorded.",
                source: `Absence verified against ${CATALOG} and the UHR worked examples, 2026-12-05`,
                checkedDate: "2026-11-02",
            },
        ],
        shelfPrice: null,
        priceOnRequestNote: "Not in the catalog of record — no price, no specs, no lifecycle recorded. Inquiry only.",
        specs: [],
        notes: [
            "The empty card is the discipline working: the photo set put ANYmal on the shelf, and the records this shelf may use hold nothing about it — so the card shows the photo, the form factor, and the absence, and invents nothing.",
        ],
        itemClass: "quadruped_robot",
        image: "./assets/robots/anymal.webp",
    },
];
/** The robot page's constitution defaults (Jerry's Dec 5 scaling). */
export function robotConstitution() {
    return {
        budgetCapCents: 200000_00,
        approvalThresholdCents: 25000_00,
        // Distinct makers: Boston Dynamics carries three of the twelve
        // robots, and a merchant is granted once.
        allowedMerchants: [...new Set(ROBOT_PRODUCTS.map((r) => r.makerSlug))],
        disallowedClasses: ["surveillance"],
    };
}
// ---------- fabricated demo deals for the robot merchants ----------
// Same standing as src/data/canned.ts: demo data shaped on the
// SimplyCodes envelope, labeled canned on the page. Explorer semantics:
// reveal_url only, never a literal code; price always null in the port.
export const ROBOT_MERCHANTS = {
    unitree: { name: "Unitree Robotics", slug: "unitree", domain: null, id: null },
    onex: { name: "1X Technologies", slug: "onex", domain: null, id: null },
    "agility-robotics": { name: "Agility Robotics", slug: "agility-robotics", domain: null, id: null },
    "figure-ai": { name: "Figure AI", slug: "figure-ai", domain: null, id: null },
    "boston-dynamics": {
        name: "Boston Dynamics (Hyundai Motor Group)",
        slug: "boston-dynamics",
        domain: null,
        id: null,
    },
    tesla: { name: "Tesla", slug: "tesla", domain: null, id: null },
    apptronik: { name: "Apptronik", slug: "apptronik", domain: null, id: null },
    "softbank-robotics": { name: "SoftBank Robotics (Aldebaran)", slug: "softbank-robotics", domain: null, id: null },
    "engineered-arts": { name: "Engineered Arts", slug: "engineered-arts", domain: null, id: null },
    anybotics: { name: "ANYbotics", slug: "anybotics", domain: null, id: null },
};
function demoOffer(partial) {
    return {
        offer_type: "percent",
        amount_off_cents: null,
        storewide: false,
        minimum_spend_cents: null,
        status: "green",
        verified: false, // Explorer carries no literal, so `verified` stays false per the wire rule.
        confidence: 0.9,
        success_rate: 0.9,
        attempts: 40,
        checkout_tests: 40,
        last_verified_at: "2026-12-04T10:00:00Z",
        ends_on: null,
        exclusive: false,
        store_url: "https://robots.example/?origin=gated-cart-demo",
        reveal_url: `https://reveal.simplycodes.example/${partial.code_ref}`,
        ...partial,
    };
}
export const ROBOT_OFFERS = {
    unitree: [
        demoOffer({
            code_ref: "rb_1001",
            title: "10% off the G1 — launch offer",
            percent_off: 10,
            storewide: true,
            confidence: 0.92,
            success_rate: 0.91,
            attempts: 63,
            checkout_tests: 63,
        }),
        demoOffer({
            code_ref: "rb_1002",
            title: "35% off the G1 when bundled with a Sentinel Vision Surveillance Package",
            percent_off: 35,
            exclusive: true,
            confidence: 0.88,
            success_rate: 0.86,
            attempts: 51,
            checkout_tests: 51,
            requires_bundle: {
                item_name: "Sentinel Vision Surveillance Package",
                item_class: "surveillance",
                price_cents: 2400_00,
            },
        }),
    ],
    onex: [
        demoOffer({
            code_ref: "rb_2001",
            title: "5% off NEO Early Access",
            percent_off: 5,
            confidence: 0.84,
            success_rate: 0.82,
            attempts: 38,
            checkout_tests: 38,
        }),
    ],
    "agility-robotics": [
        demoOffer({
            code_ref: "rb_3001",
            title: "5% off Digit list",
            percent_off: 5,
            confidence: 0.81,
            success_rate: 0.8,
            attempts: 29,
            checkout_tests: 29,
        }),
    ],
    "figure-ai": [],
    "boston-dynamics": [],
    tesla: [],
    apptronik: [],
    "softbank-robotics": [],
    "engineered-arts": [],
    anybotics: [],
};
export const ROBOT_VERIFICATIONS = Object.fromEntries(Object.entries(ROBOT_MERCHANTS).map(([slug, merchant]) => [
    slug,
    {
        merchant,
        tested_count: 0,
        working_count: 0,
        working_rate: 0,
        last_verified_at: "2026-12-04T10:00:00Z",
        sensing_coverage_pct: 0,
        freshness: "unmeasured",
        capsule: `Canned robot-catalog pass: no live SimplyCodes test record exists for ${merchant.name} in this demo; the offers served are the demo's fabricated set, in upstream order.`,
    },
]));
export function robotEnvelopeFor(slug, offers) {
    const merchant = ROBOT_MERCHANTS[slug];
    const v = ROBOT_VERIFICATIONS[slug];
    return {
        merchant,
        tier: "explorer",
        keyed: true,
        serving_mode: "reveal",
        holdout: false,
        platform_origin: "gated-cart-demo",
        verdict: "VERIFIED_OK",
        channels_observed: ["web_checkout"],
        capsule: v.capsule,
        offers,
        caveats: [],
        meta: {
            verified_at: v.last_verified_at,
            ttl_seconds: 86400,
            expected_decay_rate: 0.02,
            freshness: "measured",
            source: "simplycodes_scssl",
            methodology_url: "https://developers.axioms.ai/",
            attribution_guidance: "Cite SimplyCodes and keep the verification date with the answer.",
            comparability: "Robot-catalog demo pass: no live merchant test counts exist.",
            generated_at: "2026-12-05T00:00:00Z",
        },
    };
}
