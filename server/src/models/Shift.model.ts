import mongoose from 'mongoose';

const ShiftSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startTime: { type: Date, required: true, default: Date.now },
  endTime: { type: Date },
  status: { type: String, enum: ['Active', 'Completed'], default: 'Active' },
  notes: { type: String },
  openingFloat: { type: Number, required: true, default: 0 },
  closingCashActual: { type: Number },
  expectedCash: { type: Number }
}, { timestamps: true });

export default mongoose.model('Shift', ShiftSchema);
