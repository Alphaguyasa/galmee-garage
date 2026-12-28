import { z } from "zod";
import { plateKey } from "@/lib/plate";
import { COUNT_REASONS } from "@/lib/stock-count";
import { plainTyped } from "@/lib/galmee/typed-number";

/** Numbers as people type them: "1,250.50" and "12,5". */
const typed = <T extends z.ZodType>(number: T) => z.preprocess(plainTyped, number);

export const MIN_PASSWORD = 10;

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().max(128),
});

export const signupSchema = credentialsSchema.extend({
  password: z.string().min(MIN_PASSWORD).max(128),
});

// Ethiopian mobile/landline: 09xxxxxxxx, 07xxxxxxxx or +2519xxxxxxxx; spaces and dashes allowed.
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^(\+251|0)[1-9]\d{8}$/));

export const onboardingSchema = z.object({
  garageName: z.string().trim().min(2).max(120),
  fullName: z.string().trim().min(2).max(120),
  phone: phoneSchema,
});

export function formToObject(formData: FormData, keys: readonly string[]) {
  return Object.fromEntries(keys.map((k) => [k, formData.get(k) ?? ""]));
}

const uuid = z.string().uuid();
const money = typed(z.coerce.number().positive().max(100_000_000));
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || undefined);
const optionalUuid = z.union([z.literal(""), uuid]).transform((v) => v || undefined);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const uuidParam = uuid;
export const dayParam = day.refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)));
export const plateParam = z.string().trim().max(24);

export const JOB_STATUSES = ["open", "in_progress", "waiting_parts", "ready", "delivered", "cancelled"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];
export const PAY_METHODS = ["cash", "telebirr", "cbe_birr", "bank", "other"] as const;

/** An emptied amount takes the discount away, as zero does. */
export const discountSchema = z.object({ job: uuid, amount: typed(z.coerce.number().min(0).max(100_000_000)), reason: z.string().trim().max(200).transform((v) => (v.length >= 3 ? v : undefined)) });
export const takeBackSchema = z.object({ payment: uuid, reason: z.string().trim().min(3).max(200) });

export const partCostSchema = z.object({ job: uuid, id: uuid, cost: money });

export const approvalSchema = z.object({
  job: uuid,
  body: z.string().trim().min(3).max(200),
  amount: money,
  answer: z.enum(["yes", "no"]),
  note: z.string().trim().min(2).max(200),
  clientRef: uuid,
});

/** Where an approval goes on the job: a new labour line, or a part or labour line that is already there. */
export const approvalLineSchema = z.object({
  job: uuid,
  id: uuid,
  line: z.union([
    z.literal("new"),
    z.string().regex(/^(part|labour):[0-9a-f-]{36}$/).refine((v) => uuid.safeParse(v.split(":")[1]).success),
  ]),
  clientRef: uuid,
});

const orNull = (max: number) => z.string().trim().max(max).transform((v) => v || null);

export const customerDetailsSchema = z.object({
  id: uuid,
  name: z.string().trim().min(2).max(120),
  phone: z.union([z.literal(""), phoneSchema]).transform((v) => v || null),
});

export const vehicleDetailsSchema = z.object({
  id: uuid,
  // At least two characters the plate search knows, as when a job is opened.
  plate: z.string().trim().max(20).refine((v) => plateKey(v).length >= 2).transform((v) => v.toUpperCase()),
  make: orNull(60),
  model: orNull(60),
  year: z.union([z.literal(""), z.coerce.number().int().min(1950).max(new Date().getFullYear() + 1)]).transform((v) => (v === "" ? null : v)),
  color: orNull(40),
  notes: orNull(400),
});

export const changeOwnerSchema = z.object({ id: uuid, name: z.string().trim().min(2).max(120), phone: phoneSchema });

export const newJobSchema = z.object({
  plate: z.string().trim().min(2).max(20),
  complaint: z.string().trim().min(2).max(1000),
  customerName: optionalText(120),
  customerPhone: z.union([z.literal(""), phoneSchema]).transform((v) => v || undefined),
  make: optionalText(60),
  model: optionalText(60),
  mechanic: optionalUuid,
  odometer: z.union([z.literal(""), typed(z.coerce.number().int().min(0).max(5_000_000))]).transform((v) => (v === "" ? undefined : v)),
  clientRef: uuid,
});

export const addPartSchema = z.object({
  job: uuid,
  item: uuid,
  qty: typed(z.coerce.number().positive().max(100_000)),
  unitPrice: z.union([z.literal(""), typed(z.coerce.number().min(0).max(100_000_000))]).transform((v) => (v === "" ? undefined : v)),
  clientRef: uuid,
});

