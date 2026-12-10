import UserModel from "../../DB/models/User.model.js"
import { accessRole_enum, gender_enum } from "../../utils/enums/user.enum.js"
import { generateToken } from "../../utils/security/token.js"
import { HASH_SALT } from "../../../config/config.service.js"
import bcrypt from "bcrypt"
import { generateOTP } from "../../utils/OTP/generateOTP.js"
import { HTMLFormat, sendEmail } from "../../utils/email/sendEmail.js"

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
    const existUser = await UserModel.findOne({ email: email.trim().toLowerCase() })
    if (!existUser || !(await bcrypt.compare(password, existUser.password))) {
        throw new Error("invalid email or password", { cause: { status: 401 } })
    }
    return generateToken(existUser._id, existUser.role)
}


export const resendOTP = async ({ email } = {}) => {
    try {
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

        const OTP = generateOTP();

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
        return true;

    } catch (error) {
        throw error;
    }
};