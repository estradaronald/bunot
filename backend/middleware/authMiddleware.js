const Participant = require('../models/participant_model');

async function requireAuth(req, res, next) {
  try {
    if (!req.session.participantId) return res.status(401).json({ message: 'Please log in.' });
    const participant = await Participant.findById(req.session.participantId).select('_id name username active');
    if (!participant || !participant.active) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: 'Your account is unavailable. Please log in again.' });
    }
    req.participant = participant;
    next();
  } catch (error) { next(error); }
}
module.exports = requireAuth;
