const express = require('express');
const router = express.Router();

//mongodb user model
const User = require('./../models/user'); 

//mongodb userverifcation model
const UserVerification = require('./../models/userverification');

//mongodb passwordreset model
const PasswordReset = require('./../models/passwordrest');



//email handler
const nodemailer = require('nodemailer');

//unique id string
const { v4: uuidv4 } = require('uuid');

//env variables
require('dotenv').config();

//path for static verified page
const path = require('path');

//password handler
const bcrypt = require('bcrypt');
const { error } = require('console');

//Nodemailer transporter
let transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.AUTH_EMAIL,
        pass: process.env.AUTH_PASSWORD,
    },
});

//testing success
transporter.verify((error, success) => {
    if (error) {
        console.error('Email server configuration error:', error);
        console.log('Falling back to Ethereal Email (Development Mode)...');
        
        nodemailer.createTestAccount().then(testAccount => {
            transporter = nodemailer.createTransport({
                host: "smtp.ethereal.email",
                port: 587,
                secure: false, // true for 465, false for other ports
                auth: {
                    user: testAccount.user, // generated ethereal user
                    pass: testAccount.pass, // generated ethereal password
                },
            });
            console.log('Ethereal Email transporter ready.');
            console.log('Preview URL will be logged after sending email.');
        }).catch(err => {
            console.error('Failed to create Ethereal account:', err);
        });
    } else {
        console.log('Email server is ready to send messages');
        console.log(success);
    }
});

