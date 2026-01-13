const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const lifeChangingStorySchema = new Schema({
    userId: String, // To track who posted the story
    type: {
        type: String,
        enum: ['picture', 'video'],
        default: 'picture'
    },
    media: String, // URL or Base64
    poster: String, // For videos
    title: String,
    caption: String,
    readTime: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const LifeChangingStory = mongoose.model('LifeChangingStory', lifeChangingStorySchema);

module.exports = LifeChangingStory;