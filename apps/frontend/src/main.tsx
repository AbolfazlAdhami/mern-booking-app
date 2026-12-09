import React from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App";
import "./index.css";
import { AppContextProvider } from "@/contexts/AppContext";
import { SearchContextProvider } from "@/contexts/SearchContext";
import { store } from "@/store/store";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Provider store={store}>
      <AppContextProvider>
        <SearchContextProvider>
          <App />
        </SearchContextProvider>
      </AppContextProvider>
    </Provider>
  </React.StrictMode>,
);
