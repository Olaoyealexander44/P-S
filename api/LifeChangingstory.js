const express = require('express');
const router = express.Router();
const LifeChangingStory = require('../models/lifeChangingStory');
const User = require('../models/user');

// Get all stories
router.get('/', async (req, res) => {
    try {
        const stories = await LifeChangingStory.find().sort({ createdAt: -1 });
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

// Create a new story (Open to all authenticated users)
router.post('/', async (req, res) => {
    let { userId, type, media, poster, title, caption, readTime } = req.body;
    
    if (!userId || !title || !caption || !media) {
         return res.json({
            status: "FAILED",
            message: "Empty input fields!"
        });
    }

    try {
        // Verify user exists
        const user = await User.findById(userId);
        if (!user) {
            return res.json({
                status: "FAILED",
                message: "User not found"
            });
        }

        const newStory = new LifeChangingStory({
            userId,
            type,
            media,
            poster,
            title,
            caption,
            readTime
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

// Delete a story (Admin or Owner only)
router.delete('/:id', async (req, res) => {
    const { userId } = req.body;

    try {
        const story = await LifeChangingStory.findById(req.params.id);
        if (!story) {
            return res.json({ status: "FAILED", message: "Story not found" });
        }

        const user = await User.findById(userId);
        if (!user) {
             return res.json({ status: "FAILED", message: "User verification failed" });
        }

        // Allow if user is admin OR if user is the owner of the story
        if (user.role !== 'admin' && story.userId !== userId) {
            return res.json({
                status: "FAILED",
                message: "Unauthorized action. You can only delete your own stories."
            });
        }

        await LifeChangingStory.findByIdAndDelete(req.params.id);
        res.json({ status: "SUCCESS", message: "Story deleted successfully" });
    } catch (err) {
        console.error(err);
        res.json({ status: "FAILED", message: "An error occurred while deleting story" });
    }
});

module.exports = router;