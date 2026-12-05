const mongoose = require('mongoose');
const drawSchema = new mongoose.Schema({
  giver: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true, unique: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true, unique: true },
  // Assignment is reserved in the pool, but remains secret until this giver clicks BUNOT.
  drawnAt: { type: Date, default: null }
}, { timestamps: true });
module.exports = mongoose.model('Draw', drawSchema);
