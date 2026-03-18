import { configureStore } from "@reduxjs/toolkit";

export const store = configureStore({
  reducer: {
  },
});

// TypeScript helpers
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;