import mongoose from 'mongoose';

const ArticleSchema = new mongoose.Schema(
  {
    title_en: { type: String, default: '' },
    title_te: { type: String, default: '' },
    summary_en: { type: String, default: '' },
    summary_te: { type: String, default: '' },
    body_en: { type: String, default: '' },
    body_te: { type: String, default: '' },
    category: { type: String, default: '' },
    author: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    breaking: { type: Boolean, default: false },
    publishedAt: { type: Date, default: Date.now },
    views: { type: Number, default: 0 },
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

ArticleSchema.index({ category: 1 });
ArticleSchema.index({ publishedAt: -1 });
ArticleSchema.index({ title_en: 'text', title_te: 'text', summary_en: 'text', summary_te: 'text' });

export default mongoose.model('Article', ArticleSchema);
