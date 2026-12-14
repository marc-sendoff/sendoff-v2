import { T } from "../theme.js";
import { AIRPORTS } from "./trips.js";
import { WORLD_CITIES } from "./world-cities.js";

/* ---------- display currency ----------
   Every number in the catalog is USD. The app sets the viewer's currency from
   their origin (world-cities.js carries it) plus the day's rate from
   /api/rates, and fmt() converts at render. Fallback is USD, unconverted.
   Set once per render in App, read by every fmt() call site below it. */
let CUR = { code: "USD", rate: 1 };
const FMTS = new Map();
export function setCurrency(code, rate) {
  const r = Number(rate);
  CUR = { code: /^[A-Z]{3}$/.test(code || "") && r > 0 ? code : "USD", rate: /^[A-Z]{3}$/.test(code || "") && r > 0 ? r : 1 };
}
export const currency = () => CUR;
export const fmt = (n) => {
  let f = FMTS.get(CUR.code);
  if (!f) {
    try { f = new Intl.NumberFormat("en", { style: "currency", currency: CUR.code, minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
    catch { f = new Intl.NumberFormat("en", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
    FMTS.set(CUR.code, f);
  }
  return f.format(Math.round(Number(n) * CUR.rate));
};

/* ---------- Sendoff+ deal drops (sample data — live API later) ---------- */
export const DEALS = [
  { tripId: "cartagena", price: 198, was: 470, expires: "2 days", note: "Rare mistake-fare territory" },
  { tripId: "sanjuan", price: 118, was: 260, expires: "3 days", note: "Spring window just opened" },
  { tripId: "denver", price: 138, was: 310, expires: "5 days", note: "Midweek departures only" },
  { tripId: "lisbon", price: 398, was: 780, expires: "36 hrs", note: "Cheapest Europe fare this year" },
  { tripId: "tulum", price: 164, was: 340, expires: "4 days", note: "Beat the spring break surge" },
];
/* What Sendoff+ actually does today — nothing on this list is a promise the
   site can't keep. Texts, partner codes and "first month free" were here once
   and none of them exist; a perk that isn't real is a refund waiting to
   happen. "Deal drops" gets its origin filled in by the Plus modal. */
export const PLUS_PERKS = [
  ["🔓", "Every send unlocked", "All of them in your budget, not just the first few"],
  ["🔥", "Deal drops", "Every drop from your city, the day the fare lands"],
  ["🔔", "Fare alerts", "Watch a send, get one email when its fare drops"],
  ["⚡", "Live fares", "Real round-trip prices, refreshed a few times a day"],
  ["🎡", "Spin-Send", "The wheel picks your trip; book it and bank Send Points"],
  ["🎓", "Student deal", "College email? 5% off, every renewal"],
  ["✦", "Founders seats", "Go yearly and you're one of the first ten"],
];

/* ---------- geo helpers ---------- */
export const toRad = (d) => (d * Math.PI) / 180;
export function miles(lat1, lon1, lat2, lon2) {
  const R = 3959, dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
/* A drive under 40 miles is minutes, not "0 hr": Miami to Miami Beach is a
   half-hour across the causeway, not a flight. Town speeds, rounded to 5. */
const driveLabel = (mi) => (mi < 40
  ? `${Math.max(30, Math.round((mi / 30) * 60 / 5) * 5)} min drive`   // never under 30: city traffic is real
  : `${Math.max(1, Math.round(mi / 62))} hr drive`);

/* ---------- trains: Europe + UK (added 2026-12-14) ----------
   From a European origin to a European send the train is often as cheap as
   the flight and lands in the city centre. It is offered only when:
     1. both ends are in a country with real intercity rail (RAIL below),
     2. neither end is an island (Ibiza, Malta, Palma, Belfast...),
     3. it's about 6.5 hours or less, and
     4. (dropped Dec 14) price no longer gates it; the fare guess only picks
        the wording of the sheet tip. The headline price stays the flight.
   UK <-> mainland means Eurostar, so only France, Belgium, Netherlands.
   Time is a rough centre-to-centre average of Europe's fast lines
   (London-Paris 2h40, Paris-Amsterdam 3h20, Berlin-Munich 3h50); the fare
   is a fit to advance round trips (Madrid-Barcelona ~$90, Rome-Florence
   ~$55, London-Paris ~$100, London-Edinburgh ~$130). The headline price
   stays the flight, like the road-trip hack. */
const RAIL = new Set(["united kingdom", "france", "spain", "portugal", "italy", "germany", "netherlands", "belgium",
  "switzerland", "austria", "czechia", "poland", "hungary", "denmark", "sweden", "norway", "slovenia", "croatia", "slovakia", "luxembourg"]);
const EUROSTAR = new Set(["france", "belgium", "netherlands"]);
const ISLAND_ORIGIN = /^(palma|ibiza|menorca|tenerife|las palmas|lanzarote|fuerteventura|funchal|ponta delgada|cagliari|olbia|alghero|palermo|catania|trapani|belfast|derry|isle of man|jersey|guernsey|ajaccio|bastia|calvi|figari|bornholm|longyearbyen|kirkwall|sumburgh|stornoway)\b/i;
const ISLAND_TRIP = new Set(["ibiza", "malta", "canary", "santorini", "corfu", "iceland", "dublin", "croatia", "dubrovnik"]);
const ORIGIN_NAME = new Map(WORLD_CITIES.map((w) => [`${w.lat},${w.lon}`, w.name]));
/* Straight-line miles -> hours. Fast flat corridors run near 1.25x the
   crow-flies distance at ~100 mph average; the Alps, the Baltic, and lines
   without high-speed track (Spain-Portugal, Germany-Poland) are much slower.
   Fitted to real timetables: Madrid-Barcelona 2h30, Berlin-Prague 4h,
   Milan-Paris 7h, Berlin-Copenhagen 7h, Madrid-Lisbon 10h (dropped). */
const REGION = { "united kingdom": "uk", france: "core", belgium: "core", netherlands: "core", luxembourg: "core", germany: "core",
  switzerland: "alps", austria: "alps", italy: "it", spain: "es", portugal: "pt", denmark: "nordic", sweden: "nordic", norway: "nordic",
  poland: "east", czechia: "east", hungary: "east", slovakia: "east", slovenia: "east", croatia: "east" };
const ROUTE = { "uk-uk": 1.3, "core-uk": 1.25, "core-core": 1.25, "core-es": 1.35, "alps-core": 1.3, "core-it": 1.5, "core-east": 2.0,
  "alps-alps": 1.3, "alps-it": 1.5, "alps-east": 1.6, "alps-es": 2.0, "it-it": 1.25, "east-it": 2.0, "east-east": 1.6,
  "es-es": 1.0, "es-pt": 2.5, "pt-pt": 1.3, "es-it": 3.0, "nordic-nordic": 1.4 };
function routeFactor(a, b) {
  const [x, y] = [REGION[a], REGION[b]].sort();
  return ROUTE[`${x}-${y}`] ?? (x === "nordic" || y === "nordic" ? 3.0 : 2.5);
}
export function trainOption(t, oc) {
  if (!oc || t.driveOnly) return null;
  const from = originCountry(oc), to = tripCountry(t);
  if (!RAIL.has(from) || !RAIL.has(to)) return null;
  if (ISLAND_TRIP.has(t.id) || ISLAND_ORIGIN.test(ORIGIN_NAME.get(`${oc[0]},${oc[1]}`) || "")) return null;
  const channel = (from === "united kingdom") !== (to === "united kingdom");
  if (channel && !(EUROSTAR.has(from) || EUROSTAR.has(to))) return null;
  const mi = miles(oc[0], oc[1], t.lat, t.lon);
  if (mi < 40) return null;
  /* Eurostar leaves from London: the rest of the UK changes there (+1.5 h) */
  const ukCity = from === "united kingdom" ? ORIGIN_NAME.get(`${oc[0]},${oc[1]}`) || "" : String(t.city || "");
  const changeInLondon = channel && !/^London\b/.test(ukCity);
  const hours = (mi * routeFactor(from, to)) / 100 + (changeInLondon ? 1.5 : 0);
  if (hours > 6.5) return null;
  const uk = from === "united kingdom" && to === "united kingdom";
  const price = Math.round(((25 + 0.2 * mi) * (channel ? 1.5 : uk ? 1.3 : 1)) / 5) * 5;
  const flight = t.fareLive && t.breakdown ? t.breakdown.travel : fareEstimate(mi, from !== to);
  const h = Math.floor(hours), m = Math.round(((hours - h) * 60) / 10) * 10;
  const label = h === 0 ? `${Math.max(30, m)} min` : m === 60 ? `${h + 1}h` : m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
  /* Dec 14: Marc wants the train time on every Europe/UK card, so price no
     longer hides it; it only changes the wording of the tip in the sheet. */
  const driveH = Math.round(mi / 62 + (channel ? 1.5 : 0));
  return { hours, label, price, flight, cheaper: price < flight * 0.85, pricier: price > flight * 1.25, driveH: driveH <= 12 ? driveH : null };
}

export function modeLabel(t, oc) {
  if (!oc) return t.driveOnly ? "road trip · split gas" : "flight";
  const mi = miles(oc[0], oc[1], t.lat, t.lon);
  const driveH = Math.max(1, Math.round(mi / 62));
  const flightH = Math.max(1, mi / 480 + 0.6).toFixed(1);
  if (mi < 40) return driveLabel(mi);                       // you live there: no one flies 10 miles
  if (t.driveOnly) return `${driveLabel(mi)} · split gas`;
  const train = trainOption(t, oc);
  if (train) return `${flightH}h flight · ${train.label} train${train.driveH ? ` · ${train.driveH}h drive` : ""}`;
  if (t.canDrive && driveH <= 16) return `${flightH} hr flight · or ${driveH} hr drive`;
  return `${flightH} hr flight`;
}

/* ---------- flight estimate when there is no live fare ----------
   Every curated travel line in trips.js was priced FROM MIAMI. Once the
   world opened (Dec 10) that number is meaningless from Sydney or Tokyo, so
   when the puller has no live fare for this origin the flight is guessed
   from distance instead. Round trip, economy, about a month out, fitted to
   what the routes actually cost in Dec 2026:
     MIA–TPA ~$90, MIA–NYC ~$180, MIA–LAX ~$300, MIA–LHR ~$585,
     TYO–MIA ~$1,100, SYD–MIA ~$1,400, LON–PAR ~$150, MIA–NAS ~$150.
   Crossing a border adds a flat $60 (short international hops cost more
   than domestic ones of the same length). Live fares always win over this. */
const COUNTRY_ALIAS = { uk: "united kingdom", usa: "united states", "united states of america": "united states",
  uae: "united arab emirates", "czech republic": "czechia", "south korea": "korea, republic of" };
const normCountry = (c) => { const k = String(c || "").trim().toLowerCase(); return COUNTRY_ALIAS[k] || k; };
/* origin coords -> country name; curated US cities aren't in WORLD_CITIES so they fall through to United States */
const ORIGIN_COUNTRY = new Map(WORLD_CITIES.map((w) => [`${w.lat},${w.lon}`, normCountry(w.name.slice(w.name.lastIndexOf(",") + 1))]));
export const originCountry = (oc) => (oc ? ORIGIN_COUNTRY.get(`${oc[0]},${oc[1]}`) || "united states" : null);
export function tripCountry(t) {
  const c = String(t.city || "");
  if (/,\s*UK$/.test(c)) return "united kingdom";   // "London, UK" — two capitals, but not a state
  if (/,\s*[A-Z]{2}$/.test(c) || !c.includes(",")) return "united states";   // "Nashville, TN", "Yellowstone National Park"
  return normCountry(c.slice(c.lastIndexOf(",") + 1));
}
export function fareEstimate(mi, intl = false) {
  const longHaul = mi > 2500 ? 0.06 * (mi - 2500) : 0;
  const border = intl && mi < 2500 ? 60 : 0;
  return Math.max(60, Math.round((70 + 0.10 * mi + longHaul + border) / 5) * 5);
}
/* What the curated Miami line knows that distance doesn't: small islands and
   remote spots (Cozumel, Roatán, the Faroes, Galápagos) cost more than their
   mileage says. That premium is the curated line minus what the formula
   would have guessed from Miami, and it travels with the trip to every origin. */
const MIA = [25.76, -80.19];
function destinationPremium(t, curatedTravel) {
  const fromMia = fareEstimate(miles(MIA[0], MIA[1], t.lat, t.lon), tripCountry(t) !== "united states");
  return Math.max(0, Math.round(curatedTravel - fromMia));
}

/* Origin-aware "where the money goes". The data's breakdown assumes a
   typical origin — re-figure the travel line from where you actually live.
   Gas math: round trip at ~$0.14/mi (25 mpg, $3.50/gal), split across the
   ACTUAL crew. Flyable trips are PRICED AS FLYING (the headline number must
   match what the Flights button shows) — when driving is cheaper, that comes
   back as driveGas/driveH so the UI can pitch the road trip as the savings
   tip instead of silently baking it into the math (decided 2026-08-31).
   The travel line is: the live fare if pricing.js found one (t.fareLive /
   priceSource "live"), else the distance estimate above; the curated Miami
   number only survives when there is no origin at all. */
export function originBreakdown(t, oc, crew = 4) {
  const b = t.breakdown;
  const none = { mode: "fly", driveGas: null, driveH: null };
  if (!b) return { breakdown: b, total: t.cost, local: false, ...none };
  /* No origin: the lines still add up to the total (pricing.js may have
     swapped the travel line for a live fare or split the stay by crew). */
  if (!oc) return { breakdown: b, total: b.travel + b.stay + b.food + b.fun, local: false, ...none };
  const mi = miles(oc[0], oc[1], t.lat, t.lon);
  const split = Math.max(1, Math.round(crew) || 1);
  const gas = Math.max(20, Math.round((mi * 2 * 0.14) / split / 5) * 5);
  const live = Boolean(t.fareLive) || t.priceSource === "live";
  let travel = b.travel, mode = "fly", driveGas = null, driveH = null;
  if (mi < 40) { travel = 15; mode = "local"; } /* you live there — it's rideshare money */
  else if (t.driveOnly) { travel = gas; mode = "drive"; }
  else {
    if (!live) travel = fareEstimate(mi, originCountry(oc) !== tripCountry(t)) + destinationPremium(t, t.curatedTravel ?? b.travel);
    if (t.canDrive && mi / 62 <= 16 && gas < travel) {
      driveGas = gas; driveH = Math.round(mi / 62); /* flying stays the priced path */
    }
  }
  const total = travel + b.stay + b.food + b.fun;
  return { breakdown: { ...b, travel }, total, local: mi < 40, mode, driveGas, driveH };
}

/* ============================================================
   AFFILIATE CONFIG — the only block you edit to start earning.
   Paste your IDs between the quotes. Leave "" and that partner
   is simply skipped, so the site works fine before approval.

   WHERE TO GET EACH ID:
   • travelpayouts  → travelpayouts.com → Profile → your marker (e.g. "654321")
     One marker powers Kiwi flights, Hostelworld, Booking.com,
     GetYourGuide and Discover Cars below.
   • bookingAid     → inside Travelpayouts, join the Booking.com program;
     it gives an "aid" number. If blank, Booking is skipped.
   ============================================================ */
/* ============================================================
   STRIPE — Sendoff+ subscription payment links.
   Create two Payment Links in Stripe (one monthly, one yearly),
   paste the URLs here. Leave blank and the button stays in
   demo mode instead of sending anyone to a broken checkout.
   ============================================================ */
export const STRIPE = {
  monthly: "",   // ← paste the $3.99/month payment link
  yearly: "",    // ← paste the $34.99/year payment link
};

/* The Sendoff+ access code moved server-side: gate service /api/plus-code,
   PLUS_ACCESS_CODE in gate.env. Never put it back in the bundle. */

export const AFF = {
  travelpayouts: "763771",   // real account marker — verified live 2026-08-30 (sp.booking.com attribution); 561612 was a never-used placeholder
  bookingAid: "",            // ← paste Booking.com aid here once approved
};

export const tp = (base, params = {}) => {
  const u = new URL(base);
  Object.entries(params).forEach(([k, v]) => v && u.searchParams.set(k, v));
  if (AFF.travelpayouts) u.searchParams.set("marker", AFF.travelpayouts);
  return u.toString();
};

/* Cities where Go City sells an all-in-one attraction pass */
export const GOCITY = ["New York","Las Vegas","Los Angeles","San Diego","San Francisco","Chicago","Boston",
  "Miami","Orlando","New Orleans","Washington DC","Philadelphia","Seattle","Dallas","Atlanta","Toronto",
  "Cancún","London","Paris","Rome","Barcelona","Madrid","Berlin","Amsterdam","Dublin","Lisbon","Vienna",
  "Copenhagen","Stockholm","Istanbul","Dubai","Sydney","Singapore","Bangkok","Hong Kong","Tokyo"];

/* Booking links — partners you're approved for.
   NOTE: these point at each partner's own site. Prefilled search URLs get
   changed by these companies often, so we link to the real page and tell
   the user what to search. Travelpayouts Drive tags the click either way. */
/* ============================================================
   PARTNER LINKS — paste the tracked link Travelpayouts gives you
   ("Generate links" → copy the short link) between the quotes.
   These carry your tracking, so clicks actually count.
   Leave one blank and that button simply won't show.
   ============================================================ */
export const PARTNER = {
  klook:       "https://klook.tpk.lv/FfTSyUDu",  // stays + things to do
  kiwi:        "https://kiwi.tpk.lv/gBLy8AtE",   // flights
  aviasales:   "https://aviasales.tpk.lv/HHI5qNeP",   // compare flights
  gettransfer: "https://gettransfer.tpk.lv/zwUZenfu",   // airport rides
  gocity:      "https://gocity.tpk.lv/Huu45SLc",   // city passes
  wegotrip:    "https://wegotrip.tpk.lv/x5gPZwS7",   // audio tours
  omio:        "",   // ← trains in Europe: join Omio in Travelpayouts, paste the tpk.lv link. Blank = Rome2Rio compare link, no commission
};

/* --- Deep links (2026-08-29): land people on RESULTS for their exact trip
   instead of partner homepages. The affiliate ids below are extracted from
   what the tpk.lv shortlinks actually redirect through, so attribution is
   identical to the old buttons. Each format was verified live; partners
   with no verified deep format keep their homepage shortlink. --- */
const DEEP = {
  aviasalesMarker: "763771",
  kiwiAffilid: "travelpayoutsdeeplink_sendoff-site.netlify.app_1ef0fee63cf6472d94dbbc66c-763771",
  klookAid: "api|13694|e21869b8848343fd8345186a5-763771|pid|763771",
};
const IATA = (c) => /^[A-Z]{3}$/.test(c || "");
const ddmm = (iso) => { const [, m, d] = iso.split("-"); return `${d}${m}`; };

export function deepFlights(originCode, destCode, dates, pax) {
  if (!dates.out || !dates.back || !IATA(originCode) || !IATA(destCode)) return null;
  return `https://www.aviasales.com/search/${originCode}${ddmm(dates.out)}${destCode}${ddmm(dates.back)}?passengers=${pax || 1}&marker=${DEEP.aviasalesMarker}`;
}
export function deepKiwi(originCode, destCode, dates) {
  if (!destCode) return null;
  const u = new URL("https://www.kiwi.com/deep");
  u.searchParams.set("affilid", DEEP.kiwiAffilid);
  if (originCode) u.searchParams.set("from", originCode);
  u.searchParams.set("to", destCode);
  if (dates.out) u.searchParams.set("departure", dates.out);
  if (dates.back) u.searchParams.set("return", dates.back);
  return u.toString();
}
export function deepKlook(query) {
  const target = `https://www.klook.com/en-US/search/result/?query=${encodeURIComponent(query)}`;
  return `https://affiliate.klook.com/redirect?aid=${encodeURIComponent(DEEP.klookAid)}&k_site=${encodeURIComponent(target)}`;
}

export function bookLinks(t, origin, oc, friends, dates) {
  const links = [];
  const mi = oc ? miles(oc[0], oc[1], t.lat, t.lon) : null;
  const driveH = mi ? Math.round(mi / 62) : null;
  const cityOnly = t.name.split(",")[0].trim();   // keeps multi-stop names like "Cancún → Tulum"
  const originCode = AIRPORTS[origin] || origin;
  const hasDates = dates.out && dates.back;
  const when = hasDates ? `${dates.out} → ${dates.back}` : "your dates";

  if (t.fly && PARTNER.kiwi) {
    links.push({ label: "Flights", sub: `${originCode} → ${t.fly}, ${when} — opens prefilled`,
      emoji: "✈️", color: T.cobalt, dark: true,
      url: deepKiwi(originCode, t.fly, dates) || PARTNER.kiwi });
  }
  if (t.fly && PARTNER.aviasales) {
    links.push({ label: "Compare flights", sub: `Same route, ${when} — check both prices`,
      emoji: "🔍", color: "#B8A9E8",
      url: deepFlights(originCode, t.fly, dates, friends) || PARTNER.aviasales });
  }
  const train = trainOption(t, oc);
  if (train) {
    const originCity = String(origin).split(",")[0].trim();
    links.push({ label: "Trains", sub: `${originCity} → ${cityOnly}, about ${train.label} centre to centre${PARTNER.omio ? "" : " — every operator, one search"}`,
      emoji: "🚆", color: "#C9E4A0",
      url: PARTNER.omio || `https://www.rome2rio.com/s/${encodeURIComponent(originCity)}/${encodeURIComponent(cityOnly)}` });
  }
  if (PARTNER.klook) {
    links.push({ label: "Stays", sub: `${cityOnly} results open ready — ${friends} ${friends === 1 ? "guest" : "guests"}, ${when}`,
      emoji: "🏨", color: "#9BD3AE", url: deepKlook(cityOnly) });
    links.push({ label: "Things to do", sub: `${cityOnly} — tours, tickets, day trips, ready to browse`,
      emoji: "🎟️", color: "#FFB088", url: deepKlook(cityOnly) });
  }
  if (PARTNER.gocity && GOCITY.some((c) => cityOnly.toLowerCase().includes(c.toLowerCase()))) {
    links.push({ label: "City pass", sub: `Pick ${cityOnly} — one pass covers the big attractions`,
      emoji: "🎫", color: T.sun, url: PARTNER.gocity });
  }
  if (PARTNER.wegotrip) {
    links.push({ label: "Audio tours", sub: `Search ${cityOnly} — self-guided, a few dollars`,
      emoji: "🎧", color: "#8FD8E8", url: PARTNER.wegotrip });
  }
  if (t.fly && PARTNER.gettransfer) {
    links.push({ label: "Airport ride", sub: friends > 1 ? `${t.fly} → ${cityOnly}, split ${friends} ways` : `${t.fly} → ${cityOnly}`,
      emoji: "🚐", color: "#E8A0BF", url: PARTNER.gettransfer });
  }
  if (t.driveOnly && driveH) {
    links.push({ label: "The drive", sub: friends > 1 ? `~${driveH} hr from ${origin} · split gas ${friends} ways` : `~${driveH} hr from ${origin}`,
      emoji: "🚗", color: T.sun,
      url: `https://www.google.com/maps/dir/${encodeURIComponent(origin)}/${encodeURIComponent(t.city)}` });
  }
  return links;
}

/* The Launch Giveaway: accounts made in launch week are in the draw. One
   place for the dates so the top bar, the Plus modal and sign-up agree. */
export const GIVEAWAY = { from: "2026-11-01", to: "2026-11-07" };   // closed Nov 8 12:00 am ET, drawn Nov 8 (#12 Meshi)
export const giveawayOpen = (now = new Date()) => { const d = now.toISOString().slice(0, 10); return d >= GIVEAWAY.from && d <= GIVEAWAY.to; };

/* Founders 24-hour offer (Nov 8 2026): take a Founders seat before 11:59 pm ET
   and Sendoff puts $150 toward your first send — solo, or $75 each for you
   and a friend. One per account, booked through the site, travel within 90
   days, while the seats last. */
/* Holiday season: snow, string lights and a hat on the plane. `?holiday=0`
   turns it off for a look at the plain site, `?holiday=1` previews it. */
export const HOLIDAY = { from: "2026-11-17", to: "2026-12-31" };
export const holidayOn = (now = new Date()) => {
  const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("holiday") : null;
  if (q === "0") return false; if (q === "1") return true;
  const d = now.toISOString().slice(0, 10); return d >= HOLIDAY.from && d <= HOLIDAY.to;
};
export const FOUNDERS_OFFER = { until: "2026-11-09T04:59:59Z", amount: 150 };
export const foundersOfferOpen = (now = new Date()) => now.getTime() < Date.parse(FOUNDERS_OFFER.until);

/* Group-chat share text */
export function shareText(t, origin, oc, friends, dates) {
  const dstr = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const when = dates.out && dates.back ? `📅 ${dstr(dates.out)} → ${dstr(dates.back)}` : `📅 dates — vote below`;
  return [
    `🛫 TRIP DROP: ${t.img} ${t.name.toUpperCase()}`,
    `"${t.tag}"`,
    ``,
    friends > 1
      ? `💸 ${fmt(t.cost)}/person · ${fmt(t.cost * friends)} total for ${friends} of us`
      : `💸 ${fmt(t.cost)} all in`,
    `📍 ${t.days} days from ${origin} · ${modeLabel(t, oc)}`,
    when,
    ``,
    `The move: ${t.plan[0].replace(/^Day 1 — /, "")}`,
    ``,
    `Reply 🔥 if you're in. Planned on Sendoff ✈️`,
    `https://sendofftrips.com/?trip=${t.id}`,
  ].join("\n");
}

/* Personal Sendoff fee by membership: Founders $5, Plus $7, everyone else
   $10. Quoted on the form and in the request email; nothing is charged online. */
export const PERSONAL_FEE = { founder: 5, plus: 7, free: 10 };
export const personalFee = (plan) => PERSONAL_FEE[plan] ?? PERSONAL_FEE.free;

/* The Big Send planning fee, per person, by the applicant's membership. */
export const BIG_SEND_FEE = { founder: 10, plus: 15, free: 20 };
export const bigSendFee = (plan) => BIG_SEND_FEE[plan] ?? BIG_SEND_FEE.free;

export const CUSTOM_CONTACT_EMAIL = "support@sendofftrips.com";
export const INSTAGRAM_HANDLE = "sendoff.trips";
export const INSTAGRAM_URL = "https://www.instagram.com/sendoff.trips/";
/* Formspree endpoint — requests from both forms get emailed here automatically */
export const FORM_ENDPOINT = "https://formspree.io/f/xbgrovlz";

/* Send a request to Formspree. Returns true if it went through. */
window.__SENDOFF_LAST_ERROR = "";
export async function sendRequest(kind, fields) {
  try {
    const fd = new FormData();
    fd.append("_subject", kind);
    fd.append("request_type", kind);
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      body: fd,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      let detail = "HTTP " + res.status;
      try {
        const j = await res.json();
        if (j && j.errors) detail += " — " + j.errors.map((e) => e.message).join("; ");
      } catch (e) {}
      window.__SENDOFF_LAST_ERROR = detail;
      return false;
    }
    return true;
  } catch (e) {
    window.__SENDOFF_LAST_ERROR = (e && e.message) ? e.message : String(e);
    return false;
  }
}

/* ---------- Spin-Send clock ----------
   Mirrors gate/src/spins.js (SPIN_EPOCH / SPIN_CYCLE_MS). The server is the
   authority; these exist so a browser that cannot reach it still counts down
   to the same shared reset. Change both together. */
export const SPIN_EPOCH = Date.UTC(2026, 8, 9, 0, 0, 0);
export const SPIN_CYCLE_MS = 36 * 60 * 60 * 1000;
export const FREE_SPINS = 3;
export function spinCycle(now = Date.now()) {
  const index = Math.floor((now - SPIN_EPOCH) / SPIN_CYCLE_MS);
  return { index, resetsAt: SPIN_EPOCH + (index + 1) * SPIN_CYCLE_MS };
}
/* "12h 04m" style countdown; under a minute reads "any second". */
export function untilText(ts, now = Date.now()) {
  const ms = Math.max(0, ts - now);
  if (ms < 60_000) return "any second";
  const h = Math.floor(ms / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
