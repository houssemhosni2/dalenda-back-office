import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../store";

interface UserWorkspaceState {
  userId: number;
  tenantId: number;
  workspaceId: string | null;
}

const initialState: UserWorkspaceState = {
  userId: 0,
  tenantId: 0,
  workspaceId: null,
};

const userWorkspaceSlice = createSlice({
  name: "userWorkspace",
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<{ userId: number; tenantId: number }>) {
      state.userId = action.payload.userId;
      state.tenantId = action.payload.tenantId;
    },
    setWorkspaceId(state, action: PayloadAction<string | null>) {
      state.workspaceId = action.payload;
    },
  },
});

export const { setUser, setWorkspaceId } = userWorkspaceSlice.actions;

export const selectUserId = (state: RootState) => state.userWorkspace.userId;
export const selectTenantId = (state: RootState) => state.userWorkspace.tenantId;
export const selectWorkspaceId = (state: RootState) => state.userWorkspace.workspaceId;

export default userWorkspaceSlice.reducer;
