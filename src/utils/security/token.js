import jwt from "jsonwebtoken"
import { TOKEN_SECRET_KEY } from "../../../config/config.service.js"

export const generateToken = (_id, role) => {
    if (!_id || !role) {
        throw new Error("token payload (_id and role) is required", { cause: { status: 400 } })
    }
    return jwt.sign({ _id: String(_id), role }, TOKEN_SECRET_KEY, { expiresIn: '1h' })
}

export const verifyToken = (token) => {
    if (!token) {
        throw new Error("token is required", { cause: { status: 401 } })
    }
    try {
        return jwt.verify(token, TOKEN_SECRET_KEY)
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            throw new Error("token expired, please login again", { cause: { status: 401 } })
        }
        throw new Error("invalid token", { cause: { status: 401 } })
    }
}
