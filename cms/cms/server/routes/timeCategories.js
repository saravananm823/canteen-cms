import express from 'express';
import { TimeCategory } from '../models/index.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get all time categories
router.get('/', async (req, res) => {
    try {
        const { is_active } = req.query;
        const where = {};

        if (is_active !== undefined) {
            where.is_active = is_active === 'true';
        }

        const timeCategories = await TimeCategory.findAll({
            where,
            order: [['id', 'ASC']]
        });

        res.json(timeCategories);
    } catch (error) {
        console.error('Get time categories error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get single time category
router.get('/:id', async (req, res) => {
    try {
        const timeCategory = await TimeCategory.findByPk(req.params.id);

        if (!timeCategory) {
            return res.status(404).json({ error: 'Time category not found' });
        }

        res.json(timeCategory);
    } catch (error) {
        console.error('Get time category error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Create time category (admin only)
router.post('/', requireAdmin, async (req, res) => {
    try {
        const { name, opening_time, closing_time, is_active } = req.body;

        if (!name || !opening_time || !closing_time) {
            return res.status(400).json({
                error: 'Missing required fields',
                received: { name, opening_time, closing_time }
            });
        }

        // Check if name already exists
        const existing = await TimeCategory.findOne({ where: { name } });
        if (existing) {
            return res.status(400).json({ error: 'Time category with this name already exists' });
        }

        const timeCategory = await TimeCategory.create({
            name,
            opening_time,
            closing_time,
            is_active: is_active !== undefined ? is_active : true
        });

        res.status(201).json(timeCategory);
    } catch (error) {
        console.error('Create time category error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Update time category (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const timeCategory = await TimeCategory.findByPk(req.params.id);

        if (!timeCategory) {
            return res.status(404).json({ error: 'Time category not found' });
        }

        const { name, opening_time, closing_time, is_active } = req.body;

        // Check if name already exists (for a different record)
        if (name && name !== timeCategory.name) {
            const existing = await TimeCategory.findOne({ where: { name } });
            if (existing) {
                return res.status(400).json({ error: 'Time category with this name already exists' });
            }
        }

        await timeCategory.update({
            name: name || timeCategory.name,
            opening_time: opening_time || timeCategory.opening_time,
            closing_time: closing_time || timeCategory.closing_time,
            is_active: is_active !== undefined ? is_active : timeCategory.is_active
        });

        res.json(timeCategory);
    } catch (error) {
        console.error('Update time category error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Delete time category (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const timeCategory = await TimeCategory.findByPk(req.params.id);

        if (!timeCategory) {
            return res.status(404).json({ error: 'Time category not found' });
        }

        await timeCategory.destroy();

        res.json({ success: true, message: 'Time category deleted successfully' });
    } catch (error) {
        console.error('Delete time category error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
