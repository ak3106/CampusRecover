import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120, unique: true },
    description: { type: String, trim: true, maxlength: 500 },
    buildingOrZone: { type: String, required: true, trim: true, maxlength: 120 },
    nearbyLocations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Location' }],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true, strict: true },
);

export default mongoose.models.Location || mongoose.model('Location', locationSchema);
