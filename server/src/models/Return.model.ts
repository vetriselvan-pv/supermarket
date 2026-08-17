import mongoose from 'mongoose';

const ReturnItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true },
  refundAmount: { type: Number, required: true }
});

const ReturnSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [ReturnItemSchema],
  totalRefund: { type: Number, required: true },
  reason: { type: String }
}, { timestamps: true });

export default mongoose.model('Return', ReturnSchema);
