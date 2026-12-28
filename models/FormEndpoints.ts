import mongoose, { Schema, model, models } from "mongoose";

const FormEndpointSchema = new Schema({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  googleSheetId: { type: String, required: false, default: "" },
  googleAppsScriptUrl: { type: String, required: true },
  columns: [{ type: String }],
  dropdownOptions: { type: Map, of: [String], default: {} },
  isPrimay: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const FormEndpoint =
  models.FormEndpoint || model("FormEndpoint", FormEndpointSchema, "formendpoints");
