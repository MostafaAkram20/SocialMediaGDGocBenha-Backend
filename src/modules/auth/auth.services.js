import UserModel from "../../DB/models/User.model.js"
import { accessRole_enum, gender_enum } from "../../utils/enums/user.enum.js"
import { generateToken } from "../../utils/security/token.js"
import { HASH_SALT } from "../../../config/config.service.js"
import bcrypt from "bcrypt"
import { generateOTP } from "../../utils/OTP/generateOTP.js"
import { HTMLFormat, sendEmail } from "../../utils/email/sendEmail.js"
import { redisClient } from "../../DB/redisConnection.js"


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
    const user = await UserModel.create({
        name, email: normalizedEmail, password: hashedPass, phone, gender, DOB, role: accessRole_enum.user
    })

    const OTP = generateOTP()

    const hashedOTP = await bcrypt.hash(OTP, HASH_SALT)

    await redisClient.set(`confirmedEmail:${user.email}`, hashedOTP, { EX: 600 })

    const html = HTMLFormat({
        header: "Confirme your Email",
        description: "OTP will be Expired in 2 minutes !!",
        button: OTP,
    })
    await sendEmail({
        to: user.email,
        subject: "Email Confirmation",
        text: "Confirme Your Email",
        html,
    })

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

    const existUser = await UserModel.findOne({ email: normalizedEmail })
    if (!existUser || !(await bcrypt.compare(password, existUser.password))) {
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

    const OTP = generateOTP();

    const hashedOTP = await bcrypt.hash(OTP, HASH_SALT);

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
    const existUser = await UserModel.findOne({ email: normalizedEmail })
    if (!existUser) {
        throw new Error("email is not existed, please signup first", { cause: { status: 404 } })
    }
    if (existUser.confirmEmail) {
        throw new Error("Email is already verified", {
            cause: { status: 400 }
        });
    }

    const attemptsKey = `otpAttempts:${normalizedEmail}`;

    const attempts = await redisClient.get(attemptsKey);

    if (Number(attempts) >= 5) {
        throw new Error("Too many attempts. Try again later.", {
            cause: { status: 429 }
        });
    }

    const storedOTP = await redisClient.get(`confirmedEmail:${normalizedEmail}`)
    if (!storedOTP) {
        throw new Error("OTP expired or not found", { cause: { status: 404 } });
    }

    const isValid = await bcrypt.compare(OTP, storedOTP);

    if (!isValid) {
        const attempts = await redisClient.incr(attemptsKey);

        if (attempts === 1) {
            await redisClient.expire(attemptsKey, 300);
        }
        throw new Error("Invalid OTP", {
            cause: { status: 401 }
        });
    }

    const confirmedUser = await UserModel.findOneAndUpdate({ email: normalizedEmail }, { confirmEmail: new Date() }, { runValidators: true, returnDocument: "after" }).select("-_id name email gender confirmEmail")
    await redisClient.del(`confirmedEmail:${normalizedEmail}`);
    await redisClient.del(attemptsKey);


    return confirmedUser
}   