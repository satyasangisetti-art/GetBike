const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog");
let state,
  page = "home",
  filter = {},
  category = "All bikes",
  role = "Renter",
  pending = null;
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;")
    .replaceAll(">", "&gt;");
const money = (n) => "₹" + n.toLocaleString("en-IN");
const types = ["Mountain", "Road", "Hybrid"];
const icon = (path) =>
  `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const pin = icon(
  "M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10",
);
const cal = icon("M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21");
const btn = (label, act, cls = "", id = "") =>
  `<button type="button" data-act="${act}" data-id="${id}" class="${cls}">${label}</button>`;
function error(message) {
  const el = modal.open ? $("dialog .error") : $("main .error");
  if (el) el.textContent = message;
  else alert(message);
}
async function api(action, data = {}) {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, action }),
  });
  const result = await res.json();
  if (result.error) throw Error(result.error);
  state = result;
}
function render() {
  const { user, today } = state;
  $("header").innerHTML =
    `<nav>${btn(icon("M9 16A4 4 0 1 1 1 16A4 4 0 1 1 9 16M23 16A4 4 0 1 1 15 16A4 4 0 1 1 23 16M5 16L10 8L14 16H5M19 16L15 4H12M7 6H11M10 8H16") + "Get<span>Bike</span>", "home", "logo")}
 ${btn("Explore bikes", "explore", "link")}${btn("How it works", "help", "link")}<div class="space"></div>
 ${user ? btn(user.role + " dashboard", "dash", "navy") + btn("Log out", "logout") : btn("Login / Sign up", "Renter") + btn("List your bike ↗", "Owner", "navy")}</nav>`;
  if (page === "dash" && user) return dashboard();
  main.innerHTML = `<div class="hero">${scenery()}<div class="bigbike">${cycle("#ea5420", "Road")}</div><div class="wrap intro">
 <div class="tag"> <i></i> PEDAL BICYCLES · DEMO CHECKOUT</div>
 <h1>Find your<br>perfect <em>ride.</em></h1><p>Rent a bicycle from locals or earn money<br>by sharing yours.</p></div></div>
 <div class="wrap"><form id="search"><label>${pin}<span>Location<input list="cities" name="city" placeholder="All cities" value="${esc(filter.city)}"></span></label>
 <datalist id="cities">${[...new Set(state.bikes.filter((b) => b.active && b.approved).map((b) => b.city))].map((c) => '<option value="' + esc(c) + '">').join("")}</datalist>
 ${["start", "end"].map((k, i) => `<label>${cal}<span>${i ? "Return date" : "Pickup date"}<input name="${k}" type="date" min="${today}" value="${filter[k] || ""}"></span></label>`).join("")}
 <button class="orange">${icon("M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M16 16L22 22")} Find Bikes</button></form><div class="error"></div>
 <div id="results"></div></div>`;
  results();
}
let model = "",
  limit = "",
  sort = "";
function results() {
  const bikes = state.bikes.filter(
    (b) =>
      b.active &&
      b.approved &&
      (category === "All bikes" || category === b.type) &&
      b.city.toLowerCase().includes((filter.city || "").toLowerCase()) &&
      (!filter.start || !busy(b.id, filter)),
  );
  const filtered = bikes.filter(
    (b) =>
      b.name.toLowerCase().includes(model.toLowerCase()) &&
      (!limit || b.price <= Number(limit)),
  );
  if (sort)
    filtered.sort((a, b) =>
      sort === "Highest rated"
        ? Number(b.rating) - Number(a.rating)
        : sort === "Lowest price"
          ? a.price - b.price
          : b.price - a.price,
    );
  $("#results").innerHTML =
    `<div class="row"><h2>Explore bikes</h2><div class="tabs">${["All bikes", ...types].map((t) => btn(t, "type", category === t ? "navy" : "outline", t)).join("")}</div></div>
 <form class="filters" id="refine"><input name="model" aria-label="Brand or model" placeholder="Brand or model" value="${esc(model)}"><input name="limit" aria-label="Daily budget" placeholder="Max ₹ per day" type="number" min="1" value="${esc(limit)}"><select name="sort" aria-label="Sort">${["Recently added", "Lowest price", "Highest price", "Highest rated"].map((x) => "<option " + (sort === x ? "selected" : "") + ">" + x + "</option>").join("")}</select><button class="navy">Apply</button></form>
 <div class="grid">${filtered.map((b) => card(b, false)).join("") || "<p>No matches. Try another city, type or date.</p>"}</div>`;
}
const busy = (id, f) =>
  state.busy.some((t) => t.bike === id && t.start <= f.end && t.end >= f.start);
function card(b, manage) {
  return `<article><button class="picture ${b.type}" data-act="${manage ? "edit" : "detail"}" data-id="${b.id}" aria-label="View ${esc(b.name)}"><small>${b.type} · ${b.rating ? "★ " + Number(b.rating).toFixed(1) : "New"} ${b.approved ? "" : "· Pending approval"}</small>${cycle(b.color, b.type)}</button>
 <section><h3>${esc(b.name)}</h3><div class="muted">${pin} ${esc(b.city)} ${b.owner ? "" : " · Sample"}</div>
 <div class="row"><div><strong>${money(b.price)}</strong> / day</div>${manage ? btn("Edit", "edit", "", b.id) + btn(b.active ? "Pause" : "Resume", "toggle", "outline", b.id) : btn("View bike →", "detail", "navy", b.id)}</div></section></article>`;
}
function dashboard() {
  const { user, bikes, trips, today } = state,
    owner = user.role === "Owner",
    mine = bikes.filter((b) => b.owner === user.id);
  main.innerHTML = `<div class="wrap dash">${user.role === "Admin" ? moderation() : ""}<div class="tag">${user.role.toUpperCase()} DASHBOARD</div><div class="row"><h2>Welcome, ${esc(user.name)}</h2>${owner ? btn("+ List a bike", "edit", "orange") : btn("Explore bikes", "explore", "orange")}</div>
 <p class="summary">${owner ? "Rental income" : "Rental payments"} · Demo &nbsp; <strong>${money(trips.reduce((n, t) => n + (t.canceled ? 0 : t.total), 0))}</strong></p>
 ${owner ? '<h2>My bicycles</h2><div class="grid">' + (mine.map((b) => card(b, true)).join("") || "<p>List your first bike to start taking bookings.</p>") + "</div>" : ""}
 <h2>${owner ? "Incoming bookings" : "My bookings"}</h2><div class="error"></div>
 ${trips.map((t) => `<div class="row trip"><div><b>${esc(t.name)}</b> · ${esc(owner ? t.guest : t.city)}<p>${t.start} to ${t.end}</p></div><span>${money(t.total)} · ${t.canceled ? "Canceled · Demo refunded" : t.stage}</span>${user.role === "Renter" && !t.canceled && t.start > today ? btn("Cancel booking", "cancel", "outline", t.id) : tripActions(t)}</div>`).join("") || "<p>No bookings yet.</p>"}</div>`;
}
function show(html) {
  $("dialog section").innerHTML =
    html + '<div class="error" role="alert"></div>';
  if (!modal.open) modal.showModal();
}
const input = (label, name, type = "text", v = "", extra = "") =>
  `<label>${label}<input required type="${type}" name="${name}" value="${esc(v)}" ${extra}></label>`;
function auth(create = false) {
  if (state.demo)
    return show(
      "<h2>Local demo</h2><p>Shared development accounts. No real payments or personal information.</p>" +
        ["Renter", "Owner", "Admin"]
          .map((x) => btn("Continue as " + x, "persona", "navy", x))
          .join(""),
    );

  show(`<h2>${role} ${create ? "sign up" : "login"}</h2><p>${role === "Owner" ? "List your bicycle and track rental income." : "Book bicycles and manage your trips."}</p>
 <form id="${create ? "register" : "login"}">${create ? input("Name", "name") : ""}${input("Email", "email", "email")}${input("Password", "password", "password", "", 'minlength="8" placeholder="8+ characters"')}<button class="orange">${create ? "Create account" : "Log in"}</button></form>
 ${btn(create ? "Already registered? Log in" : "New here? Create account", create ? "login" : "register")}${btn("Switch to " + (role === "Owner" ? "renter" : "owner") + " login", "switch")}`);
}
function detail(b) {
  if (state.user?.role === "Owner")
    return show(
      "<h2>Owner preview</h2><p>" +
        esc(b.notes) +
        "</p>Log out and use a renter account to book.",
    );
  const start = filter.start || state.today,
    end = filter.end || start;
  show(`<h2>${esc(b.name)}</h2><div class="preview">${cycle(b.color, b.type)}</div>${esc(b.city)} · ${esc(b.host || "Sample owner")} · ${money(b.price)}/day<p>${esc(b.notes)}</p>
 <form id="book" data-id="${b.id}">${input("Pickup", "start", "date", start, "min=" + state.today)}${input("Return", "end", "date", end, "min=" + start)}<b id="total"></b><small>Both dates count. Cancel before pickup day. Demo only, no money moves.</small><button class="orange"></button></form>`);
  quote();
}
function quote() {
  const f = $("#book"),
    b = state.bikes.find((b) => b.id == f.dataset.id),
    s = f.elements.start.value,
    e = f.elements.end;
  e.min = s;
  if (e.value < s) e.value = s;
  const days = 1 + (Date.parse(e.value) - Date.parse(s)) / 86400000;
  const taken = busy(b.id, { start: s, end: e.value });
  f.dataset.total = days * b.price;
  $("#total").textContent = taken
    ? "Unavailable on these dates"
    : days
      ? days + " day(s) · " + money(days * b.price)
      : "Choose dates";
  f.querySelector("button").disabled = taken || !days;
  f.querySelector("button").textContent = state.user
    ? "Pay & book (demo)"
    : "Log in to book";
}
document.addEventListener("change", (e) => {
  if (e.target.closest("#book")) quote();
});
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const a = el.dataset.act,
    id = Number(el.dataset.id),
    b = state.bikes.find((x) => x.id === id);
  try {
    if (a === "info")
      return show(
        "<h2>" + esc(el.dataset.id) + "</h2><p>" + info(el.dataset.id) + "</p>",
      );
    if (a === "persona") {
      await api("demo", { role: el.dataset.id });
      modal.close();
      page = "dash";
      render();
      const selected = state.bikes.find((x) => x.id === pending);
      pending = null;
      if (selected && state.user.role === "Renter") detail(selected);
      return;
    }
    if (a === "review")
      return show(
        '<h2>Rate this ride</h2><form id="review" data-id="' +
          id +
          '">' +
          input("Stars", "rating", "number", 5, "min=1 max=5") +
          input("Comment", "comment") +
          '<button class="orange">Submit review</button></form>',
      );
    if (["approve", "suspend", "pickup", "return"].includes(a)) {
      await api(a, { id, target: el.dataset.id });
      render();
      return;
    }
    if (a === "close") return modal.close();
    if (a === "help")
      return show(
        "<h2>How it works</h2><h3>Rent a bike</h3><p>Choose a city and dates, select a bike and sign in as a renter to make a demo payment.</p><h3>Share your bike</h3><p>Choose List your bike and create an owner account. Set your daily rate and track reservations in your dashboard. Use separate emails for each role. All payments and earnings are simulated.</p>",
      );
    if (a === "type") {
      category = el.dataset.id;
      return results();
    }
    if (a === "detail") return detail(b);
    if (["Owner", "Renter"].includes(a)) {
      pending = null;
      role = a;
      return auth();
    }
    if (a === "switch") {
      pending = null;
      role = role === "Owner" ? "Renter" : "Owner";
      return auth();
    }
    if (["login", "register"].includes(a)) return auth(a === "register");
    if (a === "edit")
      return show(`<h2>${b ? "Edit listing" : "List a bike"}</h2><form id="save" data-id="${id}">${input("Bicycle model", "name", "text", b?.name)}${input("Pickup city", "city", "text", b?.city)}
 <label>Type<select name="type">${types.map((t) => "<option " + (b?.type === t ? "selected" : "") + ">" + t + "</option>").join("")}</select></label>${input("Frame color", "color", "color", b?.color || "#ef5c23")}${input("Daily rate (₹)", "price", "number", b?.price, "min=1 max=100000")}${input("Description & pickup instructions", "notes", "text", b?.notes, "maxlength=500")}<button class="orange">Save listing</button></form>`);
    if (
      a === "cancel" &&
      !confirm("Cancel this booking and refund the demo payment?")
    )
      return;
    await api(["toggle", "cancel", "logout"].includes(a) ? a : "state", { id });
    page = ["dash", "toggle", "cancel"].includes(a) ? "dash" : "home";
    if (a === "home" || a === "logout") {
      filter = {};
      category = "All bikes";
    }
    render();
    if (a === "explore") $("#search").scrollIntoView({ block: "start" });
    else if (a !== "toggle") window.scrollTo(0, 0);
  } catch (e) {
    error(e.message);
  }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target,
    p = Object.fromEntries(new FormData(f)),
    a = f.id;
  try {
    if (a === "refine") {
      model = p.model;
      limit = p.limit;
      sort = p.sort === "Recently added" ? "" : p.sort;
      return results();
    }
    if (a === "search") {
      if (p.start && !p.end) p.end = p.start;
      if (p.end && (!p.start || p.end < p.start))
        throw Error("Select a pickup date on or before return.");
      filter = { ...p, city: p.city.trim() };
      await api("state");
      render();
      return $("#search").scrollIntoView();
    }
    if (a === "book" && !state.user) {
      pending = Number(f.dataset.id);
      filter = { ...filter, ...p };
      role = "Renter";
      return auth();
    }
    f.querySelector("button").disabled = true;
    await api(a, {
      ...p,
      role,
      id: Number(f.dataset.id),
      price: Number(p.price),
      total: Number(f.dataset.total),
    });
    modal.close();
    page = "dash";
    render();
    window.scrollTo(0, 0);
    if (pending) {
      const bike = state.bikes.find((b) => b.id === pending);
      pending = null;
      if (bike) detail(bike);
    }
  } catch (err) {
    f.querySelector("button").disabled = false;
    error(err.message);
  }
});
function moderation() {
  return (
    "<h2>Platform overview</h2><p>" +
    state.users.length +
    " members · " +
    state.bikes.length +
    " bicycles · " +
    state.trips.length +
    " bookings</p><details open><summary>Listing approvals</summary>" +
    state.bikes
      .map(
        (b) =>
          '<div class="row trip">' +
          esc(b.name) +
          " · " +
          esc(b.city) +
          " · " +
          money(b.price) +
          btn(b.approved ? "Disable" : "Approve", "approve", "outline", b.id) +
          "</div>",
      )
      .join("") +
    "</details><details><summary>Member accounts</summary>" +
    state.users
      .filter((u) => u.role !== "Admin")
      .map(
        (u) =>
          '<div class="row trip">' +
          esc(u.name) +
          " · " +
          u.role +
          btn(
            u.suspended ? "Reactivate" : "Suspend",
            "suspend",
            "outline",
            esc(u.id),
          ) +
          "</div>",
      )
      .join("") +
    "</details>"
  );
}
function tripActions(t) {
  if (t.canceled) return "";
  if (state.user.role === "Renter")
    return t.stage === "Completed" && !t.rating
      ? btn("Review", "review", "outline", t.id)
      : "";
  if (t.stage === "Confirmed" && t.start <= state.today)
    return btn("Picked up", "pickup", "outline", t.id);
  return t.stage === "Active" ? btn("Returned", "return", "outline", t.id) : "";
}
function info(key) {
  return {
    About:
      "GetBike connects local pedal bicycle owners and renters across India.",
    Contact: esc(
      state.support || "Support email is not configured for this demo.",
    ),
    FAQ: "Choose 1–30 calendar days. Both dates count in Indian time. Owners can pause listings. No real payment or deposit is collected.",
    Terms:
      "Draft for review. Demo reservations only. Inspect the bicycle before pickup and return it as agreed. Liability and damage terms are pending review.",
    Privacy:
      "Draft for review. Profiles, reviews and reservations are stored. Owners can see renter display names. Retention and deletion procedures are pending review.",
    Refunds:
      "Draft for review. Cancel before pickup day for a simulated full refund. No money changes hands.",
  }[key];
}
api("state")
  .then(render)
  .catch((e) => error(e.message));
