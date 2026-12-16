import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useCallback,
} from "react";
import { api } from "../shared/api";
import { initialState, reducer } from "./store";
const WorkspaceContext = createContext(null);
export function WorkspaceProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const generation = useRef(0);
  const saving = useRef(false);
  const reload = useCallback(async (fail = false) => {
    if (saving.current) return;
    const n = ++generation.current;
    dispatch({ type: "load" });
    try {
      const data = await api.snapshot(fail);
      if (n === generation.current) dispatch({ type: "loaded", data });
    } catch (e) {
      if (n === generation.current)
        dispatch({ type: "failed", message: e.message });
    }
  }, []);
  useEffect(() => {
    reload();
    return () => {
      generation.current++;
    };
  }, [reload]);
  const mutate = async (path, method, body) => {
    if (saving.current) return false;
    saving.current = true;
    generation.current++;
    dispatch({ type: "saving" });
    let committed = false;
    try {
      await api.mutate(path, method, body);
      committed = true;
      const data = await api.snapshot();
      dispatch({ type: "saved", data });
      return true;
    } catch (e) {
      dispatch({
        type: "saveFailed",
        message: committed
          ? "Change saved, but refreshing failed. Use Refresh before trying again."
          : e.message,
      });
      return committed;
    } finally {
      saving.current = false;
    }
  };
  return (
    <WorkspaceContext.Provider
      value={{
        ...state,
        reload,
        mutate,
        clearError: () => dispatch({ type: "clearError" }),
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("WorkspaceProvider is missing");
  return value;
}
