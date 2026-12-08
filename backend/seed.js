require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Surat Express Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara Maintenance Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
  {
    name: 'Rajkot Regional Hub',
    city: 'Rajkot',
    pincode: '360001',
    isOperational: true,
  },
];

const seedDatabase = async () => {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is required in .env to run the seed script.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  for (const hubData of SEED_HUBS) {
    await Hub.findOneAndUpdate(
      { name: hubData.name },
      hubData,
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`Seeded ${SEED_HUBS.length} hubs (including 1 non-operational hub).`);

  // Seed default delivery agent directly in MongoDB (register endpoint ignores role)
  const agentEmail = 'agent@swiftparcel.in';
  const existingAgent = await Customer.findOne({ email: agentEmail });
  if (!existingAgent) {
    const hashedPassword = await bcrypt.hash('agent123', 10);
    await Customer.create({
      name: 'Rohan Patel',
      email: agentEmail,
      password: hashedPassword,
      phone: '9876543210',
      role: 'agent',
    });
    console.log('Seeded default delivery agent: agent@swiftparcel.in / agent123');
  } else {
    console.log('Default delivery agent already exists.');
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
};

seedDatabase().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
