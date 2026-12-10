import nodemailer from "nodemailer";

export const sendEmail = async ({ to = "", subject = "", text = "", html = "", attachments = [] } = {}) => {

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


export const HTMLFormat = ({ header, description, link = "", button = "OTP Number" } = {}) => {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background: linear-gradient(90deg,rgba(15, 110, 148, 1) 0%, rgba(43, 181, 176, 1) 55%, rgba(109, 159, 179, 1) 69%, rgba(255, 229, 0, 1) 100%); padding:40px 20px;">
    <tr>
        <td align="center">

            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="850" style="background:#00000000;">
                
                <tr>
                    <td align="center" style="padding-bottom:20px;">
                        <h1 style="
                            margin:0;
                            padding:15px 20px;
                            background:#ff3b30;
                            color:#ffffff;
                            font-size:48px;
                            font-family:Arial,Helvetica,sans-serif;
                            border-radius:8px;
                        ">
                            ${header}
                        </h1>
                    </td>
                </tr>

                <tr>
                    <td align="center" style="
                        padding:20px 10px;
                        font-size:28px;
                        font-family:Arial,Helvetica,sans-serif;
                        color:#333333;
                    ">
                        ${description}
                    </td>
                </tr>

                <tr>
                    <td align="center" style="padding-top:10px;">
                        <a href="${link}"
                        target="_blank"
                        style="
                                display:inline-block;
                                background:#6c757d;
                                color:#ffffff;
                                text-decoration:none;
                                font-size:24px;
                                font-family:Arial,Helvetica,sans-serif;
                                padding:14px 32px;
                                border-radius:20px;
                                font-weight:bold;
                        ">
                            ${button}
                        </a>
                    </td>
                </tr>

            </table>

        </td>
    </tr>
</table> `
}