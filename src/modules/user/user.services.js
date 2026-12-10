import UserModel from "../../DB/models/User.model.js"
import { gender_enum, updateFields_enum } from "../../utils/enums/user.enum.js"
import { HASH_SALT } from "../../../config/config.service.js"
import bcrypt from "bcrypt"

export const getProfile = async (user) => {
    if (!user?._id) {
        throw new Error("unauthorized, invalid user id", { cause: { status: 401 } })
    }
    const existUser = await UserModel.findById(user._id, {
        password: 0, role: 0, confirmEmail: 0
    })
    if (!existUser) {
        throw new Error("user not found", { cause: { status: 404 } })
    }
    return existUser
}


export const updateProfile = async (user, updateField, newData) => {
    if (!user?._id) {
        throw new Error("unauthorized, invalid user id", { cause: { status: 401 } })
    }
    const allowedFields = Object.values(updateFields_enum)
    if (!allowedFields.includes(updateField)) {
        throw new Error(`invalid update field, allowed fields: ${allowedFields.join(", ")}`, { cause: { status: 400 } })
    }
    if (typeof newData !== 'string' || !newData.trim()) {
        throw new Error("newData is required and must be a non-empty string", { cause: { status: 400 } })
    }
    const value = newData.trim()

    if (updateField === updateFields_enum.name && value.length < 2) {
        throw new Error("name must be at least 2 characters", { cause: { status: 400 } })
    }
    if (updateField === updateFields_enum.gender && !Object.values(gender_enum).includes(value)) {
        throw new Error(`invalid gender, allowed values: ${Object.values(gender_enum).join(", ")}`, { cause: { status: 400 } })
    }

    const existUser = await UserModel.findByIdAndUpdate(user._id, {
        [updateField]: value
    }, { projection: { [updateField]: 1 }, new: true, runValidators: true })
    if (!existUser) {
        throw new Error("user not found", { cause: { status: 404 } })
    }
    return existUser
}


export const updatePassword = async (user, { oldPassword, newPassword, confirmPassword } = {}) => {
    if (!user?._id) {
        throw new Error("unauthorized, invalid user id", { cause: { status: 401 } })
    }
    if (!oldPassword || !newPassword || !confirmPassword) {
        throw new Error("oldPassword, newPassword and confirmPassword are required", { cause: { status: 400 } })
    }
    if (newPassword !== confirmPassword) {
        throw new Error("newPassword and confirmPassword do not match", { cause: { status: 400 } })
    }
    if (newPassword.length < 8) {
        throw new Error("new password must be at least 8 characters", { cause: { status: 400 } })
    }
    if (newPassword === oldPassword) {
        throw new Error("new password must be different from the old password", { cause: { status: 400 } })
    }

    const existUser = await UserModel.findById(user._id, { password: 1 })
    if (!existUser) {
        throw new Error("user not found", { cause: { status: 404 } })
    }
    if (!(await bcrypt.compare(oldPassword, existUser.password))) {
        throw new Error("old password is incorrect", { cause: { status: 400 } })
    }
    const hashedPass = await bcrypt.hash(newPassword, HASH_SALT)
    await UserModel.updateOne({ _id: existUser._id }, { password: hashedPass }, { runValidators: true })
}
