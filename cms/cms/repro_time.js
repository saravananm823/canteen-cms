
// Mock Time Categories
const mockTimeCategories = [
    { name: 'Morning', opening_time: '6:00 AM', closing_time: '11:59 AM', is_active: true },
    { name: 'Afternoon', opening_time: '12:00 PM', closing_time: '4:00 PM', is_active: true },
    { name: 'Evening', opening_time: '4:00 PM', closing_time: '8:00 PM', is_active: true },
    { name: 'Night', opening_time: '8:00 PM', closing_time: '5:59 AM', is_active: true }
];

// Helper function from server/routes/products.js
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

const getCurrentActiveSlot = (timeCategories, mockTimeStr) => {
    const currentTimeStr = mockTimeStr; // e.g. "15:05"

    for (const cat of timeCategories) {
        const open = convertTo24h(cat.opening_time);
        const close = convertTo24h(cat.closing_time);

        console.log(`Checking ${cat.name}: Open ${open} (${cat.opening_time}) - Close ${close} (${cat.closing_time}) vs Current ${currentTimeStr}`);

        // Handle overnight slots (e.g., Night: 9 PM - 6 AM)
        if (open > close) {
            if (currentTimeStr >= open || currentTimeStr < close) {
                return cat.name;
            }
        } else {
            if (currentTimeStr >= open && currentTimeStr < close) {
                return cat.name;
            }
        }
    }

    return null; // No active slot
};

// Simulation
console.log("--- TEST START ---");

const scenarios = [
    { time: "09:00", description: "9 AM (Morning)" },
    { time: "12:00", description: "12 PM (Afternoon Start)" },
    { time: "15:05", description: "3:05 PM (Afternoon)" },
    { time: "16:00", description: "4 PM (Evening Start)" },
    { time: "20:00", description: "8 PM (Night Start)" },
    { time: "02:00", description: "2 AM (Night)" },
];

scenarios.forEach(sc => {
    console.log(`\nTesting Time: ${sc.description} (${sc.time})`);
    const slot = getCurrentActiveSlot(mockTimeCategories, sc.time);
    console.log(`Result: Active Slot = ${slot}`);
});
