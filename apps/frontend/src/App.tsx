import Layout from "layouts/Layout";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";

import Home from "pages/Home";
import Register from "pages/Register";
import SignIn from "pages/SignIn";
import Admin from "pages/Admin";
import AdminGuard from "components/AdminGuard";

function App() {
  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            <Layout>
              <Home />
            </Layout>
          }
        />
        <Route path="/register" element={<Register />} />
        <Route path="/sign-in" element={<SignIn />} />
        <Route
          path="/admin"
          element={
            <AdminGuard>
              <Admin />
            </AdminGuard>
          }
        />
        <Route path="*" element={<Navigate to={"/"} />} />
      </Routes>
    </Router>
  );
}

export default App;
