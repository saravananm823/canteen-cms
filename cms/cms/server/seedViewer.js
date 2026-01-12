import sequelize from './config/database.js';
import { User } from './models/index.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the current directory
dotenv.config({ path: path.join(__dirname, '.env') });

const seedViewer = async () => {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');

        const usersToSeed = [
            { username: 'viewer', password: 'View@2024', role: 'analytics_viewer' },
            { username: 'analytics', password: 'View@2024', role: 'analytics_viewer' },
            { username: 'chef', password: 'Kitchen@2024', role: 'chef' },
            { username: 'kitchen', password: 'Kitchen@2024', role: 'chef' }
        ];

        for (const userData of usersToSeed) {
            const [user, created] = await User.findOrCreate({
                where: { username: userData.username },
                defaults: {
                    username: userData.username,
                    password_hash: userData.password, // Will be hashed by hook
                    role: userData.role
                }
            });

            if (created) {
                console.log(`Created: ${userData.username} / ${userData.password} (${userData.role})`);
            } else {
                console.log(`Updating: ${userData.username}...`);
                user.password_hash = userData.password;
                user.role = userData.role;
                await user.save();
            }
        }

        console.log('All credentials have been synchronized!');
        process.exit(0);
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

seedViewer();
