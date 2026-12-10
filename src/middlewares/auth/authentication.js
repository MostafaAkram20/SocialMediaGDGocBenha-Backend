import UserModel from "../../DB/models/User.model.js"
import { verifyToken } from "../../utils/security/token.js"

export const authentication = async (req, res, next) => {
    const token = req.headers?.authorization
    if (!token) {
        throw new Error("authorization token is required", { cause: { status: 401 } })
    }
    const payload = verifyToken(token)

    const existUser = await UserModel.findById(payload._id, { name: 1, role: 1 })
    if (!existUser) {
        throw new Error("the user of this token no longer exists", { cause: { status: 401 } })
    }
    req.user = existUser
    next()
}
