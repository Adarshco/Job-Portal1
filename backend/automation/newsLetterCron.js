
import cron from "node-cron";
import { Job } from "../models/jobSchema.js";
import { User } from "../models/userSchema.js";
import { sendEmail } from "../utils/sendEmail.js";

export const newsLetterCron = () => {
  cron.schedule("*/1 * * * *", async () => {
    console.log("Running Cron Automation");

    try {
      const jobs = await Job.find({ newsLettersSent: false });

      console.log("Pending Jobs:", jobs.length);

      for (const job of jobs) {
        try {
          const filteredUsers = await User.find({
            $or: [
              { "niches.firstNiche": job.jobNiche },
              { "niches.secondNiche": job.jobNiche },
              { "niches.thirdNiche": job.jobNiche },
            ],
          });

          console.log("Matched Users:", filteredUsers.length);

          for (const user of filteredUsers) {
            const subject = `Hot Job Alert: ${job.title} in ${job.jobNiche} Available Now`;

            const message = `Hi ${user.name},

Great news! A new job that fits your niche has just been posted.

Job Details:
Position: ${job.title}
Company: ${job.companyName}
Location: ${job.location}
Salary: ${job.salary}

Best Regards,
NicheNest Team`;

            console.log("Sending email to:", user.email);

            await sendEmail({
              email: user.email,
              subject,
              message,
            });

            console.log("Email sent successfully:", user.email);
          }

          job.newsLettersSent = true;
          await job.save();

          console.log("Newsletter completed:", job.title);

        } catch (error) {
          console.error("Job Newsletter Error:", error);
        }
      }
    } catch (error) {
      console.error("Cron Error:", error);
    }
  });
};
