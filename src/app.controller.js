import DBConnection from "./DB/DBConnection.js"
import authRouter from './modules/auth/auth.controller.js'
import userRouter from './modules/user/user.controller.js'
import postRouter from './modules/post/post.controller.js'
import { redisConnection } from "./DB/redisConnection.js"


export default async function bootstrap(app, express) {
    app.use(express.json())
    await DBConnection()
    await redisConnection()

    app.use("/auth", authRouter)
    app.use("/user", userRouter)
    app.use("/post", postRouter)

    app.get('/', async (req, res) => {
        return res.status(200).json({ message: `Social Media App v1` })
    })
    app.use('{/*any}', (req, res) => {
        return res.status(404).json({ message: `route ${req.method} ${req.originalUrl} not found` })
    })

    app.use((error, req, res, next) => {
        let status = error.cause?.status || error.status || 500
        let message = error.message || "internal server error"
        let errorDetails = error.cause?.extra || undefined
        return res.status(status).json({ message, errorDetails })
    })
}
