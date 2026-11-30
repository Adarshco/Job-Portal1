
import mongoose from "mongoose";

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    jobType: {
        type: String,
        required: true
    },
    location: {
        type: String,
        required: true
    },
    companyName: {
        type: String,
        required: true
    },
    introduction: {
        type: String,
        required: true
    },
    responsibilities: {
        type: String,
        required: true
    },
    qualifications: {
        type: String,
        required: true
    },
    offers: {
        type: String,
        default: ""
    },
    salary: {
        type: Number,
        required: true
    },
    hiringMultipleCandidates: {
        type: String,
        enum: ["Yes", "No"],
        default: "No"
    },
    personalWebsite: {
        title: {
            type: String,
            default: ""
        },
        url: {
            type: String,
            default: ""
        }
    },
    jobNiche: {
        type: String,
        required: true
    },
    postedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    newsLettersSent: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

export const Job =
    mongoose.models.Job || mongoose.model("Job", jobSchema);
