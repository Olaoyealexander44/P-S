const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const blogSchema = new Schema({
    author: String,
    userId: String, // ID of the user who created the blog
    text: String,
    img: String,
    images: [String], // Array of image strings (Base64 or URLs)
    likes: [String], // Array of User IDs
    comments: [{
        text: String,
        author: String,
        userId: String, // Store the ID of the user who commented
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const Blog = mongoose.model('Blog', blogSchema);

module.exports = Blog;