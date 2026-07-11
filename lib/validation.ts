import * as Yup from "yup";

export const loginSchema = Yup.object({
  email: Yup.string()
    .email("Enter a valid email")
    .required("Email is required"),
  password: Yup.string().required("Password is required"),
});

export const registerSchema = Yup.object({
  email: Yup.string()
    .email("Enter a valid email")
    .required("Email is required"),
  password: Yup.string()
    .min(8, "At least 8 characters")
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords must match")
    .required("Please confirm your password"),
});

export const forgotPasswordSchema = Yup.object({
  email: Yup.string()
    .email("Enter a valid email")
    .required("Email is required"),
});

export const resetPasswordSchema = Yup.object({
  password: Yup.string()
    .min(8, "At least 8 characters")
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords must match")
    .required("Please confirm your password"),
});

// Used at onboarding (Phase 3) and Settings (Phase 7).
export const profileSchema = Yup.object({
  fullName: Yup.string().required("Full name is required"),
  contactNumber: Yup.string().required("Contact number is required"),
  address: Yup.string().required("Address is required"),
  postcode: Yup.string().required("Postcode is required"),
  bankBSB: Yup.string().required("Bank BSB is required"),
  accountNumber: Yup.string().required("Account number is required"),
  abn: Yup.string().required("ABN is required"),
  billTo: Yup.string().required("Bill to (company) is required"),
});
