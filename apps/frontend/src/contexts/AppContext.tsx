import React, { useCallback, useContext, useState } from "react";
import { useValidateTokenQuery } from "@/store/api";

import Toast from "@/components/Toast";

import type { ToastMessage } from "@/types";

type AppContext = {
  showToast: (toastMessage: ToastMessage) => void;
  isLoggedIn: boolean;
};

const AppContext = React.createContext<AppContext | undefined>(undefined);

export const AppContextProvider = ({ children }: { children: React.ReactNode }) => {
  const [toast, setToast] = useState<ToastMessage | undefined>(undefined);

  const closeToast = useCallback(() => setToast(undefined), []);

  const { isSuccess, isError } = useValidateTokenQuery();

  return (
    <AppContext.Provider
      value={{
        showToast: (toastMessage) => {
          setToast(toastMessage);
        },
        isLoggedIn: isSuccess && !isError,
      }}
    >
      {toast && <Toast key={toast.message} message={toast.message} type={toast.type} onClose={closeToast} />}
      {children}
    </AppContext.Provider>
  );
};

// The context hook is colocated with its provider.
// eslint-disable-next-line react-refresh/only-export-components
export const useAppContext = () => {
  const context = useContext(AppContext);
  return context as AppContext;
};
