import Sequelize from 'sequelize';
import dotenv from 'dotenv';
dotenv.config();

const sequelize = new Sequelize(
    process.env.DB_NAME || 'cms',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || 'admin@123',
    {
        host: '127.0.0.1', // Use IP instead of localhost
        dialect: 'mysql',
        logging: false
    }
);

async function check() {
    try {
        const [results] = await sequelize.query('SHOW COLUMNS FROM users LIKE "role"');
        console.log('--- ENUM Definition ---');
        console.log(results[0].Type);
        console.log('-----------------------');
        process.exit(0);
    } catch (error) {
        console.error('Error checking DB:', error.message);
        process.exit(1);
    }
}

check();
