const mongoose = require('mongoose');
const participantSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  wishlist: { type: [String], default: [] },
  active: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Participant', participantSchema);
