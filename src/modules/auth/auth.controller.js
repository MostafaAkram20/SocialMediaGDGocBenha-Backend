import { Router } from "express";
import { login, signup, resendOTP, confirmEmail } from "./auth.services.js";
const router = Router()

router.post('/signup', async (req, res, next) => {
    await signup(req.body)
    return res.status(201).json({ message: "User created successfully. Please verify your email address using the OTP sent to your email." })
})

router.post('/login', async (req, res, next) => {
    const accessToken = await login(req.body)
    return res.status(200).json({ message: "logged in successfully", accessToken })
})


router.post('/resend-otp', async (req, res, next) => {
    try {
        await resendOTP(req.body)
        return res.status(200).json({ message: "Please verify your email address using the OTP sent to your email." })
    } catch (error) {
        console.log({ error: error.message, stack: error.stack });
        throw error
    }

})

router.patch('/confirm-email', async (req, res) => {
    try {
        const user = await confirmEmail(req.body)
        return res.status(200).json({ message: "Email Confirmed Succcessfully!"  , user})
    } catch (error) {
        console.log({ error: error.message, stack: error.stack });
        throw error
    }
})

export default router
