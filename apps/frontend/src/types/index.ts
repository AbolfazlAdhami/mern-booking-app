export type * from "@mern-booking/shared";

export type RegisterFormData = {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
};

export type SignInFormData = {
  email: string;
  password: string;
};

export type ToastMessage = {
  message: string;
  type: "SUCCESS" | "ERROR";
};
