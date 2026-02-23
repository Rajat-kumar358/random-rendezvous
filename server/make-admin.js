import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

// User Schema (simplified)
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  isAdmin: Boolean,
});

const User = mongoose.model('User', userSchema);

const makeAdmin = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find user and update isAdmin to true
    const email = 'palakbatra79@gmail.com';
    
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      console.log(`User with email ${email} not found!`);
      console.log('Available users:');
      const users = await User.find({}, 'email name isAdmin');
      users.forEach(u => console.log(`  - ${u.email} (${u.name}) - Admin: ${u.isAdmin}`));
    } else {
      user.isAdmin = true;
      await user.save();
      console.log(`✅ User ${email} is now an admin!`);
    }

    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  } catch (error) {
    console.error('Error:', error.message);
  }
};

makeAdmin();
