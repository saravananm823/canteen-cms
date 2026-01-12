import express from 'express';
import { OrderDayBill, Order, Unit, OrderItem, Product, sequelize } from '../models/index.js';
import { requireAdmin } from '../middleware/auth.js';
import { Op } from 'sequelize';

const router = express.Router();

// Get all logs with filters - Optimized for accurate pagination
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { start_date, end_date, unit_id, payment_mode, page = 1, limit = 50 } = req.query;

    // 1. Base WHERE clause for OrderDayBill
    // We strictly want bills that represent a valid transaction:
    // - Status must be 'PAID' (main transaction bill)
    // - OR Amount > 0 (partial/split bills if any, but usually PAID covers it)
    // - We EXCLUDE completely empty/pending bills from the list to avoid "dummy" data appearance
    const where = {
      [Op.or]: [
        { status: 'PAID' },
        { amount: { [Op.gt]: 0 } }
      ]
    };

    const orderWhere = {};

    // 2. Date Filtering (bill_date is DATEONLY in DB)
    if (start_date && end_date) {
      where.bill_date = { [Op.between]: [start_date, end_date] };
    } else if (start_date) {
      where.bill_date = { [Op.gte]: start_date };
    } else if (end_date) {
      where.bill_date = { [Op.lte]: end_date };
    }

    // 3. Unit Filter (via Order)
    if (unit_id && unit_id.trim() !== '') {
      const pUnitId = parseInt(unit_id);
      if (!isNaN(pUnitId)) {
        orderWhere.unit_id = pUnitId;
      }
    }

    // 4. Payment Mode Filter (via Order)
    if (payment_mode && payment_mode.trim() !== '') {
      const validPaymentModes = ['UPI', 'CASH', 'FREE', 'GUEST'];
      if (!validPaymentModes.includes(payment_mode)) {
        return res.status(400).json({ error: `Invalid payment_mode filter. Must be one of: ${validPaymentModes.join(', ')}` });
      }
      orderWhere.payment_mode = payment_mode;
    }

    // 5. Pagination Setup
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 50));
    const offset = (pageNum - 1) * limitNum;

    // 6. Main Query
    // We use findAndCountAll with 'required: true' on the Order include to ensure strict INNER JOIN.
    // This effectively filters bills by order properties (unit, payment_mode).
    const { count, rows: bills } = await OrderDayBill.findAndCountAll({
      where,
      include: [
        {
          model: Order,
          as: 'order',
          where: Object.keys(orderWhere).length > 0 ? orderWhere : undefined,
          required: true, // INNER JOIN: bill MUST have a valid order matching filters
          include: [{
            model: Unit, // Include Unit info for display
            as: 'unit',
            attributes: ['id', 'name', 'code']
          }],
          attributes: ['id', 'unit_id', 'order_code', 'payment_mode', 'payment_status', 'total_amount']
        },
        {
          model: OrderItem, // Include Items for display (can be empty if deleted, checking for nulls later)
          as: 'items',
          include: [{
            model: Product,
            as: 'product',
            attributes: ['id', 'name_en', 'name_ta']
          }]
        }
      ],
      // Sort by Created At DESC (Latest first) ensuring stable sort order
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      limit: limitNum,
      offset: offset,
      distinct: true // Important for accurate count with includes
    });

    // 7. Format Response
    // We map the DB results to a clean flat structure for the frontend table.
    // Since we are now filtering at DB level, every row returned is a valid log entry.
    const logs = bills.map(bill => {
      // Determine if this is the "main" bill for the order to show full payment details
      const isMainBill = bill.status === 'PAID';

      return {
        id: bill.id,
        bill_date: bill.bill_date,
        created_at: bill.createdAt, // Send full timestamp for proper time display
        amount: bill.amount,
        is_printed: bill.is_printed,
        printed_at: bill.printed_at,

        // Order Details
        order_id: bill.order?.id,
        order_code: bill.order?.order_code,
        payment_mode: bill.order?.payment_mode,
        payment_status: bill.status, // Use specific bill status (PAID/PENDING) not just order status

        // Unit Details
        unit: bill.order?.unit, // Full object for frontend
        unit_name: bill.order?.unit?.name || 'Unknown Unit',

        // Item Summary (Optional: currently frontend takes first item or iterates, 
        // strictly speaking typical logs show "transaction" level info. 
        // If frontend needs item details per row, we'd need to flat-map, 
        // but current pagination is per BILL, so we return the bill object enriched.)
        // We will return the items array attached so the "View" modal works.
        items: bill.items?.map(item => ({
          id: item.id,
          product_name: item.product?.name_en || 'Unknown Item',
          product_name_ta: item.product?.name_ta,
          quantity: item.quantity,
          total_price: item.total_price
        })) || []
      };
    });

    res.json({
      logs,
      total: count,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(count / limitNum)
    });

  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single bill details (Aggregated view for multi-date orders)
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    // 1. Fetch the requested bill first to find the Order ID
    const initialBill = await OrderDayBill.findByPk(req.params.id);

    if (!initialBill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // 2. Fetch ALL sibling bills for this Order to show complete transaction context
    const allBills = await OrderDayBill.findAll({
      where: { order_id: initialBill.order_id },
      include: [
        {
          model: Order,
          as: 'order',
          include: [{
            model: Unit,
            as: 'unit',
            attributes: ['id', 'name', 'code']
          }],
          attributes: ['id', 'payment_mode', 'payment_status', 'total_amount', 'createdAt', 'order_code']
        },
        {
          model: OrderItem,
          as: 'items',
          include: [{
            model: Product,
            as: 'product',
            attributes: ['id', 'name_en', 'name_ta', 'price']
          }]
        }
      ],
      order: [['bill_date', 'ASC']] // Sort by booking date
    });

    if (!allBills || allBills.length === 0) {
      return res.status(404).json({ error: 'Order details not found' });
    }

    // 3. Construct the "Single Bill" Response
    const mainOrder = allBills[0].order;

    // Group items by booking date
    const itemsByDate = [];

    for (const bill of allBills) {
      const dateStr = bill.bill_date; // YYYY-MM-DD
      const dayItems = bill.items.map(item => ({
        id: item.id,
        product_name: item.product?.name_en || 'Unknown Item',
        product_name_ta: item.product?.name_ta,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price
      }));

      // Find if we already have this date entry (shouldn't happen with correct DB structure but safe to check)
      let dateGroup = itemsByDate.find(g => g.booking_date === dateStr);
      if (dateGroup) {
        dateGroup.items.push(...dayItems);
      } else {
        itemsByDate.push({
          booking_date: dateStr,
          items: dayItems
        });
      }
    }

    // Determine Booking Range
    const dates = allBills.map(b => new Date(b.bill_date));
    const minDate = new Date(Math.min(...dates)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const maxDate = new Date(Math.max(...dates)).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const bookingRange = dates.length > 1 ? `${minDate} - ${maxDate}` : minDate;

    const response = {
      id: initialBill.id, // Keep the requested ID for reference
      bill_date: mainOrder.createdAt, // Payment Date (as requested)
      booking_range: bookingRange,    // For UI display
      amount: mainOrder.total_amount, // Total Order Amount
      payment_mode: mainOrder.payment_mode,
      payment_status: mainOrder.payment_status,
      order_id: mainOrder.id,
      order_code: mainOrder.order_code,
      unit: mainOrder.unit,
      is_printed: initialBill.is_printed, // Status of the requested bill

      // The crucial part: items grouped by date
      items_by_date: itemsByDate
    };

    res.json(response);
  } catch (error) {
    console.error('Get bill details error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete all bills (admin only) - respects current filters
router.delete('/all', requireAdmin, async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { start_date, end_date, unit_id, payment_mode } = req.query;

    // Apply SAME filtering logic as GET / to ensure consistent deletion
    const where = {
      [Op.or]: [
        { status: 'PAID' },
        { amount: { [Op.gt]: 0 } }
      ]
    };
    const orderWhere = {};

    if (start_date && end_date) {
      where.bill_date = { [Op.between]: [start_date, end_date] };
    } else if (start_date) {
      where.bill_date = { [Op.gte]: start_date };
    } else if (end_date) {
      where.bill_date = { [Op.lte]: end_date };
    }

    if (unit_id) {
      const pUnitId = parseInt(unit_id);
      if (!isNaN(pUnitId)) orderWhere.unit_id = pUnitId;
    }

    if (payment_mode) {
      const validPaymentModes = ['UPI', 'CASH', 'FREE', 'GUEST'];
      if (!validPaymentModes.includes(payment_mode)) {
        await transaction.rollback();
        return res.status(400).json({ error: `Invalid payment_mode filter.` });
      }
      orderWhere.payment_mode = payment_mode;
    }

    const billsToDelete = await OrderDayBill.findAll({
      where,
      include: [{
        model: Order,
        as: 'order',
        where: orderWhere, // This enforces the unit/mode filters
        attributes: ['id'],
        required: true
      }],
      transaction
    });

    const billIds = billsToDelete.map(bill => bill.id);
    const orderIds = [...new Set(billsToDelete.map(bill => bill.order_id))];

    if (billIds.length === 0) {
      await transaction.rollback();
      return res.json({ success: true, message: 'No bills found matching criteria', deletedCount: 0 });
    }

    // Delete items first
    await OrderItem.destroy({
      where: { order_day_bill_id: { [Op.in]: billIds } },
      transaction
    });

    // Delete bills
    await OrderDayBill.destroy({
      where: { id: { [Op.in]: billIds } },
      transaction
    });

    // Cleanup empty orders
    for (const orderId of orderIds) {
      const remainingBills = await OrderDayBill.count({
        where: { order_id: orderId },
        transaction
      });
      if (remainingBills === 0) {
        await Order.destroy({ where: { id: orderId }, transaction });
      }
    }

    await transaction.commit();

    res.json({
      success: true,
      message: `Successfully deleted ${billIds.length} records.`,
      deletedCount: billIds.length
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Delete all bills error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete bill (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const bill = await OrderDayBill.findByPk(req.params.id, { transaction });

    if (!bill) {
      await transaction.rollback();
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Delete items
    await OrderItem.destroy({
      where: { order_day_bill_id: bill.id },
      transaction
    });

    // Delete bill
    await bill.destroy({ transaction });

    // Cleanup order if empty
    const remainingBills = await OrderDayBill.count({
      where: { order_id: bill.order_id },
      transaction
    });

    if (remainingBills === 0) {
      await Order.destroy({
        where: { id: bill.order_id },
        transaction
      });
    }

    await transaction.commit();
    res.json({ success: true, message: 'Transaction deleted successfully' });
  } catch (error) {
    await transaction.rollback();
    console.error('Delete bill error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
