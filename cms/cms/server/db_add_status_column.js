import sequelize from './config/database.js';
import { DataTypes } from 'sequelize';

async function migrate() {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');

        const queryInterface = sequelize.getQueryInterface();
        const tableInfo = await queryInterface.describeTable('order_day_bills');

        if (!tableInfo.status) {
            console.log('Adding status column to order_day_bills table...');
            await queryInterface.addColumn('order_day_bills', 'status', {
                type: DataTypes.ENUM('PENDING', 'PAID'),
                defaultValue: 'PENDING',
                allowNull: false
            });
            console.log('Column added successfully.');
        } else {
            console.log('status column already exists.');
        }

        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
