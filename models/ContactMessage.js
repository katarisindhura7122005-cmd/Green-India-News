import mongoose from 'mongoose';

const ContactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    subject: { type: String, default: '' },
    message: { type: String, default: '' },
    ip: { type: String, default: '' },
    read: { type: Boolean, default: false },
    receivedAt: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

ContactMessageSchema.index({ read: 1, receivedAt: -1 });

export default mongoose.model('ContactMessage', ContactMessageSchema);
