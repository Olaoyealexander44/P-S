const express = require('express');
const router = express.Router();
const SuccessStory = require('../models/successStory');
const User = require('../models/user');

// Get all stories
router.get('/', async (req, res) => {
    try {
        const stories = await SuccessStory.find().sort({ createdAt: -1 });
        res.json({
            status: "SUCCESS",
            data: stories
        });
    } catch (err) {
        res.json({
            status: "FAILED",
            message: "An error occurred while fetching stories"
        });
    }
});

// Create a new story (Admin only)
router.post('/', async (req, res) => {
    let { userId, image, name, title, location, story, mobileStory, impact } = req.body;
    
    if (!userId || !image || !name || !title || !story) {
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

        const newStory = new SuccessStory({
            userId, image, name, title, location, story, mobileStory, impact
        });

        const result = await newStory.save();
        res.json({
            status: "SUCCESS",
            message: "Story created successfully",
            data: result
        });
    } catch (err) {
        console.error(err);
        res.json({
            status: "FAILED",
            message: "An error occurred while creating story"
        });
    }
});

// Delete a story (Admin only)
router.delete('/:id', async (req, res) => {
    const { userId } = req.body;

    try {
        const user = await User.findById(userId);
        const story = await SuccessStory.findById(req.params.id);

        if (!story) {
             return res.json({ status: "FAILED", message: "Story not found" });
        }

        if (user.role !== 'admin' && story.userId !== userId) {
            return res.json({ status: "FAILED", message: "Unauthorized action. You can only delete your own stories." });
        }

        await SuccessStory.findByIdAndDelete(req.params.id);
        res.json({ status: "SUCCESS", message: "Story deleted successfully" });
    } catch (err) {
        console.error(err);
        res.json({ status: "FAILED", message: "An error occurred while deleting story" });
    }
});

module.exports = router;