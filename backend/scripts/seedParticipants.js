require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Participant = require('../models/participant_model');
const participants = require('../config/participants');

async function run() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in the root .env file first.');
  await mongoose.connect(process.env.MONGODB_URI);
  for (const person of participants) {
    const existing = await Participant.findOne({ username: person.username.toLowerCase() });
    if (existing) {
      console.log(`Already exists; left unchanged: ${person.name} (${person.username})`);
      continue;
    }
    const password = await bcrypt.hash(person.password, 12);
    await Participant.create({ name: person.name, username: person.username, password, active: true });
    console.log(`Created: ${person.name} (${person.username})`);
  }
  console.log('Participant account setup complete. Existing accounts were not modified.');
  await mongoose.disconnect();
}
run().catch(async error => { console.error(error); await mongoose.disconnect().catch(() => {}); process.exit(1); });
