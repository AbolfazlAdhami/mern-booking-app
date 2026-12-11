import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import axios, { type AxiosRequestConfig } from "axios";
import type { AccessLogType, AuditLogType, AdminPage, BookingDetails, BookingType, FavoritesResponse, HotelAvailability, HotelSearchResponse, HotelStatus, HotelType, RoomType, PaymentIntentResponse, PublicHotel, RegisterFormData, SearchParams, SignInFormData, StayRange, UserType } from "@/types";
import { axiosInstance } from "@/utils/axiosInstance";

type ApiRequest = Pick<AxiosRequestConfig, "method" | "data" | "params"> & { url: string };
type ApiError = { status: number | "FETCH_ERROR"; message: string };
type PublicUser = Omit<UserType, "password">;
type MessageResponse = { message: string };
type Session = { userId: string };
type BookingRef = { hotelId: string; bookingId: string };
type HotelBookingRecord = { hotelId: string; hotelName: string; booking: BookingType };
type ModeratedBooking = { hotel: HotelType; booking: BookingType };
type NewBooking = Pick<BookingType, "firstName" | "lastName" | "email" | "adultCount" | "childCount" | "totalCount"> & StayRange & { hotelId: string; roomTypeId?: string; clientSecret: string; paymentOutcome: "success" | "declined" };

function getResponseMessage(data: unknown, fallback: string): string {
  if (typeof data !== "object" || data === null) return fallback;
  if ("message" in data && typeof data.message === "string") return data.message;

  const details = "errors" in data ? data.errors : "message" in data ? data.message : undefined;
  if (!Array.isArray(details)) return fallback;

  const messages = details.flatMap((detail: unknown) => (typeof detail === "object" && detail !== null && "msg" in detail && typeof detail.msg === "string" ? [detail.msg] : []));
  return messages.join(", ") || fallback;
}

const axiosBaseQuery: BaseQueryFn<ApiRequest, unknown, ApiError> = async (request, { signal }) => {
  try {
    const response = await axiosInstance({ ...request, signal });
    return { data: response.data };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      return {
        error: {
          status: error.response?.status ?? "FETCH_ERROR",
          message: getResponseMessage(error.response?.data, error.message),
        },
      };
    }
    return { error: { status: "FETCH_ERROR", message: "Unexpected API error" } };
  }
};

const sessionTags = ["Auth", "User", "Favorites", "HostBookings", "MyHotels", "MyBookings", "AdminUsers", "AdminHotels", "AdminBookings", "AuditLogs", "AccessLogs"] as const;

