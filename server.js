require('./config/db');

const express = require('express');
const app = express();
const port = process.env.PORT || 5000;
const userRouter = require('./api/user');
const blogRouter = require('./api/blog');
const lifeChangingStoryRouter = require('./api/lifeChangingStory');
const successStoryRouter = require('./api/successStory');
const menOfExcellenceRouter = require('./api/menOfExcellence');
const cors = require('cors');
app.use(cors());



app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.use('/user', userRouter);
app.use('/blog', blogRouter);
app.use('/lifeChangingStory', lifeChangingStoryRouter);
app.use('/successStory', successStoryRouter);
app.use('/menOfExcellence', menOfExcellenceRouter);

app.get('/', (req, res) => {
    console.log('[SERVER] Root endpoint accessed');
    res.send('Backend Server is Running!');
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});