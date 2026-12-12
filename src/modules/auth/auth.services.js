import UserModel from "../../DB/models/User.model.js"
import { accessRole_enum, gender_enum } from "../../utils/enums/user.enum.js"
import { generateToken } from "../../utils/security/token.js"
import { HASH_SALT } from "../../../config/config.service.js"
import bcrypt from "bcrypt"
import crypto from "node:crypto"
import { generateOTP } from "../../utils/OTP/generateOTP.js"
import { HTMLFormat, sendEmail } from "../../utils/email/sendEmail.js"
import { redisClient } from "../../DB/redisConnection.js"


const hashOTP = (email, OTP) => crypto.createHash("sha256").update(`${email}:${OTP}`).digest("hex")
const safeEqual = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y) }
const DUMMY_HASH = bcrypt.hashSync("dummy-password", 10)

export const signup = async ({ name, email, password, phone, gender, DOB } = {}) => {
    if (!name || !email || !password || !phone || !gender || !DOB) {
        throw new Error("all fields are required: name, email, password, phone, gender, DOB", { cause: { status: 400 } })
    }
    if ([name, email, password, phone, gender, DOB].some((field) => typeof field !== "string")) {
        throw new Error("all fields must be strings", { cause: { status: 400 } })
    }
    if (name.trim().length < 2) {
        throw new Error("name must be at least 2 characters", { cause: { status: 400 } })
    }
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
        throw new Error("invalid email format", { cause: { status: 400 } })
    }
    if (password.length > 72) {
        throw new Error("password must be at most 72 characters", { cause: { status: 400 } })
    }
    if (password.length < 8) {
        throw new Error("password must be at least 8 characters", { cause: { status: 400 } })
    }
    if (!Object.values(gender_enum).includes(gender)) {
        throw new Error(`invalid gender, allowed values: ${Object.values(gender_enum).join(", ")}`, { cause: { status: 400 } })
    }

    const existUser = await UserModel.findOne({ email: normalizedEmail })
    if (existUser) {
        throw new Error("email already exists", { cause: { status: 409 } })
    }

    const hashedPass = await bcrypt.hash(password, HASH_SALT)
    let user
    try {
        user = await UserModel.create({
            name: name.trim(), email: normalizedEmail, password: hashedPass, phone, gender, DOB, role: accessRole_enum.user
        })
    } catch (err) {
        if (err?.code === 11000) {
            throw new Error("email already exists", { cause: { status: 409 } })
        }
        throw err
    }

    const OTP = generateOTP()

    const hashedOTP = hashOTP(user.email, OTP)

    await redisClient.set(`confirmedEmail:${user.email}`, hashedOTP, { EX: 120 })

    const html = HTMLFormat({
        header: "Confirm your Email",
        description: "OTP will be Expired in 2 minutes !!",
        button: OTP,
    })
    // send in background so the response isn't blocked by SMTP
    sendEmail({
        to: user.email,
        subject: "Email Confirmation",
        text: "Confirm Your Email",
        html,
    }).catch((err) => console.error("failed to send confirmation email:", err.message))

    return
}

export const login = async ({ email, password } = {}) => {
    if (!email || !password) {
        throw new Error("email and password are required", { cause: { status: 400 } })
    }
    if (typeof email !== "string" || typeof password !== "string") {
        throw new Error("email and password must be strings", { cause: { status: 400 } })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const existUser = await UserModel.findOne({ email: normalizedEmail }).select("password confirmEmail role")
    const passOk = await bcrypt.compare(password, existUser?.password ?? DUMMY_HASH)
    if (!existUser || !passOk) {
        throw new Error("invalid email or password", { cause: { status: 401 } })
    }

    if (!existUser.confirmEmail) {
        throw new Error("email address is not verified", {
            cause: { status: 401 }
        });
    }


    return generateToken(existUser._id, existUser.role)
}


export const resendOTP = async ({ email } = {}) => {

    if (!email || typeof email !== "string") {
        throw new Error("Email is required", {
            cause: { status: 400 }
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existUser = await UserModel.findOne({
        email: normalizedEmail
    });

    if (!existUser) {
        throw new Error("Invalid Email Address", {
            cause: { status: 404 }
        });
    }

    if (existUser.confirmEmail) {
        throw new Error("Email is already verified", {
            cause: { status: 400 }
        });
    }

    // cooldown: max one resend per 60 seconds
    const cooldownSet = await redisClient.set(`resendCooldown:${normalizedEmail}`, "1", { EX: 60, NX: true });
    if (!cooldownSet) {
        throw new Error("Please wait before requesting another OTP", {
            cause: { status: 429 }
        });
    }

    const OTP = generateOTP();

    const hashedOTP = hashOTP(normalizedEmail, OTP);

    await redisClient.set(
        `confirmedEmail:${normalizedEmail}`,
        hashedOTP,
        { EX: 120 }
    );

    const html = HTMLFormat({
        header: "Confirm your Email",
        description: "OTP will expire in 2 minutes!",
        button: OTP,
    });

    await sendEmail({
        to: existUser.email,
        subject: "Email Confirmation",
        text: "Confirm Your Email",
        html,
    });

    // Reset attempts for the new OTP
    await redisClient.del(`otpAttempts:${normalizedEmail}`);

    return true;
};

export const confirmEmail = async ({ email, OTP } = {}) => {


    if (!email || !OTP) {
        throw new Error("all fields are required..", { cause: { status: 400 } })
    }
    if (typeof email !== "string" || typeof OTP !== "string") {
        throw new Error("email and OTP must be strings", {
            cause: { status: 400 }
        });
    }
    const normalizedEmail = email.trim().toLowerCase()
    const existUser = await UserModel.findOne({ email: normalizedEmail }).select("confirmEmail").lean()
    if (!existUser) {
        throw new Error("email does not exist, please signup first", { cause: { status: 404 } })
    }
    if (existUser.confirmEmail) {
        throw new Error("Email is already verified", {
            cause: { status: 400 }
        });
    }

    const attemptsKey = `otpAttempts:${normalizedEmail}`;

    const attempts = await redisClient.incr(attemptsKey);
    if (attempts === 1) await redisClient.expire(attemptsKey, 300);

    if (attempts > 5) {
        throw new Error("Too many attempts. Try again later.", {
            cause: { status: 429 }
        });
    }

    const storedOTP = await redisClient.get(`confirmedEmail:${normalizedEmail}`)
    if (!storedOTP) {
        throw new Error("OTP expired or not found", { cause: { status: 404 } });
    }

    const isValid = safeEqual(hashOTP(normalizedEmail, OTP), storedOTP);

    if (!isValid) {
        throw new Error("Invalid OTP", {
            cause: { status: 401 }
        });
    }

    const confirmedUser = await UserModel.findOneAndUpdate({ email: normalizedEmail }, { confirmEmail: new Date() }, { runValidators: true, returnDocument: "after" }).select("-_id name email gender confirmEmail")
    await Promise.all([redisClient.del(`confirmedEmail:${normalizedEmail}`), redisClient.del(attemptsKey)]);


    return confirmedUser
}   