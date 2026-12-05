const bcrypt = require('bcryptjs');
const Participant = require('../models/participant_model');

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Enter your username and password.' });
    const participant = await Participant.findOne({ username: username.trim().toLowerCase(), active: true });
    if (!participant || !(await bcrypt.compare(password, participant.password))) {
      return res.status(401).json({ message: 'Incorrect username or password.' });
    }
    req.session.participantId = participant._id.toString();
    res.json({ participant: { id: participant._id, name: participant.name, username: participant.username } });
  } catch (error) { next(error); }
};

exports.me = (req, res) => res.json({ participant: req.participant });
exports.logout = (req, res) => req.session.destroy(err => {
  if (err) return res.status(500).json({ message: 'Could not log out.' });
  res.clearCookie('bunutan.sid');
  res.json({ message: 'Logged out.' });
});
