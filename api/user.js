const express = require('express');
const router = express.Router();

//mongodb user model
const User = require('./../models/user'); 

//password handler

const bcrypt = require('bcrypt');

//signup
router.post('/signup', (req, res) => {
    let {name, email, password} = req.body;
    name = name.trim();
    email = email.trim();
    password = password.trim();

    if (name == '' || email == '' || password == '') {
        return res.json({
            status: 'FAILED',
            message: 'Empty input fields!'
        });
    } else if (!/^[a-zA-Z ]+$/.test(name)) {
        return res.json({
            status: 'FAILED',
            message: 'Invalid name format!'
        });
    } else if (!/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)) {
        return res.json({
            status: 'FAILED',
            message: 'Invalid email format!'
        });
    } else if (password.length < 8) {
        return res.json({
            status: 'FAILED',
            message: 'Password is too short!'
        });
    } else {
        //checking if user already exist
        User.find({email}).then(result => {
            if (result.length > 0) {
                res.json({
                    status: 'FAILED',
                    message: 'User already exist!'
                });
            } else {
                //try to create new user
                const saltRounds = 10;
                bcrypt.hash(password, saltRounds).then(hash => {
                    const newUser = new User({
                        name,
                        email,
                        password: hash,
                    });

                    newUser.save().then(result => {
                        res.json({
                            status: 'SUCCESS',
                            message: 'Signup successfully!',
                            data: result,
                        });
                    }).catch(err => {
                        res.json({
                            status: 'FAILED',
                            message: 'An error occurred while saving user account password!',
                        });
                    });
                }).catch(err => {
                    res.json({
                        status: 'FAILED',
                        message: 'An error occurred while hashing password!',
                    });
                });
            }
        }).catch(err => {
            console.log(err);
            res.json({
                status: 'FAILED',
                message: 'An error occurred while checking for existing user!',
            });
        });
    }
});

//signin
router.post('/signin', (req, res) => {
    let {email, password} = req.body;
    email = email.trim();
    password = password.trim(); 
    if (email == '' || password == '') {
        return res.json({
            status: 'FAILED',
            message: 'Empty input fields!',
        });
    } else {
        //checking if user already exist
        User.find({email}).then(result => {
            if (result.length > 0) {
                //compare password
                const hash = result[0].password;
                bcrypt.compare(password, hash).then(response => {
                    if (response) {
                        res.json({
                            status: 'SUCCESS',
                            message: 'Signin successfully!',
                            data: result,
                        });
                    } else {
                        res.json({
                            status: 'FAILED',
                            message: 'Invalid password!',
                        });
                    }
                }).catch(err => {
                    res.json({
                        status: 'FAILED',
                        message: 'An error occurred while comparing password!',
                    });
                });
            } else {
                res.json({
                    status: 'FAILED',
                    message: 'User not found!',
                });
            }
        }).catch(err => {
            console.log(err);
            res.json({
                status: 'FAILED',
                message: 'An error occurred while checking for existing user!',
            });
        });
    }
});

module.exports = router;
