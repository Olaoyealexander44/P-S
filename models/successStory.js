const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const successStorySchema = new Schema({
    userId: String,
    image: String,
    name: String,
    title: String,
    location: String,
    story: String,
    mobileStory: String,
    impact: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const SuccessStory = mongoose.model('SuccessStory', successStorySchema);

module.exports = SuccessStory;