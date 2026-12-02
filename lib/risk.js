// P1: hold a risky transaction for 30 min only when ALL 3 signals are present:
// (1) device is in a call, (2) no Hua Nan staff call in the system, (3) risky action requested.
const { db, deviceState, activeCall, now } = require('./db');

const HOLD_MINUTES = 30;

function evaluate(customerId, actionCode) {
  const inCall = deviceState(customerId).in_call === true;
  const bankCall = Boolean(activeCall(customerId, 'CTI'));
  const signals = { in_call: inCall, no_bank_call: !bankCall, risky_action: true };
  if (inCall && !bankCall) {
    const until = new Date(Date.now() + HOLD_MINUTES * 60000).toISOString();
    const hold = { customer_id: customerId, action_code: actionCode, until, reason: 'IN_CALL_NO_BANK_CALL', created_at: now() };
    db.holds.push(hold);
    return { held: true, hold, signals };
  }
  return { held: false, hold: null, signals };
}

module.exports = { evaluate, HOLD_MINUTES };
