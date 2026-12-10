import { Router } from "express";
import { login, signup } from "./auth.services.js";
const router = Router()

router.post('/signup', async (req, res, next) => {
    await signup(req.body)
    return res.status(201).json({ message: "user created successfully" })
})

router.post('/login', async (req, res, next) => {
    const accessToken = await login(req.body)
    return res.status(200).json({ message: "logged in successfully", accessToken })
})

export default router
