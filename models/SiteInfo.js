import mongoose from 'mongoose';

const SiteInfoSchema = new mongoose.Schema(
  {
    phone: { type: String, default: '9290933333' },
    whatsapp: { type: String, default: '919290933333' },
    email: { type: String, default: 'greenindia2018@gmail.com' },
    address_en: { type: String, default: 'Vijayawada, Andhra Pradesh, India' },
    officeHoursOpen: { type: String, default: '09:00' },
    officeHoursClose: { type: String, default: '18:00' },
    founded: { type: Number, default: 2018 },
    rniNumber: { type: String, default: 'APTEL/2018/75940' },
    founderName: { type: String, default: 'V. Gautham Prakash Rao' },
    aboutText: {
      type: String,
      default:
        'Green India Telugu Monthly covers exclusive news, sports, cultural and community stories for Telugu readers across Andhra Pradesh, Telangana, and the diaspora.',
    },
    founderBio: {
      type: String,
      default:
        'Founder V. Gautham Prakash Rao brings over 20 years of experience as a journalist and media professional. He previously worked at CVR News Studio before founding Green India.',
    },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Site info is a single settings document — helper to fetch-or-create it.
SiteInfoSchema.statics.getSingleton = async function () {
  let doc = await this.findOne();
  if (!doc) doc = await this.create({});
  return doc;
};

export default mongoose.model('SiteInfo', SiteInfoSchema);
