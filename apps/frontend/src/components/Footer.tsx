const Footer = () => {
  return (
    <footer className="border-t border-border bg-surface-secondary py-6">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
        <span className="font-display text-2xl font-semibold tracking-tight">MernBooking.com</span>
        <span className="flex gap-4 text-sm text-text-secondary">
          <p className="cursor-pointer">Privacy Policy</p>
          <p className="cursor-pointer">Terms of Service</p>
        </span>
      </div>
    </footer>
  );
};

export default Footer;
