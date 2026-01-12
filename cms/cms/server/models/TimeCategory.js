import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const TimeCategory = sequelize.define('TimeCategory', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    name: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true
    },
    opening_time: {
        type: DataTypes.STRING,
        allowNull: false
    },
    closing_time: {
        type: DataTypes.STRING,
        allowNull: false
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    tableName: 'time_categories',
    timestamps: true
});

export default TimeCategory;
