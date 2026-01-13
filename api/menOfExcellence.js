const express = require('express');
const router = express.Router();
const MenOfExcellence = require('../models/menOfExcellence');
const User = require('../models/user');

// Get all items
router.get('/', async (req, res) => {
    try {
        const items = await MenOfExcellence.find().sort({ createdAt: -1 });
        res.json({
            status: "SUCCESS",
            data: items
        });
    } catch (err) {
        res.json({
            status: "FAILED",
            message: "An error occurred while fetching items"
        });
    }
});

// Create a new item (Admin only)
router.post('/', async (req, res) => {
    let { userId, image, name, title, location, achievement, impact } = req.body;
    
    if (!userId || !image || !name || !title || !achievement) {
         return res.json({
            status: "FAILED",
            message: "Empty input fields!"
        });
    }

    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.json({
                status: "FAILED",
                message: "User not found"
            });
        }

        const newItem = new MenOfExcellence({
            userId, image, name, title, location, achievement, impact
        });

        const result = await newItem.save();
        res.json({
            status: "SUCCESS",
            message: "Item created successfully",
            data: result
        });
    } catch (err) {
        console.error(err);
        res.json({
            status: "FAILED",
            message: "An error occurred while creating item"
        });
    }
});

// Delete an item (Admin only)
router.delete('/:id', async (req, res) => {
    const { userId } = req.body;

    try {
        const user = await User.findById(userId);
        const item = await MenOfExcellence.findById(req.params.id);

        if (!item) {
             return res.json({ status: "FAILED", message: "Item not found" });
        }

        if (user.role !== 'admin' && item.userId !== userId) {
            return res.json({ status: "FAILED", message: "Unauthorized action. You can only delete your own items." });
        }

        await MenOfExcellence.findByIdAndDelete(req.params.id);
        res.json({ status: "SUCCESS", message: "Item deleted successfully" });
    } catch (err) {
        console.error(err);
        res.json({ status: "FAILED", message: "An error occurred while deleting item" });
    }
});

module.exports = router;