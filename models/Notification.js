import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorName: { type: String, required: true },
    type: { type: String, enum: ['liked', 'commented', 'new_employee', 'shared'], required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    link: { type: String, default: '/feed' },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);