import express from 'express';
import { Product, Unit, OrderItem, TimeCategory } from '../models/index.js';
import { requireAdmin } from '../middleware/auth.js';
import { upload, deleteImage } from '../middleware/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Helper function to convert 12h time to 24h format for comparison
// Handles formats like "2:00 PM", "2.00 PM", "2.00PM", "14:00", etc.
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


// Helper function to get current active time slot name
const getCurrentActiveSlot = async () => {
  const timeCategories = await TimeCategory.findAll({ where: { is_active: true } });

  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const currentTimeStr = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  for (const cat of timeCategories) {
    const open = convertTo24h(cat.opening_time);
    const close = convertTo24h(cat.closing_time);

    // Handle overnight slots (e.g., Night: 9 PM - 6 AM)
    if (open > close) {
      if (currentTimeStr >= open || currentTimeStr < close) {
        return cat.name.trim();
      }
    } else {
      if (currentTimeStr >= open && currentTimeStr < close) {
        return cat.name.trim();
      }
    }
  }

  return null; // No active slot
};

// Get all products (filtered by unit_id and current time slot)
router.get('/', async (req, res) => {
  try {
    const { unit_id, is_active, filter_by_time } = req.query;
    const where = { is_deleted: false };

    if (is_active !== undefined) {
      where.is_active = is_active === 'true';
    }

    const products = await Product.findAll({
      where,
      include: [{
        model: Unit,
        as: 'unit',
        attributes: ['id', 'name', 'code']
      }],
      order: [['name_en', 'ASC']]
    });

    // Handle multi-unit filtering
    let filteredProducts = products;
    if (unit_id) {
      filteredProducts = products.filter(p => {
        const id = parseInt(unit_id);
        if (p.unit_id === id) return true;
        if (Array.isArray(p.unit_ids) && p.unit_ids.includes(id)) return true;
        // Stringified JSON fallback
        if (typeof p.unit_ids === 'string') {
          try {
            const parsed = JSON.parse(p.unit_ids);
            if (Array.isArray(parsed) && parsed.includes(id)) return true;
          } catch (e) { }
        }
        return false;
      });
    }

    // Filter by current time slot if requested
    if (filter_by_time === 'true') {
      const currentSlot = await getCurrentActiveSlot();

      if (currentSlot) {
        filteredProducts = filteredProducts.filter(p => {
          const timeSlots = Array.isArray(p.time_slot) ? p.time_slot :
            (typeof p.time_slot === 'string' ? JSON.parse(p.time_slot || '[]') : []);

          // Case-insensitive comparison
          return timeSlots.some(s => s.trim().toLowerCase() === currentSlot.trim().toLowerCase());
        });
      } else {
        // No active time slot, return empty
        filteredProducts = [];
      }
    }

    // Include current slot info in response
    const currentSlot = await getCurrentActiveSlot();

    res.json({
      products: filteredProducts,
      currentSlot: currentSlot,
      serverTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single product
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findOne({
      where: {
        id: req.params.id,
        is_deleted: false
      },
      include: [{
        model: Unit,
        as: 'unit',
        attributes: ['id', 'name', 'code']
      }]
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create product (admin only)
router.post('/', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const { name_en, name_ta, price, unit_id, unit_ids, is_active, time_slot } = req.body;

    if (!name_en || !name_ta || price === undefined || !time_slot) {
      return res.status(400).json({
        error: 'Missing required fields',
        received: { name_en, name_ta, price, unit_id, unit_ids, time_slot }
      });
    }

    const parsedPrice = parseFloat(price);
    const parsedUnitId = unit_id ? parseInt(unit_id) : null;

    if (isNaN(parsedPrice)) {
      return res.status(400).json({
        error: 'Invalid price',
        details: { price }
      });
    }

    const imagePath = req.file ? `/uploads/products/${req.file.filename}` : null;

    // Parse time_slot
    let parsedTimeSlot = time_slot;
    try {
      if (typeof time_slot === 'string') {
        parsedTimeSlot = JSON.parse(time_slot);
      }
      // Ensure it's an array and trim strings
      if (Array.isArray(parsedTimeSlot)) {
        parsedTimeSlot = parsedTimeSlot.map(s => s.trim());
      } else {
        parsedTimeSlot = [];
      }
    } catch (e) {
      console.error('Error parsing time_slot:', e);
      parsedTimeSlot = [];
    }

    // Parse unit_ids
    let parsedUnitIds = unit_ids || [];
    try {
      if (typeof unit_ids === 'string') {
        parsedUnitIds = JSON.parse(unit_ids);
      }
    } catch (e) {
      console.error('Error parsing unit_ids:', e);
      parsedUnitIds = [];
    }

    const product = await Product.create({
      name_en,
      name_ta,
      price: parsedPrice,
      unit_id: parsedUnitId,
      unit_ids: Array.isArray(parsedUnitIds) ? parsedUnitIds : [],
      is_active: is_active === 'true' || is_active === true,
      image_path: imagePath,
      time_slot: Array.isArray(parsedTimeSlot) ? parsedTimeSlot : []
    });

    const productWithUnit = await Product.findByPk(product.id, {
      include: [{
        model: Unit,
        as: 'unit',
        attributes: ['id', 'name', 'code']
      }]
    });

    res.status(201).json(productWithUnit);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update product (admin only)
router.put('/:id', requireAdmin, upload.single('image'), async (req, res) => {
  try {
    const product = await Product.findOne({
      where: {
        id: req.params.id,
        is_deleted: false
      }
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { name_en, name_ta, price, unit_id, unit_ids, is_active, time_slot } = req.body;

    // Delete old image if new one is uploaded
    if (req.file && product.image_path) {
      deleteImage(product.image_path);
    }

    const imagePath = req.file ? `/uploads/products/${req.file.filename}` : product.image_path;

    // Parse time_slot
    let parsedTimeSlot = undefined;
    if (time_slot !== undefined) {
      try {
        parsedTimeSlot = typeof time_slot === 'string' ? JSON.parse(time_slot) : time_slot;
        // Trim strings if array
        if (Array.isArray(parsedTimeSlot)) {
          parsedTimeSlot = parsedTimeSlot.map(s => s.trim());
        }
      } catch (e) {
        console.error('Error parsing time_slot:', e);
        parsedTimeSlot = [];
      }
    }

    // Parse unit_ids
    let parsedUnitIds = undefined;
    if (unit_ids !== undefined) {
      try {
        parsedUnitIds = typeof unit_ids === 'string' ? JSON.parse(unit_ids) : unit_ids;
      } catch (e) {
        console.error('Error parsing unit_ids:', e);
        parsedUnitIds = [];
      }
    }

    await product.update({
      name_en: name_en || product.name_en,
      name_ta: name_ta || product.name_ta,
      price: price ? parseFloat(price) : product.price,
      unit_id: unit_id !== undefined ? (unit_id ? parseInt(unit_id) : null) : product.unit_id,
      unit_ids: parsedUnitIds !== undefined ? parsedUnitIds : product.unit_ids,
      is_active: is_active !== undefined ? (is_active === 'true' || is_active === true) : product.is_active,
      image_path: imagePath,
      time_slot: parsedTimeSlot !== undefined ? parsedTimeSlot : product.time_slot
    });

    const updatedProduct = await Product.findByPk(product.id, {
      include: [{
        model: Unit,
        as: 'unit',
        attributes: ['id', 'name', 'code']
      }]
    });

    res.json(updatedProduct);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete product (admin only) - Soft Delete
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const product = await Product.findOne({
      where: {
        id: req.params.id,
        is_deleted: false
      }
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Soft delete: just mark as is_deleted: true
    await product.update({ is_deleted: true, is_active: false });

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

