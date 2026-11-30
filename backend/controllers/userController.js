
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/error.js";
import { User } from "../models/userSchema.js";
import cloudinary from "../config/cloudinary.js";
import { sendToken } from "../utils/jwtToken.js";

// ================= REGISTER =================
export const register = catchAsyncErrors(async (req, res, next) => {
  const {
    name,
    email,
    phone,
    address,
    password,
    role,
    firstNiche,
    secondNiche,
    thirdNiche,
    coverLetter,
  } = req.body;

  // Required fields
  if (!name || !email || !address || !password || !role) {
    return next(new ErrorHandler("All fields are required.", 400));
  }

  // Validate role
  if (!["Job Seeker", "Employer"].includes(role)) {
    return next(new ErrorHandler("Invalid user role.", 400));
  }

  // Job Seeker niche validation
  if (
    role === "Job Seeker" &&
    (!firstNiche || !secondNiche || !thirdNiche)
  ) {
    return next(
      new ErrorHandler("Please provide your preferred job niches.", 400)
    );
  }

  // Check existing user
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    return next(new ErrorHandler("Email is already registered.", 400));
  }

  // User data
  const userData = {
    name,
    email,
    phone: phone || undefined,
    address,
    password,
    role,
    niches: {
      firstNiche,
      secondNiche,
      thirdNiche,
    },
    coverLetter,
  };

  // Resume upload for Job Seeker
  if (role === "Job Seeker") {
    if (!req.files || !req.files.resume) {
      return next(new ErrorHandler("Please upload your resume.", 400));
    }

    const resume = req.files.resume;

    try {
      const cloudinaryResponse = await cloudinary.uploader.upload(
        resume.tempFilePath,
        {
          folder: "Job_Seekers_Resume",
          resource_type: "auto",
        }
      );

      if (!cloudinaryResponse || !cloudinaryResponse.secure_url) {
        return next(
          new ErrorHandler("Resume upload failed on Cloudinary.", 500)
        );
      }

      userData.resume = {
        public_id: cloudinaryResponse.public_id,
        url: cloudinaryResponse.secure_url,
      };
    } catch (error) {
      console.error("CLOUDINARY RESUME ERROR:", error);
      return next(
        new ErrorHandler(
          error.message || "Failed to upload resume.",
          500
        )
      );
    }
  }

  const user = await User.create(userData);

  sendToken(user, 201, res, "User Registered Successfully.");
});


// ================= LOGIN =================
export const login = catchAsyncErrors(async (req, res, next) => {
  const { role, email, password } = req.body;

  if (!role || !email || !password) {
    return next(
      new ErrorHandler("Email, password and role are required.", 400)
    );
  }

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    return next(new ErrorHandler("Invalid email or password.", 400));
  }

  const isPasswordMatched = await user.comparePassword(password);

  if (!isPasswordMatched) {
    return next(new ErrorHandler("Invalid email or password.", 400));
  }

  if (user.role !== role) {
    return next(new ErrorHandler("Invalid user role.", 400));
  }

  sendToken(user, 200, res, "User logged in successfully.");
});


// ================= LOGOUT =================
export const logout = catchAsyncErrors(async (req, res, next) => {
  res
    .status(200)
    .cookie("token", "", {
      httpOnly: true,
      expires: new Date(0),
    })
    .json({
      success: true,
      message: "User logged out successfully.",
    });
});


// ================= GET LOGGED IN USER =================
export const getUser = catchAsyncErrors(async (req, res, next) => {
  const user = req.user;

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  res.status(200).json({
    success: true,
    user,
  });
});


// ================= UPDATE PROFILE =================
export const updateProfile = catchAsyncErrors(async (req, res, next) => {
  const {
    name,
    email,
    phone,
    address,
    coverLetter,
    firstNiche,
    secondNiche,
    thirdNiche,
  } = req.body;

  const user = await User.findById(req.user._id);

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  if (name) user.name = name;
  if (email) user.email = email;
  if (phone !== undefined) user.phone = phone || undefined;
  if (address) user.address = address;
  if (coverLetter !== undefined) user.coverLetter = coverLetter;

  if (user.role === "Job Seeker") {
    user.niches = {
      firstNiche: firstNiche || user.niches?.firstNiche,
      secondNiche: secondNiche || user.niches?.secondNiche,
      thirdNiche: thirdNiche || user.niches?.thirdNiche,
    };
  }

  // Update resume
  if (req.files && req.files.resume) {
    const resume = req.files.resume;

    try {
      // Delete old resume from Cloudinary
      if (user.resume?.public_id) {
        await cloudinary.uploader.destroy(user.resume.public_id, {
          resource_type: "raw",
        });
      }

      const cloudinaryResponse = await cloudinary.uploader.upload(
        resume.tempFilePath,
        {
          folder: "Job_Seekers_Resume",
          resource_type: "auto",
        }
      );

      if (!cloudinaryResponse || !cloudinaryResponse.secure_url) {
        return next(
          new ErrorHandler("Resume upload failed on Cloudinary.", 500)
        );
      }

      user.resume = {
        public_id: cloudinaryResponse.public_id,
        url: cloudinaryResponse.secure_url,
      };
    } catch (error) {
      console.error("CLOUDINARY UPDATE ERROR:", error);
      return next(
        new ErrorHandler(error.message || "Failed to update resume.", 500)
      );
    }
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user,
  });
});


// ================= UPDATE PASSWORD =================
export const updatePassword = catchAsyncErrors(async (req, res, next) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return next(
      new ErrorHandler("Please provide old and new password.", 400)
    );
  }

  if (newPassword.length < 8) {
    return next(
      new ErrorHandler("New password must contain at least 8 characters.", 400)
    );
  }

  const user = await User.findById(req.user._id).select("+password");

  if (!user) {
    return next(new ErrorHandler("User not found.", 404));
  }

  const isPasswordMatched = await user.comparePassword(oldPassword);

  if (!isPasswordMatched) {
    return next(new ErrorHandler("Old password is incorrect.", 400));
  }

  user.password = newPassword;

  await user.save();

  res.status(200).json({
    success: true,
    message: "Password updated successfully.",
  });
});
