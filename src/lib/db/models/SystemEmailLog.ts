import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import type { BaseFields } from "./_shared";

/** Audit trail of platform emails (welcome, resets, receipts, invites, tickets) for the admin panel. */
const SystemEmailLogSchema = new Schema(
  {
    kind: { type: String, required: true, index: true },
    to: { type: String, required: true, lowercase: true },
    subject: { type: String, default: "" },
    // "suppressed" = not sent because this address bounced or complained before.
    status: { type: String, enum: ["sent", "failed", "suppressed"], required: true, index: true },
    providerMessageId: { type: String },
    error: { type: String },
    // What SES reported back afterwards (via the SNS webhook).
    delivery: { type: String, enum: ["delivered", "bounced", "complained"] },
    bounceType: { type: String },
  },
  { timestamps: true },
);
SystemEmailLogSchema.index({ providerMessageId: 1 }, { sparse: true });
SystemEmailLogSchema.index({ to: 1, delivery: 1 });
// 90-day retention.
SystemEmailLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export type SystemEmailLogDoc = InferSchemaType<typeof SystemEmailLogSchema> & BaseFields;
export const SystemEmailLog: Model<SystemEmailLogDoc> =
  (models.SystemEmailLog as Model<SystemEmailLogDoc>) ||
  model<SystemEmailLogDoc>("SystemEmailLog", SystemEmailLogSchema);
