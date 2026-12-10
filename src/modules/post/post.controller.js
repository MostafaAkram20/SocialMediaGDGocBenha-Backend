import { Router } from "express";
import { authentication } from "../../middlewares/auth/authentication.js";
import { createPost, deletePost, updatePost } from "./post.services.js";
const router = Router()

router.post('/create', authentication, async (req, res, next) => { 
    const post = await createPost(req.user, req.body)
    return res.status(201).json({ message: "post created successfully", post })
})

router.patch('/update/:postId', authentication, async (req, res, next) => {
    const post = await updatePost(req.user, req.params.postId, req.body)
    return res.status(200).json({ message: "post updated successfully", post })
})

router.delete('/delete/:postId', authentication, async (req, res, next) => {
    await deletePost(req.user, req.params.postId)
    return res.status(200).json({ message: "post deleted successfully" })
})

export default router
