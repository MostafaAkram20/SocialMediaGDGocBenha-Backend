import { Router } from "express";
import { authentication } from "../../middlewares/auth/authentication.js";
import { getProfile, updatePassword, updateProfile } from "./user.services.js";
const router = Router()

router.get('/profile', authentication, async (req, res, next) => {
    const user = await getProfile(req.user)
    return res.status(200).json({ message: "profile fetched successfully", user })
})

router.patch('/update-profile/:updateField', authentication, async (req, res, next) => {
    const user = await updateProfile(req.user, req.params.updateField, req.body?.newData)
    return res.status(200).json({ message: "profile updated successfully", user })
})

router.patch('/update-password', authentication, async (req, res, next) => {
    await updatePassword(req.user, req.body)
    return res.status(200).json({ message: "password updated successfully" })
})

export default router
