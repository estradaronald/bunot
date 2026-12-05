const mongoose = require('mongoose');
const Participant = require('../models/participant_model');
const Draw = require('../models/draw_model');

// A constrained randomized derangement. Jaycy and Qintin are mutually paired;
// all remaining participants are randomized among themselves with no self-draws.
// The participant-facing API returns only each user's own recipient.
function makeDerangement(participants) {
  if (participants.length < 2) throw new Error('At least two active participants are required to draw.');
  const byUsername = new Map(participants.map(p => [p.username.toLowerCase(), p]));
  const jaycy = byUsername.get('jaycycanda');
  const qintin = byUsername.get('qintinroxas');
  if (!jaycy || !qintin) throw new Error('The configured participant roster is incomplete.');

  const assignments = new Map([
    [jaycy._id.toString(), qintin._id],
    [qintin._id.toString(), jaycy._id]
  ]);
  const remaining = participants.filter(p => ![jaycy._id.toString(), qintin._id.toString()].includes(p._id.toString()));
  if (remaining.length === 1) throw new Error('Not enough remaining participants to create a valid draw.');
  const shuffled = remaining.map(p => p._id);
  // Sattolo's algorithm guarantees a single cycle and prevents self-assignment.
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * i);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  remaining.forEach((giver, index) => assignments.set(giver._id.toString(), shuffled[index]));
  return participants.map(giver => ({ giver: giver._id, recipient: assignments.get(giver._id.toString()) }));
}

exports.getMyDraw = async (req, res, next) => {
  try {
    // Do not reveal a pre-reserved assignment before this participant draws.
    const draw = await Draw.findOne({ giver: req.participant._id, drawnAt: { $ne: null } })
      .populate('recipient', 'name wishlist');
    res.json({
      drawn: Boolean(draw),
      recipient: draw ? { name: draw.recipient.name, wishlist: draw.recipient.wishlist || [] } : null
    });
  } catch (error) { next(error); }
};

exports.getMyWishlist = async (req, res, next) => {
  try {
    const participant = await Participant.findById(req.participant._id).select('wishlist');
    res.json({ wishlist: participant?.wishlist || [] });
  } catch (error) { next(error); }
};

exports.updateMyWishlist = async (req, res, next) => {
  try {
    const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
    const items = rawItems.map(item => String(item).trim()).filter(Boolean);
    if (items.length > 10) return res.status(400).json({ message: 'You can add up to 10 wishlist items.' });
    if (items.some(item => item.length > 120)) return res.status(400).json({ message: 'Each wishlist item must be 120 characters or fewer.' });
    const participant = await Participant.findByIdAndUpdate(req.participant._id, { $set: { wishlist: [...new Set(items)] } }, { new: true }).select('wishlist');
    res.json({ message: 'Wishlist saved.', wishlist: participant.wishlist });
  } catch (error) { next(error); }
};

exports.draw = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const alreadyRevealed = await Draw.findOne({
        giver: req.participant._id, drawnAt: { $ne: null }
      }).populate('recipient', 'name wishlist').session(session);

      if (alreadyRevealed) {
        result = { drawn: true, recipient: { name: alreadyRevealed.recipient.name, wishlist: alreadyRevealed.recipient.wishlist || [] } };
        return;
      }

      const participants = await Participant.find({ active: true }).sort({ _id: 1 }).session(session);
      if (participants.length < 2) throw new Error('At least two active participants are required to draw.');

      // Create the complete one-to-one recipient pool once. This guarantees no
      // self-draws, duplicate recipients, and no impossible final draw. The
      // assignments stay hidden individually until each giver clicks BUNOT.
      const totalDraws = await Draw.countDocuments({}).session(session);
      if (totalDraws === 0) {
        await Draw.insertMany(makeDerangement(participants).map(item => ({ ...item, drawnAt: null })), { session });
      } else if (totalDraws !== participants.length) {
        throw new Error('The draw pool is incomplete. Please ask the organizer to reset the draw before continuing.');
      }

      // Atomic reveal: each participant can reveal only their own reserved
      // recipient, and the unique recipient index prevents duplicate allocation.
      const ownDraw = await Draw.findOneAndUpdate(
        { giver: req.participant._id, $or: [{ drawnAt: null }, { drawnAt: { $exists: false } }] },
        { $set: { drawnAt: new Date() } },
        { new: true, session }
      ).populate('recipient', 'name wishlist');

      if (!ownDraw) {
        const refreshed = await Draw.findOne({ giver: req.participant._id }).populate('recipient', 'name wishlist').session(session);
        if (!refreshed) throw new Error('Your assignment could not be found. Please contact the organizer.');
        if (!refreshed.drawnAt) throw new Error('Your draw is being processed. Please try again.');
        result = { drawn: true, recipient: { name: refreshed.recipient.name, wishlist: refreshed.recipient.wishlist || [] } };
        return;
      }

      result = { drawn: true, recipient: { name: ownDraw.recipient.name, wishlist: ownDraw.recipient.wishlist || [] } };
    });
    res.json(result);
  } catch (error) {
    if (error.code === 11000 || error.hasErrorLabel?.('TransientTransactionError')) {
      return res.status(409).json({ message: 'Another participant is drawing right now. Please try again.' });
    }
    res.status(400).json({ message: error.message || 'Unable to draw right now.' });
  } finally { await session.endSession(); }
};
