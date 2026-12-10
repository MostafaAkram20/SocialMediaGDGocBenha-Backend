import PostModel from "../../DB/models/Post.model.js"
import { accessRole_enum } from "../../utils/enums/user.enum.js"
import mongoose from "mongoose"

export const createPost = async (user, { caption, images } = {}) => {
    if (!user?._id) {
        throw new Error("unauthorized, invalid user id", { cause: { status: 401 } })
    }
    if (caption !== undefined && typeof caption !== "string") {
        throw new Error("caption must be a string", { cause: { status: 400 } })
    }
    if (images !== undefined ) {
        throw new Error("images must be an array of strings", { cause: { status: 400 } })
    }

    return await PostModel.create({ createdBy: user._id, caption, images })
}


export const updatePost = async (user, postId, { caption, images } = {}) => {
    if (!user?._id) {
        throw new Error("unauthorized, invalid user id", { cause: { status: 401 } })
    }
    if (caption === undefined && images === undefined) {
        throw new Error("send at least one field to update: caption or images", { cause: { status: 400 } })
    }
    if (caption !== undefined && typeof caption !== "string") {
        throw new Error("caption must be a string", { cause: { status: 400 } })
    }
    if (!postId) {
        throw new Error("invalid post id", { cause: { status: 400 } })
    }

    const updateData = {}
    if (caption !== undefined) updateData.caption = caption
    if (images !== undefined) updateData.images = images

    const post = await PostModel.findOneAndUpdate(
        { _id: postId, createdBy: user._id },
        { $set: updateData },
        { new: true, runValidators: true }
    )
    if (!post) {
        throw new Error("post not found", { cause: { status: 404 } })
    }

    return post
}


export const deletePost = async (user, postId) => {
    if (!user?._id) {
        throw new Error("unauthorized, invalid user id", { cause: { status: 401 } })
    }
    if (!mongoose.Types.ObjectId.isValid(postId)) {
        throw new Error("invalid post id", { cause: { status: 400 } })
    }
    const post = await PostModel.findOne({ _id: postId, createdBy: user._id })
    if (!post) {
        throw new Error("post not found", { cause: { status: 404 } })
    }
    await post.deleteOne()
}
