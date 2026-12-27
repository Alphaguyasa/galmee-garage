const KNOWN = [
  "bad_plate", "complaint_required", "customer_required", "customer_not_found", "mechanic_not_found",
  "vehicle_has_open_job", "job_not_found", "job_closed", "bad_qty", "item_not_found",
  "price_override_not_allowed", "bad_amount", "insufficient_stock", "part_not_found", "already_reversed",
  "description_required", "labour_not_found", "overpayment", "bad_status", "job_has_payments", "job_has_lines",
  "balance_due", "not_allowed", "not_demo_tenant", "already_loaded",
  "bay_taken", "bad_time", "owner_only", "not_found",
  "note_required", "bad_answer", "approval_not_found", "not_approved", "line_has_approval", "photo_locked",
  "discount_too_big", "reason_required", "payment_not_found", "bad_payment", "bad_date", "bad_day", "bad_due", "client_ref_reused", "send_limit", "supplier_not_found", "entry_not_found",
] as const;

export type GarageErrorKey = (typeof KNOWN)[number] | "mechanic_exists" | "bay_exists" | "sku_taken" | "part_exists" | "part_without_stock" | "shop_exists" | "locked" | "generic";

/** The garage may not record right now: the subscription is not paid (`locked`), or Galmee holds the account (`paused`). */
export function isWriteHold(message: string | undefined): boolean {
  return /^(locked|paused)$/.test(message?.trim() ?? "");
}

/** Turns a database error message into a translation key; anything unknown stays generic. */
export function garageErrorKey(message: string | undefined): GarageErrorKey {
  if (isWriteHold(message)) return "locked";
  return KNOWN.find((code) => message?.includes(code)) ?? "generic";
}
