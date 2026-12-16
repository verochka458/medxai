export const initialState = {
  tasks: [],
  projects: [],
  profile: null,
  notifications: [],
  experiments: [],
  phase: "loading",
  error: null,
  busy: false,
  mutationError: null,
};
export function reducer(state, action) {
  switch (action.type) {
    case "load":
      return { ...state, phase: "loading", error: null };
    case "loaded":
      return { ...state, ...action.data, phase: "success", error: null };
    case "failed":
      return { ...state, phase: "error", error: action.message };
    case "saving":
      return { ...state, busy: true, mutationError: null };
    case "saved":
      return {
        ...state,
        ...action.data,
        busy: false,
        mutationError: null,
        phase: "success",
        error: null,
      };
    case "saveFailed":
      return { ...state, busy: false, mutationError: action.message };
    case "clearError":
      return { ...state, mutationError: null };
    default:
      return state;
  }
}
