require('./config/db');

const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
const userRouter = require('./api/user');
import cors from 'cors';
app.use(cors());



app.use(express.json());
app.use(cors());

app.use('/user', userRouter);

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});