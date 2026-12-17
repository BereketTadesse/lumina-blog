import type { BackendUser } from "@/lib/storage";
import { api, type ApiPayload } from "./client";
import { endpoints } from "./endpoints";

export type MeResponse = { user?: BackendUser & Record<string, unknown> };

export type RegisterInput = {
  username: string;
  email: string;
  password: string;
};

export const authApi = {
  register: (input: RegisterInput) => api.post(endpoints.users.register, input),
  login: (email: string, password: string) => api.post(endpoints.users.login, { email, password }),
  logout: () => api.post(endpoints.users.logout),
  me: () => api.get<MeResponse>(endpoints.users.me),
  verifyEmail: (token: string) => api.get(endpoints.users.verify(token)),
  forgotPassword: (email: string) => api.post(endpoints.users.forgotPassword, { email }),
  resetPassword: (token: string, password: string) =>
    api.post(endpoints.users.resetPassword(token), { password }),
  /** Multipart: fullName, bio, profilePic, etc. */
  updateProfile: (formData: FormData) => api.put<ApiPayload>(endpoints.users.updateProfile, formData),
  /** 400 "Current password is incorrect" for a wrong password (not 401). */
  changePassword: (currentPassword: string, newPassword: string) =>
    api.put(endpoints.users.changePassword, { currentPassword, newPassword }),
  /** Step 1: emails a confirmation link to the new address. */
  changeEmail: (newEmail: string, password: string) =>
    api.post<ApiPayload & { pendingEmail?: string }>(endpoints.users.changeEmail, { newEmail, password }),
  /** Step 2, from the emailed link. Single use. */
  confirmEmail: (token: string) =>
    api.get<ApiPayload & { email?: string }>(endpoints.users.confirmEmail(token)),
  deleteAccount: (password: string) => api.delete(endpoints.users.deleteAccount, { password }),
};
