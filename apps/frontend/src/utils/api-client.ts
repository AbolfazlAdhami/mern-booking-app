import type { AccessLogType, AuditLogType, BookingType } from "@/types";
import type { RegisterFormData, SignInFormData, UserType, HotelType, HotelSearchResponse, PaymentIntentResponse, SearchParams } from "@/types/index";
import { axiosInstance } from "./axiosInstance";

export const fetchCurrentUser = async (): Promise<UserType> => {
  const { data } = await axiosInstance.get("/api/users/me");
  return data;
};

export const register = async (formData: RegisterFormData) => {
  const { data } = await axiosInstance.post("/api/users/register", formData);
  return data;
};

export const signIn = async (formData: SignInFormData) => {
  const { data } = await axiosInstance.post("/api/auth/login", formData);
  return data;
};

export const validateToken = async () => {
  const { data } = await axiosInstance.get("/api/auth/validate-token");
  return data;
};

export const signOut = async () => {
  await axiosInstance.post("/api/auth/logout");
};

export const addMyHotel = async (hotelFormData: FormData) => {
  const { data } = await axiosInstance.post("/api/my-hotels", hotelFormData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const fetchMyHotels = async (): Promise<HotelType[]> => {
  const { data } = await axiosInstance.get("/api/my-hotels");
  return data;
};

export const fetchMyHotelById = async (hotelId: string): Promise<HotelType> => {
  const { data } = await axiosInstance.get(`/api/my-hotels/${hotelId}`);
  return data;
};

export const updateMyHotelById = async (hotelFormData: FormData) => {
  const hotelId = hotelFormData.get("hotelId");
  const { data } = await axiosInstance.put(`/api/my-hotels/${hotelId}`, hotelFormData, { headers: { "Content-Type": "multipart/form-data" } });
  return data;
};

export const searchHotels = async (searchParams: SearchParams): Promise<HotelSearchResponse> => {
  const { data } = await axiosInstance.get("/api/hotels/search", {
    params: {
      destination: searchParams.destination || "",
      checkIn: searchParams.checkIn || "",
      checkOut: searchParams.checkOut || "",
      adultCount: searchParams.adultCount || "",
      childCount: searchParams.childCount || "",
      page: searchParams.page || "",
      maxPrice: searchParams.maxPrice || "",
      sortOption: searchParams.sortOption || "",
      facilities: searchParams.facilities,
      types: searchParams.types,
      stars: searchParams.stars,
    },
  });
  return data;
};

export const fetchHotels = async (): Promise<{ data: HotelType[]; metadata: unknown }> => {
  const { data } = await axiosInstance.get("/api/hotels");
  return data;
};

// Admin
export const fetchAdminUsers = async (): Promise<Omit<UserType, "password">[]> => (await axiosInstance.get("/api/admin/users")).data;
export const updateAdminUserRole = async (userId: string, role: string) =>
  (await axiosInstance.patch(`/api/admin/users/${userId}/role`, { role })).data;
export const deleteAdminUser = async (userId: string) => (await axiosInstance.delete(`/api/admin/users/${userId}`)).data;
export const fetchAdminHotels = async (status?: string): Promise<HotelType[]> =>
  (await axiosInstance.get("/api/admin/hotels", { params: status ? { status } : {} })).data;
export const approveAdminHotel = async (id: string) => (await axiosInstance.patch(`/api/admin/hotels/${id}/approve`)).data;
export const rejectAdminHotel = async (id: string, reason?: string) =>
  (await axiosInstance.patch(`/api/admin/hotels/${id}/reject`, { reason })).data;
export const fetchAdminBookings = async (status?: string): Promise<{ hotelId: string; hotelName: string; booking: BookingType }[]> =>
  (await axiosInstance.get("/api/admin/bookings", { params: status ? { status } : {} })).data;
export const approveAdminBooking = async (hotelId: string, bookingId: string) =>
  (await axiosInstance.patch(`/api/admin/bookings/${hotelId}/${bookingId}/approve`)).data;
export const rejectAdminBooking = async (hotelId: string, bookingId: string, reason?: string) =>
  (await axiosInstance.patch(`/api/admin/bookings/${hotelId}/${bookingId}/reject`, { reason })).data;
export const fetchAuditLogs = async (): Promise<AuditLogType[]> => (await axiosInstance.get("/api/admin/audit-logs")).data;
export const fetchAccessLogs = async (): Promise<AccessLogType[]> => (await axiosInstance.get("/api/admin/access-logs")).data;

// Avatar
export const uploadAvatar = async (file: File) => {
  const formData = new FormData();
  formData.append("avatar", file);
  const { data } = await axiosInstance.post("/api/users/me/avatar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const removeAvatar = async () => (await axiosInstance.delete("/api/users/me/avatar")).data;

export const fetchHotelById = async (hotelId: string): Promise<HotelType> => {
  const { data } = await axiosInstance.get(`/api/hotels/${hotelId}`);
  return data;
};

export const createPaymentIntent = async (hotelId: string, numberOfNights: string): Promise<PaymentIntentResponse> => {
  const { data } = await axiosInstance.post(`/api/hotels/${hotelId}/bookings/payment-intent`, { numberOfNights });
  return data;
};

// TODO: complete booking form and api
// export const createRoomBooking = async (formData: BookingFormData) => {
//   await axiosInstance.post(`/api/hotels/${formData.hotelId}/bookings`, formData);
// };

export const fetchMyBookings = async (): Promise<HotelType[]> => {
  const { data } = await axiosInstance.get("/api/my-bookings");
  return data;
};

export const deleteMyBooking = async (hotelId: string, bookingId: string) => {
  const { data } = await axiosInstance.delete(`/api/my-bookings/${hotelId}/${bookingId}`);
  return data;
};
