const express = require('express');
const router = express.Router();
const Blog = require('../models/blog');
const User = require('../models/user');

// Get all blogs
router.get('/', async (req, res) => {
    try {
        const blogs = await Blog.find().sort({ createdAt: -1 });
        res.json({
            status: "SUCCESS",
            data: blogs
        });
    } catch (err) {
        res.json({
            status: "FAILED",
            message: "An error occurred while fetching blogs"
        });
    }
});

// Create a new blog
router.post('/', async (req, res) => {
    let { author, text, img, images, userId } = req.body;
    
    if (!author || !text) {
         return res.json({
            status: "FAILED",
            message: "Empty input fields!"
        });
    }

    const newBlog = new Blog({
        author,
        userId, // Save userId
        text,
        img,
        images
    });

    try {
        const result = await newBlog.save();
        res.json({
            status: "SUCCESS",
            message: "Blog created successfully",
            data: result
        });
    } catch (err) {
        res.json({
            status: "FAILED",
            message: "An error occurred while creating blog"
        });
    }
});

// Delete a blog
router.delete('/:id', async (req, res) => {
    const { userId } = req.body; // Expect userId in body for verification

    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.json({ status: "FAILED", message: "Blog not found" });
        }

        // Check if user is admin
        let isAdmin = false;
        if (userId) {
            const user = await User.findById(userId);
            if (user && user.role === 'admin') {
                isAdmin = true;
            }
        }

        // Verify ownership or admin privileges
        if (blog.userId && blog.userId !== userId && !isAdmin) {
            return res.json({ status: "FAILED", message: "Unauthorized action" });
        }

        await Blog.findByIdAndDelete(req.params.id);
        res.json({ status: "SUCCESS", message: "Blog deleted successfully" });
    } catch (err) {
        res.json({ status: "FAILED", message: "An error occurred while deleting blog" });
    }
});

// Edit a blog
router.put('/:id', async (req, res) => {
    const { userId, text, images, img } = req.body;

    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.json({ status: "FAILED", message: "Blog not found" });
        }

        if (blog.userId && blog.userId !== userId) {
            return res.json({ status: "FAILED", message: "Unauthorized action" });
        }

        if (text) blog.text = text;
        if (images) blog.images = images;
        if (img) blog.img = img;

        await blog.save();
        res.json({ 
            status: "SUCCESS", 
            message: "Blog updated successfully",
            data: blog
        });
    } catch (err) {
        res.json({ status: "FAILED", message: "An error occurred while updating blog" });
    }
});

// Like a blog (Toggle)
router.post('/:id/like', async (req, res) => {
    const { userId } = req.body;

    if (!userId) {
        return res.json({
            status: "FAILED",
            message: "User ID is required to like a post"
        });
    }

    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.json({
                status: "FAILED",
                message: "Blog not found"
            });
        }

        // Handle legacy data where likes might be a number
        if (!Array.isArray(blog.likes)) {
            blog.likes = [];
        }

        const index = blog.likes.indexOf(userId);
        if (index === -1) {
            // Like
            blog.likes.push(userId);
        } else {
            // Unlike
            blog.likes.splice(index, 1);
        }

        await blog.save();
        res.json({
            status: "SUCCESS",
            message: index === -1 ? "Blog liked" : "Blog unliked",
            data: blog
        });
    } catch (err) {
        console.error(err);
        res.json({
            status: "FAILED",
            message: "An error occurred while liking blog"
        });
    }
});

// Comment on a blog
router.post('/:id/comment', async (req, res) => {
    const { text, author, userId } = req.body;

    if (!text || !userId) {
        return res.json({
            status: "FAILED",
            message: "Comment text and User ID are required"
        });
    }

    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.json({
                status: "FAILED",
                message: "Blog not found"
            });
        }
        
        blog.comments.push({
            text,
            author: author || "Anonymous",
            userId
        });
        
        await blog.save();
        res.json({
            status: "SUCCESS",
            message: "Comment added successfully",
            data: blog
        });
    } catch (err) {
        res.json({
            status: "FAILED",
            message: "An error occurred while commenting"
        });
    }
});

// Edit a comment
router.put('/:id/comment/:commentId', async (req, res) => {
    const { text, userId } = req.body;
    
    if (!text || !userId) {
        return res.json({
            status: "FAILED",
            message: "New text and User ID are required"
        });
    }

    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.json({ status: "FAILED", message: "Blog not found" });
        }

        const comment = blog.comments.id(req.params.commentId);
        if (!comment) {
            return res.json({ status: "FAILED", message: "Comment not found" });
        }

        if (comment.userId !== userId) {
            return res.json({ status: "FAILED", message: "Unauthorized action" });
        }

        comment.text = text;
        await blog.save();

        res.json({
            status: "SUCCESS",
            message: "Comment updated successfully",
            data: blog
        });
    } catch (err) {
        res.json({ status: "FAILED", message: "An error occurred while editing comment" });
    }
});

// Delete a comment
router.delete('/:id/comment/:commentId', async (req, res) => {
    const { userId } = req.body;

    if (!userId) {
        return res.json({
            status: "FAILED",
            message: "User ID is required"
        });
    }

    try {
        const blog = await Blog.findById(req.params.id);
        if (!blog) {
            return res.json({ status: "FAILED", message: "Blog not found" });
        }

        const comment = blog.comments.id(req.params.commentId);
        if (!comment) {
            return res.json({ status: "FAILED", message: "Comment not found" });
        }

        if (comment.userId !== userId) {
            return res.json({ status: "FAILED", message: "Unauthorized action" });
        }

        comment.deleteOne();
        await blog.save();

        res.json({
            status: "SUCCESS",
            message: "Comment deleted successfully",
            data: blog
        });
    } catch (err) {
        console.error(err);
        res.json({ status: "FAILED", message: "An error occurred while deleting comment" });
    }
});

module.exports = router;