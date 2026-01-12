import sequelize from './config/database.js';
import { QueryTypes } from 'sequelize';

const fixConstraint = async () => {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');

        console.log('Altering products table: Making unit_id nullable...');
        // We use MODIFY COLUMN to change the attribute. 
        // unit_id is an INT and is a foreign key.
        await sequelize.query('ALTER TABLE products MODIFY COLUMN unit_id INT NULL;', { type: QueryTypes.RAW });

        console.log('Database constraint fixed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Database fix failed:', error);
        process.exit(1);
    }
};

fixConstraint();
