
import { Product, TimeCategory, sequelize } from './server/models/index.js';
import fs from 'fs';

// Helper function to convert 12h time to 24h format for comparison
const convertTo24h = (timeStr) => {
    if (!timeStr) return '00:00';

    // Remove extra spaces and normalize
    const normalized = timeStr.trim().replace(/\s+/g, ' ');

    // Try to match 12h format with : or . separator (e.g., "2:00 PM", "2.00 PM", "2.00PM")
    const match12h = normalized.match(/(\d{1,2})[:.](\d{2})\s*(AM|PM)/i);
    if (match12h) {
        let [, h, m, period] = match12h;
        h = parseInt(h);
        if (period.toUpperCase() === 'PM' && h !== 12) h += 12;
        if (period.toUpperCase() === 'AM' && h === 12) h = 0;
        return `${h.toString().padStart(2, '0')}:${m}`;
    }

    // Try to match 24h format (e.g., "14:00")
    const match24h = normalized.match(/(\d{1,2})[:.](\d{2})$/);
    if (match24h) {
        let [, h, m] = match24h;
        return `${h.padStart(2, '0')}:${m}`;
    }

    return '00:00';
};

const runDebug = async () => {
    try {
        let logOutput = '';
        const log = (msg) => { logOutput += msg + '\n'; console.log(msg); };

        await sequelize.authenticate();
        log('DB Connected.');

        const timeCategories = await TimeCategory.findAll({ where: { is_active: true } });
        log('\n--- Time Categories ---');
        timeCategories.forEach(cat => {
            log(`ID: ${cat.id}, Name: "${cat.name}", Open: "${cat.opening_time}", Close: "${cat.closing_time}"`);
        });

        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const currentTimeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
        log(`\nSystem Time: ${now.toISOString()} (Local String: ${now.toLocaleTimeString()})`);
        log(`Computed 24h Time: ${currentTimeStr}`);

        let activeSlot = null;
        for (const cat of timeCategories) {
            const open = convertTo24h(cat.opening_time);
            const close = convertTo24h(cat.closing_time);
            const name = cat.name.trim();

            log(`Checking "${name}": Open ${open} - Close ${close}`);

            // Handle overnight slots (e.g., Night: 9 PM - 6 AM)
            if (open > close) {
                if (currentTimeStr >= open || currentTimeStr < close) {
                    activeSlot = name;
                    log(`  MATCH! (Overnight)`);
                }
            } else {
                if (currentTimeStr >= open && currentTimeStr < close) {
                    activeSlot = name;
                    log(`  MATCH!`);
                }
            }
        }

        log(`\nActive Slot Determination: "${activeSlot}"`);

        const products = await Product.findAll({ where: { is_deleted: false } });
        log('\n--- Products with Time Slots ---');
        products.forEach(p => {
            let slots = p.time_slot;
            if (typeof slots === 'string') {
                try { slots = JSON.parse(slots); } catch (e) { slots = []; }
            }
            if (!Array.isArray(slots)) slots = [];
            const trimmedSlots = slots.map(s => s.trim());
            const isVisible = activeSlot && trimmedSlots.includes(activeSlot);

            if (isVisible) {
                log(`[VISIBLE] ID: ${p.id}, Name: ${p.name_en}, Slots: ${JSON.stringify(slots)}, Active: ${p.is_active}`);
            } else {
                log(`[HIDDEN ] ID: ${p.id}, Name: ${p.name_en}, Slots: ${JSON.stringify(slots)} (Needs "${activeSlot}"), Active: ${p.is_active}`);
            }
        });

        fs.writeFileSync('debug_output.txt', logOutput);

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await sequelize.close();
    }
};

runDebug();
