const { test } = require("node:test"),
  assert = require("node:assert/strict");
const url = process.env.TEST_URL || "http://127.0.0.1:3211";
async function call(role, action, fields = {}, status = 200) {
  const r = await fetch(url + "/api", {
    method: "POST",
    headers: { cookie: "gb=" + role, "content-type": "application/json" },
    body: JSON.stringify({ action, ...fields }),
  });
  const text = await r.text();
  assert.equal(r.status, status, text.slice(0, 250));
  return JSON.parse(text);
}
test("Demo approval, pricing, conflict, pickup, review and cancellation", async () => {
  const initial = await call("", "state");
  assert.ok(initial.demo);
  const bike = {
    name: "Test " + Date.now(),
    price: 210,
    type: "Road",
    city: "Chennai",
    notes: "Test",
    color: "#116644",
  };
  await call("Renter", "save", bike, 403);
  const owner = await call("Owner", "save", bike);
  const id = owner.bikes.find((b) => b.name === bike.name).id;
  const start = owner.today,
    booking = { id, start, end: start, total: 210 };
  await call("Renter", "book", booking, 409);
  await call("Owner", "approve", { id }, 403);
  await call("Admin", "approve", { id });
  await call("Renter", "book", { ...booking, total: 1 }, 409);
  const attempts = await Promise.allSettled([
    call("Renter", "book", booking),
    call("Renter", "book", booking),
  ]);
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  await call("Renter", "book", booking, 409);
  const trip = {
    id: attempts.find((x) => x.status === "fulfilled").value.trips[0].id,
  };
  await call("Renter", "pickup", trip, 403);
  await call("Owner", "pickup", trip);
  await call("Owner", "return", trip);
  const review = { ...trip, rating: 5, comment: "Test ride" };
  await call("Renter", "review", review);
  await call("Renter", "review", review, 403);
  const future = await call("Renter", "book", {
    id,
    start: "2099-01-01",
    end: "2099-01-02",
    total: 420,
  });
  assert.equal(
    (await call("Renter", "cancel", { id: future.trips[0].id })).trips[0]
      .canceled,
    1,
  );
  await call("Owner", "toggle", { id });
});
test("Homepage", async () => assert.equal((await fetch(url)).status, 200));
test("Render catalog and role dashboards with served JS", async () => {
  const vm = require("node:vm");
  const nodes = {};
  const document = {
    querySelector: (key) => (nodes[key] ??= {}),
    addEventListener() {},
  };
  const context = vm.createContext({
    document,
    fetch: (path, init) => fetch(url + path, init),
    alert: assert.fail,
  });
  for (const file of ["/art.js", "/app.js"])
    await vm.runInContext(await (await fetch(url + file)).text(), context);
  assert.match(nodes["#results"].innerHTML, /Trek Marlin/);
  for (const role of ["Owner", "Admin", "Renter"]) {
    context.data = await call("", "demo", { role });
    vm.runInContext("state=data;page='dash';render()", context);
    assert.match(
      nodes.main.innerHTML,
      new RegExp(role.toUpperCase() + " DASHBOARD"),
    );
  }
});
