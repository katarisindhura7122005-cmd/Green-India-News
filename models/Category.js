import mongoose from 'mongoose';

const CategorySchema = new mongoose.Schema(
  {
    // Human-friendly slug used in URLs/filters, e.g. "sports"
    slug: { type: String, required: true, unique: true },
    name_en: { type: String, required: true },
    name_te: { type: String, default: '' },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        // Frontend expects "id" to be the category's identifier (the slug),
        // matching the original JSON-file data shape ({ id, name_en, name_te }).
        ret.id = ret.slug;
        delete ret._id;
        delete ret.__v;
        delete ret.slug;
        return ret;
      },
    },
  }
);

export default mongoose.model('Category', CategorySchema);
