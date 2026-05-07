import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import userWorkspaceReducer from "./slices/userWorkspaceSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    userWorkspace: userWorkspaceReducer,
  },
});

// TypeScript helpers
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
