import sequelize from './config/database.js';
import { QueryTypes } from 'sequelize';

const fixMigration = async () => {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');

        console.log('Step 1: Converting time_slot to TEXT...');
        // Use raw query to bypass Sequelize model sync checks
        await sequelize.query('ALTER TABLE products MODIFY COLUMN time_slot TEXT;', { type: QueryTypes.RAW });

        console.log('Step 2: Updating existing data to JSON array format...');
        // Wrap simple strings like "Morning" into ["Morning"]
        // Only update if it doesn't look like an array (start with [)
        // We assume legitimate values are 'Morning', 'Afternoon', 'Night' or combination
        await sequelize.query(`
      UPDATE products 
      SET time_slot = CONCAT('["', time_slot, '"]') 
      WHERE time_slot NOT LIKE '[%' AND time_slot IS NOT NULL AND time_slot != '';
    `, { type: QueryTypes.RAW });

        console.log('Step 3: Converting time_slot to JSON...');
        await sequelize.query('ALTER TABLE products MODIFY COLUMN time_slot JSON;', { type: QueryTypes.RAW });

        console.log('Migration fixed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
};

fixMigration();
