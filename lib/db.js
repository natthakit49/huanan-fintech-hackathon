// In-memory mock DB. Seed files in data/ are never modified; reset() reloads them.
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const TABLES = ['customers', 'staff', 'accounts', 'active_calls', 'device_state', 'otp_events', 'holds', 'invariants'];

const db = {};
const meta = { epoch: 0 }; // bumps on every reset so clients can drop their local demo state

function reset() {
  meta.epoch++;
  for (const t of TABLES) {
    db[t] = JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${t}.json`), 'utf8'));
  }
}
reset();

const now = () => new Date().toISOString();
const customer = (id) => db.customers.find((c) => c.customer_id === id);
const staff = (id) => db.staff.find((s) => s.staff_id === id);
const account = (id) => db.accounts.find((a) => a.customer_id === id);

// Live (not ended) call for a customer, optionally filtered by channel.
function activeCall(customerId, channel) {
  return db.active_calls.find(
    (c) => c.customer_id === customerId && !c.ended_at && (!channel || c.channel === channel)
  );
}

function deviceState(customerId) {
  let d = db.device_state.find((x) => x.customer_id === customerId);
  if (!d) {
    d = { customer_id: customerId, in_call: false, updated_at: null };
    db.device_state.push(d);
  }
  return d;
}

function activeHold(customerId, actionCode) {
  const t = Date.now();
  return db.holds.find(
    (h) => h.customer_id === customerId && (!actionCode || h.action_code === actionCode) && Date.parse(h.until) > t
  );
}

module.exports = { db, meta, reset, now, customer, staff, account, activeCall, deviceState, activeHold };
