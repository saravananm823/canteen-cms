import { Product } from './server/models/index.js';
import sequelize from './server/config/database.js';
import fs from 'fs';

const run = async () => {
    const log = (msg) => {
        console.log(msg);
        fs.appendFileSync('debug_output.txt', msg + '\n');
    };

    try {
        if (fs.existsSync('debug_output.txt')) fs.unlinkSync('debug_output.txt');
        await sequelize.authenticate();
        log('Database connected.');

        const products = await Product.findAll({
            attributes: ['id', 'name_en', 'unit_id', 'unit_ids', 'is_active', 'is_deleted'],
            where: { is_deleted: false }
        });

        log(`Total Active Products: ${products.length}`);
        products.forEach(p => {
            log(`[${p.id}] ${p.name_en}`);
            log(`   unit_id: ${p.unit_id} (${typeof p.unit_id})`);
            log(`   unit_ids: ${JSON.stringify(p.unit_ids)} (isArray: ${Array.isArray(p.unit_ids)})`);
            if (Array.isArray(p.unit_ids)) {
                p.unit_ids.forEach((uid, i) => {
                    log(`      item[${i}]: ${uid} (type: ${typeof uid})`);
                });
            }
            log('---');
        });

    } catch (error) {
        log(`Error: ${error.message}`);
    } finally {
        await sequelize.close();
    }
};

run();
