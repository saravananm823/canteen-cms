import sequelize from './config/database.js';

async function migrate() {
    try {
        await sequelize.authenticate();
        console.log('Database connection established.');

        const queryInterface = sequelize.getQueryInterface();
        const tableInfo = await queryInterface.describeTable('products');

        if (!tableInfo.is_deleted) {
            console.log('Adding is_deleted column to products table...');
            await queryInterface.addColumn('products', 'is_deleted', {
                type: 'BOOLEAN',
                defaultValue: false,
                allowNull: false
            });
            console.log('Column added successfully.');
        } else {
            console.log('is_deleted column already exists.');
        }

        process.exit(0);
    } catch (error) {
        console.error('Migration failed:', error);
        process.exit(1);
    }
}

migrate();