export const addLabourSchema = z.object({
  job: uuid,
  description: z.string().trim().min(2).max(200),
  amount: money,
  mechanic: optionalUuid,
  clientRef: uuid,
});

export const reverseSchema = z.object({ job: uuid, id: uuid });

/** `line` holds part ids and labour line ids of the earlier job. */
export const repeatVisitSchema = z.object({ job: uuid, source: uuid, clientRef: uuid, line: z.array(uuid).min(1).max(100) });

export const updateJobSchema = z.object({
  job: uuid,
  mechanic: optionalUuid,
  workDone: optionalText(2000),
  odometer: z.union([z.literal(""), typed(z.coerce.number().int().min(0).max(5_000_000))]).transform((v) => (v === "" ? undefined : v)),
});

export const setStatusSchema = z.object({
  job: uuid,
  status: z.enum(JOB_STATUSES),
  due: z.union([z.literal(""), day]).transform((v) => v || undefined),
});

export const mechanicSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.union([z.literal(""), phoneSchema]).transform((v) => v || undefined),
});
export const mechanicUpdateSchema = mechanicSchema.extend({ mechanic: uuid });
export const mechanicIdSchema = z.object({ mechanic: uuid, active: z.enum(["true", "false"]) });

/** Empty day: no promise any more. Empty hour: some time that day. */
export const promiseSchema = z.object({
  job: uuid,
  readyOn: z.union([z.literal(""), dayParam]).transform((v) => v || null),
  readyTime: z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]).transform((v) => v || null),
});
/** A shop parts are bought from, and the lines of its book. */
export const shopSchema = z.object({ shopName: z.string().trim().min(2).max(120), shopPhone: z.union([z.literal(""), phoneSchema]).transform((v) => v || undefined), shopNote: optionalText(300) });
export const shopEditSchema = shopSchema.extend({ shop: uuid });
export const shopEntrySchema = z.object({
  shop: uuid,
  kind: z.enum(["bill", "payment"]),
  amount: money,
  day: dayParam,
  due: z.union([z.literal(""), dayParam]).optional().transform((v) => v || undefined),
  method: z.union([z.literal(""), z.enum(["cash", "telebirr", "cbe_birr", "bank"])]).optional().transform((v) => v || undefined),
  note: optionalText(200),
  clientRef: uuid,
});
export const shopStrikeSchema = z.object({ entry: uuid, reason: z.string().trim().min(3).max(200) });
export const baySchema = z.object({ bayName: z.string().trim().min(1).max(40) });
export const bayRenameSchema = z.object({ bay: uuid, bayName: z.string().trim().min(1).max(40) });
export const bayActiveSchema = z.object({ bay: uuid, active: z.enum(["true", "false"]) });
export const bookBaySchema = z.object({
  bay: uuid,
  day,
  start: z.coerce.number().int().min(0).max(1439),
  length: z.coerce.number().int().min(15).max(720),
  job: optionalUuid,
  note: optionalText(120),
});

export const itemSchema = z.object({
  name: z.string().trim().min(2).max(120),
  sku: optionalText(40),
  unit: z.string().trim().min(1).max(12),
  price: typed(z.coerce.number().min(0).max(100_000_000)),
  cost: typed(z.coerce.number().min(0).max(100_000_000)),
  reorder: typed(z.coerce.number().min(0).max(1_000_000)),
  openingQty: z.union([z.literal(""), typed(z.coerce.number().positive().max(1_000_000))]).transform((v) => (v === "" ? undefined : v)),
});

export const partDetailsSchema = itemSchema.omit({ openingQty: true }).extend({ item: uuid });
export const partActiveSchema = z.object({ item: uuid, active: z.enum(["true", "false"]) });
export const countStockSchema = z.object({
  item: uuid,
  expected: typed(z.coerce.number().min(0)),
  // An empty box is not a count of zero.
  counted: z.string().trim().min(1).transform((v) => Number(plainTyped(v))).pipe(z.number().min(0).max(1_000_000)),
  reason: z.enum(COUNT_REASONS),
});

const pieces = z.number().min(0).max(1_000_000);
export const partsCountSchema = z.object({
  lines: z.array(z.object({ item: uuid, expected: z.number().min(0), counted: pieces })).min(1).max(2000),
});

export const receiveSchema = z.object({
  item: uuid,
  clientRef: uuid,
  qty: typed(z.coerce.number().positive().max(1_000_000)),
  cost: typed(z.coerce.number().min(0).max(100_000_000)),
});