export const api = createApi({
  reducerPath: "api",
  baseQuery: axiosBaseQuery,
  tagTypes: [...sessionTags, "Hotel", "Availability"],
  endpoints: (builder) => ({
    validateToken: builder.query<Session, void>({
      query: () => ({ url: "/api/auth/validate-token" }),
      providesTags: ["Auth"],
    }),
    getCurrentUser: builder.query<PublicUser, void>({
      query: () => ({ url: "/api/users/me" }),
      providesTags: ["User"],
      keepUnusedDataFor: 0,
    }),
    login: builder.mutation<Session, SignInFormData>({
      query: (data) => ({ url: "/api/auth/login", method: "POST", data }),
      invalidatesTags: (_result, error) => (error ? [] : sessionTags),
    }),
    register: builder.mutation<MessageResponse & Session, Omit<RegisterFormData, "confirmPassword">>({
      query: (data) => ({ url: "/api/users/register", method: "POST", data }),
      invalidatesTags: (_result, error) => (error ? [] : sessionTags),
    }),
    logout: builder.mutation<void, void>({
      query: () => ({ url: "/api/auth/logout", method: "POST" }),
      invalidatesTags: (_result, error) => (error ? [] : sessionTags),
    }),
    updateProfile: builder.mutation<PublicUser, { firstName: string; lastName: string; email: string; currentPassword?: string }>({
      query: (data) => ({ url: "/api/users/me", method: "PATCH", data }),
      invalidatesTags: (_result, error) => error ? [] : ["User", "Auth", "AdminUsers"],
    }),
    changePassword: builder.mutation<MessageResponse, { currentPassword: string; newPassword: string; confirmPassword: string }>({
      query: (data) => ({ url: "/api/users/me/password", method: "POST", data }),
    }),
    forgotPassword: builder.mutation<MessageResponse, { email: string }>({
      query: (data) => ({ url: "/api/auth/forgot-password", method: "POST", data }),
    }),
    resetPassword: builder.mutation<MessageResponse, { token: string; newPassword: string; confirmPassword: string }>({
      query: (data) => ({ url: "/api/auth/reset-password", method: "POST", data }),
    }),
    uploadAvatar: builder.mutation<{ avatar: string; user: PublicUser }, File>({
      query: (file) => {
        const data = new FormData();
        data.append("avatar", file);
        return { url: "/api/users/me/avatar", method: "POST", data };
      },
      invalidatesTags: (_result, error) => (error ? [] : ["User"]),
    }),
    removeAvatar: builder.mutation<{ user: PublicUser }, void>({
      query: () => ({ url: "/api/users/me/avatar", method: "DELETE" }),
      invalidatesTags: (_result, error) => (error ? [] : ["User"]),
    }),
    getFavorites: builder.query<FavoritesResponse, void>({
      query: () => ({ url: "/api/users/me/favorites" }),
      providesTags: ["Favorites", "Hotel"],
    }),
    setFavorite: builder.mutation<{ hotelId: string; saved: boolean }, { hotelId: string; saved: boolean }>({
      query: ({ hotelId, saved }) => ({ url: `/api/users/me/favorites/${hotelId}`, method: saved ? "PUT" : "DELETE" }),
      async onQueryStarted({ hotelId, saved }, { dispatch, queryFulfilled }) {
        const patch = dispatch(api.util.updateQueryData("getFavorites", undefined, (draft) => {
          if (saved && !draft.savedHotelIds.includes(hotelId)) draft.savedHotelIds.unshift(hotelId);
          if (!saved) {
            draft.savedHotelIds = draft.savedHotelIds.filter((id) => id !== hotelId);
            draft.hotels = draft.hotels.filter((hotel) => hotel._id !== hotelId);
            draft.unavailableHotelIds = draft.unavailableHotelIds.filter((id) => id !== hotelId);
          }
        }));
        try { await queryFulfilled; } catch { patch.undo(); }
      },
      invalidatesTags: ["Favorites"],
    }),
    getHotels: builder.query<{ data: PublicHotel[]; metadata: { total: number } }, void>({
      query: () => ({ url: "/api/hotels" }),
      providesTags: ["Hotel"],
    }),
    searchHotels: builder.query<HotelSearchResponse, SearchParams>({
      query: (params) => ({ url: "/api/hotels/search", params }),
      providesTags: ["Hotel", "Availability"],
    }),
    getHotelById: builder.query<PublicHotel, string>({
      query: (id) => ({ url: `/api/hotels/${id}` }),
      providesTags: ["Hotel"],
    }),
    getHotelAvailability: builder.query<HotelAvailability, StayRange & { hotelId: string }>({
      query: ({ hotelId, ...params }) => ({ url: `/api/hotels/${hotelId}/availability`, params }),
      providesTags: ["Availability"],
    }),
    getMyHotels: builder.query<HotelType[], void>({
      query: () => ({ url: "/api/my-hotels" }),
      providesTags: ["MyHotels"],
    }),
    getMyHotelById: builder.query<HotelType, string>({
      query: (id) => ({ url: `/api/my-hotels/${id}` }),
      providesTags: ["MyHotels"],
    }),
    addMyHotel: builder.mutation<HotelType, FormData>({
      query: (data) => ({ url: "/api/my-hotels", method: "POST", data }),
      invalidatesTags: (_result, error) => (error ? [] : ["MyHotels", "AdminHotels"]),
    }),
    updateMyHotel: builder.mutation<HotelType, { hotelId: string; data: FormData }>({
      query: ({ hotelId, data }) => ({ url: `/api/my-hotels/${hotelId}`, method: "PUT", data }),
      invalidatesTags: (_result, error) => (error ? [] : ["MyHotels", "AdminHotels", "Hotel", "Availability"]),
    }),
    updateInventory: builder.mutation<HotelType, { hotelId: string; data: { version: number; isPaused: boolean; roomTypes: RoomType[]; blockedDates: { id: string; checkIn: string; checkOut: string; roomTypeId?: string; note?: string }[] } }>({
      query: ({ hotelId, data }) => ({ url: `/api/my-hotels/${hotelId}/inventory`, method: "PUT", data }),
      invalidatesTags: ["MyHotels", "AdminHotels", "Hotel", "Availability", "Favorites", "AuditLogs"],
    }),
    resubmitHotel: builder.mutation<HotelType, string>({
      query: (hotelId) => ({ url: `/api/my-hotels/${hotelId}/resubmit`, method: "PATCH" }),
      invalidatesTags: ["MyHotels", "AdminHotels", "Hotel", "Availability", "AuditLogs"],
    }),
    getHostBookings: builder.query<HotelBookingRecord[], void>({
      query: () => ({ url: "/api/my-hotels/bookings" }),
      providesTags: ["HostBookings"],
    }),
    reviewHostBooking: builder.mutation<ModeratedBooking, BookingRef & { action: "approve" | "reject"; reason?: string }>({
      query: ({ hotelId, bookingId, action, reason }) => ({
        url: `/api/my-hotels/${hotelId}/bookings/${bookingId}/${action}`,
        method: "PATCH", data: { reason },
      }),
      invalidatesTags: ["HostBookings", "MyHotels", "MyBookings", "AdminBookings", "AuditLogs", "Availability"],
    }),
    getMyBookings: builder.query<HotelType[], void>({
      query: () => ({ url: "/api/my-bookings" }),
      providesTags: ["MyBookings"],
    }),
    getMyBookingDetails: builder.query<BookingDetails, BookingRef>({
      query: ({ hotelId, bookingId }) => ({ url: `/api/my-bookings/${hotelId}/${bookingId}` }),
      providesTags: ["MyBookings"],
    }),
    createBooking: builder.mutation<BookingType, NewBooking>({
      query: ({ hotelId, ...data }) => ({ url: `/api/hotels/${hotelId}/bookings`, method: "POST", data }),
      invalidatesTags: (_result, error) => (error ? [] : ["MyBookings", "MyHotels", "HostBookings", "AdminBookings", "Availability"]),
    }),
    deleteMyBooking: builder.mutation<MessageResponse & { bookingId: string }, BookingRef>({
      query: ({ hotelId, bookingId }) => ({ url: `/api/my-bookings/${hotelId}/${bookingId}`, method: "DELETE" }),
      invalidatesTags: (_result, error) => (error ? [] : ["MyBookings", "MyHotels", "HostBookings", "AdminBookings", "Availability"]),
    }),
    createPaymentIntent: builder.mutation<PaymentIntentResponse, { hotelId: string; roomTypeId?: string; adultCount?: number; childCount?: number } & StayRange>({
      query: ({ hotelId, ...dates }) => ({
        url: `/api/hotels/${hotelId}/bookings/payment-intent`,
        method: "POST",
        data: dates,
      }),
    }),
    getAdminUsers: builder.query<AdminPage<PublicUser>, { q?: string; role?: string; page: number }>({
      query: (params) => ({ url: "/api/admin/users", params }),
      providesTags: ["AdminUsers"],
    }),
    updateAdminUserRole: builder.mutation<PublicUser, { userId: string; role: UserType["role"] }>({
      query: ({ userId, role }) => ({ url: `/api/admin/users/${userId}/role`, method: "PATCH", data: { role } }),
      invalidatesTags: (_result, error) => (error ? [] : ["AdminUsers", "User", "AuditLogs"]),
    }),
    deleteAdminUser: builder.mutation<MessageResponse, string>({
      query: (id) => ({ url: `/api/admin/users/${id}`, method: "DELETE" }),
      invalidatesTags: (_result, error) => (error ? [] : ["AdminUsers", "User", "AuditLogs"]),
    }),
    getAdminHotels: builder.query<AdminPage<HotelType>, { status?: string; q?: string; page: number }>({
      query: (params) => ({ url: "/api/admin/hotels", params }),
      providesTags: ["AdminHotels"],
    }),
    getAdminHotelDetails: builder.query<{ hotel: HotelType; owner: Pick<UserType, "firstName" | "lastName" | "email"> | null }, string>({
      query: (id) => ({ url: `/api/admin/hotels/${id}` }), providesTags: ["AdminHotels"],
    }),
    moderateHotel: builder.mutation<HotelType, { hotelId: string; action: "approve" | "reject"; reason?: string; expectedStatus?: HotelStatus }>({
      query: ({ hotelId, action, reason, expectedStatus }) => ({
        url: `/api/admin/hotels/${hotelId}/${action}`,
        method: "PATCH",
        data: { reason, expectedStatus },
      }),
      invalidatesTags: (_result, error) => (error ? [] : ["AdminHotels", "MyHotels", "Hotel", "AuditLogs"]),
    }),
    getAdminBookings: builder.query<AdminPage<HotelBookingRecord>, { status?: string; q?: string; page: number }>({
      query: (params) => ({ url: "/api/admin/bookings", params }),
      providesTags: ["AdminBookings"],
    }),
    moderateBooking: builder.mutation<ModeratedBooking, BookingRef & { action: "approve" | "reject"; reason?: string }>({
      query: ({ hotelId, bookingId, action, reason }) => ({
        url: `/api/admin/bookings/${hotelId}/${bookingId}/${action}`,
        method: "PATCH",
        data: { reason },
      }),
      invalidatesTags: (_result, error) => (error ? [] : ["AdminBookings", "HostBookings", "MyHotels", "MyBookings", "AuditLogs", "Availability"]),
    }),
    getAuditLogs: builder.query<AuditLogType[], void>({
      query: () => ({ url: "/api/admin/audit-logs" }),
      providesTags: ["AuditLogs"],
    }),
    getAccessLogs: builder.query<AccessLogType[], void>({
      query: () => ({ url: "/api/admin/access-logs" }),
      providesTags: ["AccessLogs"],
    }),
  }),
});

export const {
  useValidateTokenQuery,
  useGetCurrentUserQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useUploadAvatarMutation,
  useRemoveAvatarMutation,
  useGetFavoritesQuery,
  useSetFavoriteMutation,
  useGetHotelsQuery,
  useSearchHotelsQuery,
  useGetHotelByIdQuery,
  useGetHotelAvailabilityQuery,
  useGetMyHotelsQuery,
  useGetMyHotelByIdQuery,
  useAddMyHotelMutation,
  useUpdateMyHotelMutation,
  useUpdateInventoryMutation,
  useResubmitHotelMutation,
  useGetHostBookingsQuery,
  useReviewHostBookingMutation,
  useGetMyBookingsQuery,
  useGetMyBookingDetailsQuery,
  useCreateBookingMutation,
  useDeleteMyBookingMutation,
  useCreatePaymentIntentMutation,
  useGetAdminUsersQuery,
  useUpdateAdminUserRoleMutation,
  useDeleteAdminUserMutation,
  useGetAdminHotelsQuery,
  useGetAdminHotelDetailsQuery,
  useModerateHotelMutation,
  useGetAdminBookingsQuery,
  useModerateBookingMutation,
  useGetAuditLogsQuery,
  useGetAccessLogsQuery,
} = api;
