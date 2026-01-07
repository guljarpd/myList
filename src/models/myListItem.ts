import { Schema, model } from 'mongoose';

const MyListItemSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    contentId: { type: String, required: true },
    contentType: { type: String, enum: ['movie', 'tvshow'], required: true }
  },
  { timestamps: true }
);

MyListItemSchema.index({ userId: 1, contentId: 1 }, { unique: true });
MyListItemSchema.index({ userId: 1, createdAt: -1 });

export const MyListItemModel = model('MyListItem', MyListItemSchema);

