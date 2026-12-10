import express from "express"
import bootstrap from "./src/app.controller.js"
import { PORT } from "./config/config.service.js"
import { generateOTP } from "./src/utils/OTP/generateOTP.js"
const app = express()

await bootstrap(app, express)




app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
})
