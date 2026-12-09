import Footer from "components/Footer";
import Header from "components/Header";
import Hero from "components/Hero";
import SearchBar from "../components/SearchBar";
import type { LayoutProps } from "@/types/styles";

const Layout = ({ children, home = false }: LayoutProps) => {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      {home && (
        <>
          <Hero />
          <div className="container mx-auto px-4 sm:px-6">
            <SearchBar />
          </div>
        </>
      )}
      <main className="container mx-auto flex-1 px-4 py-10 sm:px-6">{children}</main>
      <Footer />
    </div>
  );
};

export default Layout;
