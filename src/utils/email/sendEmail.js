import nodemailer from "nodemailer";

export const sendEmail = async ({ to = "" , subject = "", text = "", html = "", attachments = [] } = {}) => {

    const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 587,
        secure: false, // use STARTTLS (upgrade connection to TLS after connecting)
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
        tls: {
            rejectUnauthorized: true
        }
    });

    try {
        const info = await transporter.sendMail({
            from: `"Mostafa Akram" <${process.env.SMTP_USER}>`, // sender address
            to, // list of recipients
            subject,
            text, // body
            html, // HTML body
            attachments
        });

        console.log("Message sent: %s", info.messageId);

    } catch (err) {
        console.error("Error while sending mail:", err);
    }

}


