import sequelize from './config/database.js';
import { QueryTypes } from 'sequelize';

const cleanIndexes = async () => {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');

        console.log('Fetching indexes for table "units"...');
        const [results] = await sequelize.query('SHOW INDEX FROM units');

        // Find unique indexes on the "code" column
        const codeIndexes = results.filter(idx => idx.Column_name === 'code' && idx.Non_unique === 0 && idx.Key_name !== 'PRIMARY');

        console.log(`Found ${codeIndexes.length} unique indexes on the "code" column.`);

        if (codeIndexes.length > 0) {
            console.log('Cleaning up redundant indexes...');
            for (const idx of codeIndexes) {
                console.log(`Dropping index: ${idx.Key_name}`);
                try {
                    await sequelize.query(`ALTER TABLE units DROP INDEX \`${idx.Key_name}\``);
                } catch (dropError) {
                    console.error(`Failed to drop index ${idx.Key_name}:`, dropError.message);
                }
            }
            console.log('Redundant indexes removed.');
        } else {
            console.log('No redundant unique indexes found on "code" column.');
        }

        console.log('Cleanup finished successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Cleanup failed:', error);
        process.exit(1);
    }
};

cleanIndexes();
