const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const menOfExcellenceSchema = new Schema({
    userId: String,
    image: String,
    name: String,
    title: String,
    location: String,
    achievement: String,
    impact: String,
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const MenOfExcellence = mongoose.model('MenOfExcellence', menOfExcellenceSchema);

module.exports = MenOfExcellence;