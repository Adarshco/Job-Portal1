
import nodeMailer from "nodemailer";

export const sendEmail = async ({ email, subject, message }) => {
  const transporter = nodeMailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: true,
    auth: {
      user: process.env.SMTP_MAIL,
      pass: process.env.SMTP_PASSWORD.replace(/\s/g, ""),
    },
  });

  const info = await transporter.sendMail({
    from: {
      name: "NicheNest Job Alerts",
      address: process.env.SMTP_MAIL,
    },
    to: email,
    subject,
    text: message,
    headers: {
      "X-Priority": "3",
    },
  });

  console.log("Email sent:", info.messageId);

  return info;
};