//admin signup
router.post('/admin/signup', (req, res) => {
    let {name, email, password, adminCode} = req.body;
    console.log(`[ADMIN SIGNUP] Request received for: ${email}`);
    name = name.trim();
    email = email.trim();
    password = password.trim();
    adminCode = adminCode ? adminCode.trim() : '';
    
    // Admin secret from environment variables
    const ADMIN_SECRET = process.env.ADMIN_SECRET_CODE;

    if (name == '' || email == '' || password == '' || adminCode == '') {
        return res.json({
            status: 'FAILED',
            message: 'Empty input fields!'
        });
    } else if (adminCode !== ADMIN_SECRET) {
        return res.json({
            status: 'FAILED',
            message: 'Invalid Admin Code!'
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
                        verified: false,
                        role: 'admin'
                    });

                    newUser.save().then(result => {
                        console.log(`[ADMIN SIGNUP] Success (Pending Verification) for: ${email}`);
                        // Handle account verification
                        sendVerificationEmail(result, res);
                    }).catch(err => {
                        res.json({
                            status: 'FAILED',
                            message: 'An error occurred while saving admin account!',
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

//signup
router.get('/signup', (req, res) => {
    res.json({ status: 'INFO', message: 'This endpoint expects a POST request.' });
});

router.post('/signup', (req, res) => {
    let {name, email, password} = req.body;
    console.log(`[SIGNUP] Request received for: ${email}`);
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
                        verified: false,
                    });

                    newUser.save().then(result => {
                        console.log(`[SIGNUP] Success (Pending Verification) for: ${email}`);
                        // Handle account verification
                        sendVerificationEmail(result, res);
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

//send verification email
const sendVerificationEmail = ({_id, email}, res) => {
    // url to be used in the email
    const currentUrl = 'http://localhost:5000/';
    const uniqueString = uuidv4() + _id;

    //mail options
    const mailOptions = {
        from: process.env.AUTH_EMAIL,
        to: email,
        subject: 'Email Verification',
        html: `<p>Verify your email address to complete the signup and login process.</p><p>This link <b>expires in 6 hours</b>.</p><p>Press <a href=${currentUrl + "user/verify/" + _id + "/" + uniqueString}>here</a> to proceed.</p>`,
    };

    //hash the uniqueString
    const saltRounds = 10;
    bcrypt
        .hash(uniqueString, saltRounds)
        .then((hashedUniqueString) => {
            //set values in userVerification collection
            const newUserVerification = new UserVerification({
                userId: _id,
                uniqueString: hashedUniqueString,
                createdAt: Date.now(),
                expiresAt: Date.now() + 21600000,
            });

            newUserVerification
                .save()
                .then(() => {
                    transporter
                .sendMail(mailOptions)
                .then((info) => {
                    //email sent and verification record saved
                    console.log("Message sent: %s", info.messageId);
                    // Preview only available when sending through an Ethereal account
                    if (nodemailer.getTestMessageUrl(info)) {
                        console.log("Preview URL: %s", nodemailer.getTestMessageUrl(info));
                    }
                    
                    res.json({
                        status: 'PENDING',
                        message: "Verification email sent",
                    });
                })
                        .catch((error) => {
                            console.log(error);
                            res.json({
                                status: 'FAILED',
                                message: "Email verification failed",
                            });
                        })
                })
                .catch((error) => {
                    console.log(error);
                    res.json({
                        status: 'FAILED',
                        message: "Couldn't save email verification details",
                    });
                })
        })
        .catch(() => {
            res.json({
                status: 'FAILED',
                message: 'An error occurred while hashing unique string!',
            });
        });
};

//verify email
router.get('/verify/:userId/:uniqueString', (req, res) => {
    let {userId, uniqueString} = req.params;
    console.log(`[VERIFY] Request received for userId: ${userId}`);

    UserVerification
    .find({userId})
    .then((result) =>{
        if (result.length > 0) {
            //user verification record exist so we proceed
            const expiresAt = result[0].expiresAt;
            const hashedUniqueString = result[0].uniqueString;
             
            if(expiresAt < Date.now()) {
                //record has expired, so delete it
                UserVerification
                .deleteOne({userId})
                .then(result => {
                    User
                    .deleteOne({_id: userId})
                    .then(() => {
                        let message = "Link has expired. Please sign up again.";
                        res.redirect(`/user/verified?error=true&message=${message}`);
                    })
                    .catch(error => {
                        let message = "Clearing user with expired link failed";
                        res.redirect(`/user/verified?error=true&message=${message}`);
                    })
                })
                .catch((error) => {
                    console.log(error);
                    let message = "An error occurred while clearing expired user verification record";
                    res.redirect(`/user/verified?error=true&message=${message}`);
                })
            } else {
                //valid record exist so we will validate the user string
                //first compare the hashed unique string
                bcrypt
                .compare(uniqueString, hashedUniqueString)
                .then((result) => {
                    if (result) {
                        //valid unique string matched 
                        User
                        .updateOne({_id: userId}, {$set: {verified: true}})
                        .then(() => {
                            UserVerification
                            .deleteOne({userId})
                            .then(() => {
                               res.redirect('/user/verified');
                            })
                            .catch((error) => {
                                console.log(error);
                                let message = "An error occurred while finalizing verification.";
                                res.redirect(`/user/verified?error=true&message=${message}`);
                            })
                        })
                        .catch((error) => {
                            console.log(error);
                            let message = "An error occurred while updating user record to verified.";
                            res.redirect(`/user/verified?error=true&message=${message}`);
                        })
                    } else {
                        //invalid unique string
                        let message = "Invalid verification details. Please check your inbox.";
                        res.redirect(`/user/verified?error=true&message=${message}`);
                    }
                })
                .catch(error => {
                    console.log(error);
                    let message = "An error occurred while comparing unique strings.";
                    res.redirect(`/user/verified?error=true&message=${message}`);
                })
            } 
        } else {
            //user verification record does not exist
            let message = "Account record doesn't exist or has been verified already. Please sign up or log in.";
            res.redirect(`/user/verified?error=true&message=${message}`);
        }
    })
    .catch((error) => {
        console.log(error);
        let message = "An error occurred while checking for existing user verification record";
        res.redirect(`/user/verified?error=true&message=${message}`);
    });
});



//verified page route
router.get("/verified", (req, res) => {
    console.log('[VERIFIED] Serving verified.html page');
    res.sendFile(path.join(__dirname, "./../view/verified.html"));
});

//password reset page route
router.get("/reset_password_page/:userId/:resetString", (req, res) => {
    let { userId, resetString } = req.params;
    console.log(`[RESET PAGE] Serving passwordreset.html for userId: ${userId}`);
    res.sendFile(path.join(__dirname, "./../view/passwordreset.html"));
});

//signin
router.get('/signin', (req, res) => {
    res.json({ status: 'INFO', message: 'This endpoint expects a POST request.' });
});

router.post('/signin', (req, res) => {
    let {email, password} = req.body;
    console.log(`[SIGNIN] Request received for: ${email}`);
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
                //check if user is verified
                if (!result[0].verified) {
                    return res.json({
                        status: 'FAILED',
                        message: 'Email not verified! Please check your email inbox.',
                    });
                }
                //compare password
                const hash = result[0].password;
                bcrypt.compare(password, hash).then(response => {
                    if (response) {
                        console.log(`[SIGNIN] Success for: ${email}`);
                        // Create a user object with a mock token
                        const user = result[0].toObject();
                        user.token = "mock-token-" + user._id;

                        res.json({
                            status: 'SUCCESS',
                            message: 'Signin successfully!',
                            data: user,
                        });
                    } else {
                        console.log(`[SIGNIN] Failed (Invalid Password) for: ${email}`);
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
                console.log(`[SIGNIN] Failed (User Not Found) for: ${email}`);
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

//admin signin
router.post('/admin/signin', (req, res) => {
    let {email, password} = req.body;
    console.log(`[ADMIN SIGNIN] Request received for: ${email}`);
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
                //check if user is verified
                if (!result[0].verified) {
                    return res.json({
                        status: 'FAILED',
                        message: 'Email not verified! Please check your email inbox.',
                    });
                }
                
                // Check for admin role
                if (result[0].role !== 'admin') {
                    return res.json({
                        status: 'FAILED',
                        message: 'Access Denied: This account does not have admin privileges.',
                    });
                }

                //compare password
                const hash = result[0].password;
                bcrypt.compare(password, hash).then(response => {
                    if (response) {
                        console.log(`[ADMIN SIGNIN] Success for: ${email}`);
                        // Create a user object with a mock token
                        const user = result[0].toObject();
                        user.token = "mock-token-" + user._id;

                        res.json({
                            status: 'SUCCESS',
                            message: 'Admin signin successful!',
                            data: user,
                        });
                    } else {
                        console.log(`[ADMIN SIGNIN] Failed (Invalid Password) for: ${email}`);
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
                console.log(`[ADMIN SIGNIN] Failed (User Not Found) for: ${email}`);
                res.json({
                    status: 'FAILED',
                    message: 'Admin account not found!',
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

//password rest stuff
router.post('/requestpasswordreset', (req, res) => {
    const {email, redirectUrl} = req.body;

    //check if email exist
    User
    .find({email})
    .then(data => {
        if (data.length > 0) {
           // user exist

           // if user is not verified
           if (!data[0].verified) {
            return res.json({
                status: 'FAILED',
                message: 'Email not verified! Please check your email inbox.',
            });
           }else {
            // proceed with email to reset password
            sendResetPasswordEmail(data[0], redirectUrl, res); 
           }
        } else {
            res.json({
                status: 'FAILED',
                message: 'No account with the supplied email exists!',
            });
        }
    })
    .catch(err => {
        console.log(err);
        res.json({
            status: 'FAILED',
            message: 'An error occurred while checking for existing user!',
        });
    })
});

// send reset password email
const sendResetPasswordEmail = ({_id, email}, redirectUrl, res) => {
    const resetString = uuidv4() + _id;

    //first clear all existing  reset record
    PasswordReset
    .deleteMany({userId: _id})
    .then(() => {
        //reset record deleted succesfully
        // now we reset the email
        //mail options
        const mailOptions = {
            from: process.env.AUTH_EMAIL,
            to: email,
            subject: 'Password Reset',
            html: `<p>We heard that you lost the password for your account.</p><p>Don't worry, use the link below to reset it.</p><p>This link <b>expires in 60 minutes</b>.</p><p>Press <a href=${redirectUrl + "/" + _id + "/" + resetString}>here</a> to proceed.</p>`,
        };

        // hash the reset string
        const saltRounds = 10;
        bcrypt
        .hash(resetString, saltRounds)
        .then(hashedResetString => {
            // set values in password collection
            const newPasswordReset = new PasswordReset({
                userId: _id,
                resetString: hashedResetString,
                createdAt: Date.now(),
                expiresAt: Date.now() + 3600000, // 1 hour
            });
            // save the new password reset record
            newPasswordReset
            .save()
            .then(()=> {
                // send email
                transporter.sendMail(mailOptions)
                .then(info => {
                    console.log('Email sent: ' + info.response);
                    res.json({
                        status: 'PENDING',
                        message: 'Password reset email sent!',
                    });
                })
                .catch(error => {
                    console.log(error);
                    res.json({
                        status: 'FAILED',
                        message: 'An error occurred while sending reset email!',
                    });
                });
            })
            .catch(error => {
                console.log(error);
                res.json({
                    status: 'FAILED',
                    message: 'An error occurred while saving reset record!',
                });
            })
        })
        .catch(err => {
            console.log(err);
            res.json({ 
                status: 'FAILED',
                message: 'An error occurred while hashing reset string!',
            });
        });
    })
    .catch(err => {
        console.log(err);
        res.json({ 
            status: 'FAILED',
            message: 'Clearing existing reset records failed!',
        });
    })
};
    
//actual password reset
router.post('/resetpassword', (req, res) => {
    let {userId, resetString, newPassword} = req.body;

    PasswordReset
    .find({userId})
    .then(result => {
        if (result.length > 0) {
            //password reset record exists so we proceed
            const {expiresAt} = result[0];
            const hashedResetString = result[0].resetString;
            
            //check if reset record has expired
            if (expiresAt < Date.now()) {
                //reset record has expired
                PasswordReset
                .deleteOne({userId})
                .then(() => {
                    res.json({
                        status: 'FAILED',
                        message: 'Password reset link has expired!',
                    });
                })
                .catch(error => {
                    console.log(error);
                    res.json({
                        status: 'FAILED',
                        message: 'Clearing expired password reset record failed!',
                    });
                });
            } else {
                //valid reset record exists, validate the reset string
                //first compare the hashed reset string
                bcrypt
                .compare(resetString, hashedResetString)
                .then((result) => {
                    if (result) {
                        //strings match
                        //hash password again
                        const saltRounds = 10;
                        bcrypt
                        .hash(newPassword, saltRounds)
                        .then(hashedNewPassword => {
                            //update user password
                            User
                            .updateOne({_id: userId}, {password: hashedNewPassword})
                            .then(() => {
                                //update complete. Now delete reset record
                                PasswordReset
                                .deleteOne({userId})
                                .then(() => {
                                    //both user record and reset record updated
                                    res.json({
                                        status: 'SUCCESS',
                                        message: 'Password has been reset successfully',
                                    });
                                })
                                .catch(error => {
                                    console.log(error);
                                    res.json({
                                        status: 'FAILED',
                                        message: 'An error occurred while finalizing password reset',
                                    });
                                });
                            })
                            .catch(error => {
                                console.log(error);
                                res.json({
                                    status: 'FAILED',
                                    message: 'Updating user password failed',
                                });
                            });
                        })
                        .catch(error => {
                            console.log(error);
                            res.json({
                                status: 'FAILED',
                                message: 'An error occurred while hashing new password!',
                            });
                        });
                    } else {
                        //existing record but incorrect reset string passed
                        res.json({
                            status: 'FAILED',
                            message: 'Invalid password reset details!',
                        });
                    }
                })
                .catch(error => {
                    console.log(error);
                    res.json({
                        status: 'FAILED',
                        message: 'Comparing password reset strings failed!',
                    });
                });
            }
        } else {
            //password reset record doesn't exist
            res.json({
                status: 'FAILED',
                message: 'Password reset request not found.',
            });
        }
    })
    .catch(error => {
        console.log(error);
        res.json({
            status: 'FAILED',
            message: 'Checking for existing password reset record failed!',
        });
    });
});

module.exports = router;