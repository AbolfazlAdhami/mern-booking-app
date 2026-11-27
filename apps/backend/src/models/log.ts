import mongoose from "mongoose";
import { AuditLogType, AccessLogType } from "@mern-booking/shared";

const auditLogSchema = new mongoose.Schema<AuditLogType>({
  actorId: { type: String, required: true },
  action: { type: String, required: true },
  targetType: { type: String, required: true },
  targetId: { type: String, required: true },
  details: { type: String },
  createdAt: { type: Date, default: Date.now, required: true },
});

const accessLogSchema = new mongoose.Schema<AccessLogType>({
  method: { type: String, required: true },
  path: { type: String, required: true },
  statusCode: { type: Number, required: true },
  userId: { type: String },
  ip: { type: String },
  durationMs: { type: Number },
  createdAt: { type: Date, default: Date.now, required: true },
});

export const AuditLog = mongoose.model<AuditLogType>("AuditLog", auditLogSchema);
export const AccessLog = mongoose.model<AccessLogType>("AccessLog", accessLogSchema);
export default { AuditLog, AccessLog };
