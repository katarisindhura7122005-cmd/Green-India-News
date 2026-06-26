import mongoose from 'mongoose';

const CommunityPostSchema = new mongoose.Schema(
  {
    title: { type: String, default: '' },
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    category: { type: String, default: '' },
    message: { type: String, default: '' },
    images: { type: [String], default: [] }, // uploaded file URLs, if any
    likes: { type: Number, default: 0 },
    likedBy: { type: [String], default: [] },
    comments: {
      type: [
        {
          name: { type: String, default: 'Reader' },
          text: { type: String, default: '' },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    approved: { type: Boolean, default: false },
    ip: { type: String, default: '' },
    submittedAt: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.comments) {
          ret.comments = ret.comments.map((c) => ({
            id: c._id ? c._id.toString() : undefined,
            name: c.name || 'Reader',
            text: c.text,
            createdAt: c.createdAt,
          }));
        }
        return ret;
      },
    },
  }
);

CommunityPostSchema.index({ approved: 1, submittedAt: -1 });

export default mongoose.model('CommunityPost', CommunityPostSchema);
