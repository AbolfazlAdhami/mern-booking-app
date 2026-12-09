import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api";

export const store = configureStore({
  // Authentication mutations carry credentials in their dispatched actions.
  devTools: false,
  reducer: {
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
