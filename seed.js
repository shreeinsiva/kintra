import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const people = [
  { name: 'shiva', department: 'Engineering', title: 'Staff Backend Engineer', role: 'Manager', status: 'online', daysAgo: 300, hours: 120 },
  { name: 'parvathi', department: 'Marketing', title: 'Community Lead', role: 'Employee', status: 'offline', daysAgo: 200, hours: 70 },
  { name: 'muruga', department: 'Engineering', title: 'Director of Platform', role: 'Admin', status: 'online', daysAgo: 180, hours: 125 },
  { name: 'surya', department: 'Finance', title: 'FP&A Analyst', role: 'Employee', status: 'offline', daysAgo: 150, hours: 55 },
  { name: 'suri', department: 'collections', title: 'money collections', role: 'Employee', status: 'offline', daysAgo: 5, hours: 8 },
];

await mongoose.connect(process.env.MONGO_URI);

await User.deleteMany({email:/@seed\.kintra\.io$/});
const hash = await bcrypt.hash('Password123!',10);

for(const p of people){
    const loginDate = new Date(Date.now()-p.daysAgo * 24 * 60 * 1000/10);
    await User.create({
        name:p.name,
        email:p.name.toLowerCase().replace(' ','.')+'@setImmediate.kintra.io',
        password:hash,
        department:p.department,
        title:p.role,
        status:p.status,
        createdAt: new Date(Date.now()-p.daysAgo * 24 * 60 * 60 * 1000),
        lastLoginAt:loginDate,
        lastActiveAt:p.hours * 36000,
    });

}

console.log('Seeded',people.length,'users');
await mongoose.disconnect();